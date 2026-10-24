import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { RenderActor } from "@bridge/render-snapshot";
import type { LocationId, NpcId } from "@shared/ids";
import type { WorldEvent } from "@sim/events";
import type { Navmesh } from "../map/navmesh";
import type { PathCache } from "../map/path-cache";
import { pointAlong, type WalkPath } from "../map/paths";
import type { Spot } from "../map/spawn-points";
import { assignAnchors } from "./anchor-assignment";
import { compassYaw, turnToward, yawToward } from "./facing";
import { absoluteMinutes } from "./game-clock";

// A villager walks when the sim says `moved` (spec 241), round the buildings, timed by the sim. A walk is a path plus
// the game minutes it starts and ends at (the `moved` event's time, and that time plus its `minutes`); each frame the
// model stands at the same fraction of the path's length as the game clock is of the walk's time. So the walk's speed
// follows the sim's travel minutes at whatever game speed runs, and pausing stops it mid-path (251). On `arrived`, or a
// snapshot that says the walk is over, a villager still walking is put on their spot (the sim stays authoritative).
//
// Where a villager stands at a place is an anchor, assigned in id order among everyone there or walking there (243);
// at an `indoors` place it is the place's `door:` point, where they fade out, and leaving they fade in there (250).
// Standing villagers face their anchor's way (or the place's middle), and two in a conversation face each other.

/** How fast a villager steps to a new spot when the sim didn't send them (a changed anchor, a corrected place). */
export const SETTLE_SPEED = 1.4;
/** The longest such a step takes, in real seconds: a far correction hurries. */
const SETTLE_MAX_SECONDS = 4;
/** Fading in or out at a door takes this long, in real seconds. */
export const DOOR_FADE_SECONDS = 0.6;
/** How quickly a villager turns: the fraction of the remaining turn made in a second is 1 - e^-TURN_RATE. */
const TURN_RATE = 10;
/** A model further than this from its spot, standing, is put back on it. */
const STRAY_METRES = 0.05;

/** What the move sync moves: a villager model's feet, turn and opacity. */
export interface MovingBody {
  readonly position: Vector3;
  readonly rotation: Vector3;
  readonly opacity: number;
  setOpacity(alpha: number): void;
}

/** Where villagers can stand, from the village's markers and the content. */
export interface StandingPlaces {
  readonly anchors: ReadonlyMap<LocationId, readonly Spot[]>;
  readonly doors: ReadonlyMap<LocationId, Spot>;
  readonly indoors: ReadonlySet<LocationId>;
  /** Each place's middle on the ground, faced by an anchor with no `facing`. */
  readonly centres: ReadonlyMap<LocationId, Vector3>;
  readonly north: Vector3;
}

interface Walk {
  readonly path: WalkPath;
  readonly startMinute: number;
  readonly endMinute: number;
}

interface Mover {
  readonly id: NpcId;
  readonly body: MovingBody;
  /** Where the sim has them, or where they are walking to. */
  location: LocationId;
  spot: Spot;
  walk: Walk | null;
  /** The walk was sent by the sim (`moved`), not a settle step. */
  simWalk: boolean;
  /** Who they talk to, for facing. */
  partner: string | null;
  /** The ground speed of the last update, metres per second. */
  speed: number;
  /** Not drawn yet: the first update turns them straight to their facing. */
  fresh: boolean;
}

export interface NpcMoveSync {
  /** Rebuild movement from a loaded world, with the existing model bodies. */
  reset(actors: readonly RenderActor[], minute: number): void;
  /** Adds a villager, standing at their place from the snapshot (or walking, if it says so). */
  add(actor: RenderActor, body: MovingBody, minute: number): void;
  /** Applies a snapshot: walks the sim started that no event announced, places changed, walks ended. */
  snapshot(actors: readonly RenderActor[], minute: number): void;
  /** Applies events in order: `moved`, `arrived`, conversations starting and ending. */
  events(events: readonly WorldEvent[], minute: number): void;
  /**
   * Moves every villager to where the clock says. `dtSeconds` is real time since the last frame, `rate` the game
   * minutes per real second (0 while paused), `look` finds a conversation partner's feet. O(N log C) for N villagers.
   */
  update(
    dtSeconds: number,
    minute: number,
    rate: number,
    look: (id: string) => Vector3 | null,
  ): void;
  /** A villager's ground speed in the last update, metres per second. */
  speedOf(id: NpcId): number;
  /** Whether a villager is walking (sent by the sim or stepping to a new spot). */
  isWalking(id: NpcId): boolean;
  /** The path a villager walks now, if any (debug lines). */
  pathOf(id: NpcId): WalkPath | null;
  /** The place a villager is at or walking to. */
  locationOf(id: NpcId): LocationId | null;
}

export function createNpcMoveSync(options: {
  readonly places: StandingPlaces;
  readonly paths: PathCache;
  readonly navmesh: Pick<Navmesh, "closestPoint"> | null;
  /** Finish a visible villager's speech before fading at an indoor door. Never reveals someone already inside. */
  readonly keepVisible?: (id: NpcId) => boolean;
}): NpcMoveSync {
  const { places, paths, navmesh } = options;
  const movers = new Map<NpcId, Mover>();
  const scratch = new Vector3();
  const before = new Vector3();

  function anchorsAt(location: LocationId): readonly Spot[] {
    return places.anchors.get(location) ?? [];
  }

  /** The spot a villager takes at a place: its door indoors, else their assigned anchor. */
  function spotAt(location: LocationId, index: number): Spot | null {
    if (places.indoors.has(location)) {
      const door = places.doors.get(location);
      if (door) return door;
    }
    const anchors = anchorsAt(location);
    return anchors[index % Math.max(1, anchors.length)] ?? null;
  }

  /** Every villager's spot, from the assignment over where they are or are heading. O(N log N). */
  function assignedSpots(): Map<NpcId, Spot | null> {
    const occupants = [...movers.values()].map(({ id, location }) => ({ id, location }));
    const assigned = assignAnchors(occupants, (location) => anchorsAt(location).length);
    const spots = new Map<NpcId, Spot | null>();
    for (const mover of movers.values())
      spots.set(mover.id, spotAt(mover.location, assigned.get(mover.id) ?? 0));
    return spots;
  }

  function atSpot(mover: Mover): boolean {
    const { position } = mover.body;
    return Math.hypot(position.x - mover.spot.position.x, position.z - mover.spot.position.z) < 0.3;
  }

  /** A path from where the model stands to `to`: cached between spots, one-off from anywhere else. */
  function pathTo(mover: Mover, to: Spot): WalkPath {
    return atSpot(mover) ? paths.between(mover.spot, to) : paths.fromPoint(mover.body.position, to);
  }

  function walkTo(
    mover: Mover,
    to: Spot,
    startMinute: number,
    endMinute: number,
    fromSim: boolean,
  ) {
    const path = pathTo(mover, to);
    mover.spot = to;
    mover.walk = { path, startMinute, endMinute: Math.max(startMinute, endMinute) };
    mover.simWalk = fromSim;
  }

  /**
   * Steps to a spot at `SETTLE_SPEED` (hurrying for long ones), timed in game minutes at the current rate. While paused
   * the clock stands still, so the villager is put straight on the spot instead.
   */
  function settleTo(mover: Mover, to: Spot, minute: number, rate: number) {
    if (rate <= 0) {
      place(mover, to);
      return;
    }
    const path = pathTo(mover, to);
    const seconds = Math.min(SETTLE_MAX_SECONDS, path.length / SETTLE_SPEED);
    mover.spot = to;
    mover.walk = { path, startMinute: minute, endMinute: minute + seconds * rate };
    mover.simWalk = false;
  }

  function place(mover: Mover, to: Spot) {
    mover.spot = to;
    mover.walk = null;
    mover.simWalk = false;
    mover.body.position.copyFrom(to.position);
  }

  /** Re-assigns anchors; standing villagers whose anchor changed step over to the new one. */
  function reassign(minute: number, rate: number) {
    for (const [id, spot] of assignedSpots()) {
      const mover = movers.get(id);
      if (!mover || !spot || mover.simWalk || spot === mover.spot) continue;
      settleTo(mover, spot, minute, rate);
    }
  }

  let lastRate = 1;

  function standingYaw(mover: Mover, look: (id: string) => Vector3 | null): number | null {
    const partner = mover.partner ? look(mover.partner) : null;
    if (partner) return yawToward(mover.body.position, partner);
    if (mover.spot.facing !== null) return compassYaw(places.north, mover.spot.facing);
    const centre = places.centres.get(mover.location);
    return centre ? yawToward(mover.body.position, centre) : null;
  }

  const sync: NpcMoveSync = {
    reset(actors, minute) {
      const bodies = new Map([...movers].map(([id, mover]) => [id, mover.body]));
      movers.clear();
      lastRate = 0;
      // Assign all starting anchors together before moving any occupant to its destination.
      for (const actor of actors) {
        const body = bodies.get(actor.id);
        if (body)
          sync.add(
            { ...actor, location: actor.walking?.from ?? actor.location, walking: null },
            body,
            minute,
          );
      }
      const starts = assignedSpots();
      for (const mover of movers.values()) {
        const start = starts.get(mover.id);
        if (start) place(mover, start);
      }
      for (const actor of actors) {
        const mover = movers.get(actor.id);
        if (mover && actor.walking) mover.location = actor.walking.to;
      }
      const destinations = assignedSpots();
      for (const actor of actors) {
        const mover = movers.get(actor.id),
          to = destinations.get(actor.id);
        if (!mover || !to) continue;
        if (actor.walking) {
          mover.body.setOpacity(1);
          walkTo(
            mover,
            to,
            actor.walking.startedMinute ?? minute,
            absoluteMinutes(actor.walking.arrivesAt),
            true,
          );
        } else place(mover, to);
      }
    },
    add(actor, body, minute) {
      const location = actor.walking?.to ?? actor.location;
      const from = actor.walking ? actor.walking.from : actor.location;
      const mover: Mover = {
        id: actor.id,
        body,
        location: from,
        spot: spotAt(from, 0) ?? {
          name: `${actor.id}:nowhere`,
          position: body.position.clone(),
          facing: null,
        },
        walk: null,
        simWalk: false,
        partner: null,
        speed: 0,
        fresh: true,
      };
      movers.set(actor.id, mover);
      // Put down at the place they are (or left from), in their assigned anchor, then start any walk in progress.
      const start = assignedSpots().get(actor.id);
      if (start) place(mover, start);
      body.setOpacity(places.indoors.has(from) && !actor.walking ? 0 : 1);
      if (actor.walking) {
        mover.location = location;
        const to = assignedSpots().get(actor.id);
        if (to)
          walkTo(
            mover,
            to,
            actor.walking.startedMinute ?? minute,
            absoluteMinutes(actor.walking.arrivesAt),
            true,
          );
      }
      reassign(minute, lastRate);
    },
    snapshot(actors, minute) {
      for (const actor of actors) {
        const mover = movers.get(actor.id);
        if (!mover) continue;
        if (!actor.talking) mover.partner = null;
        const wanted = actor.walking?.to ?? actor.location;
        if (actor.walking && (mover.location !== wanted || !mover.simWalk)) {
          // A walk no event announced (the first snapshot, a dropped batch): from here, ending when the sim says.
          mover.location = wanted;
          const to = assignedSpots().get(actor.id);
          if (to)
            walkTo(
              mover,
              to,
              actor.walking.startedMinute ?? minute,
              absoluteMinutes(actor.walking.arrivesAt),
              true,
            );
        } else if (!actor.walking && (mover.location !== wanted || mover.simWalk)) {
          // The sim has them standing at `wanted`: finish any walk on the spot, or step back to a place they never left.
          const arrived = mover.location === wanted;
          mover.location = wanted;
          const to = assignedSpots().get(actor.id);
          if (to && arrived) place(mover, to);
          else if (to) settleTo(mover, to, minute, lastRate);
        }
      }
      reassign(minute, lastRate);
    },
    events(events, minute) {
      for (const event of events) {
        if (event.type === "moved") {
          const mover = movers.get(event.actorId as NpcId);
          if (!mover) continue;
          const start = absoluteMinutes(event.time);
          if (mover.location === event.to && mover.simWalk && mover.walk) {
            // The snapshot started this walk first: keep its path, take the event's timing.
            mover.walk = { ...mover.walk, startMinute: start, endMinute: start + event.minutes };
            continue;
          }
          mover.location = event.to;
          const to = assignedSpots().get(mover.id);
          if (!to) continue;
          if (event.minutes === 0) place(mover, to);
          else walkTo(mover, to, Math.min(start, minute), start + event.minutes, true);
        } else if (event.type === "arrived") {
          const mover = movers.get(event.actorId as NpcId);
          if (!mover) continue;
          mover.location = event.locationId;
          if (mover.walk && mover.simWalk) {
            const to = assignedSpots().get(mover.id);
            if (to) place(mover, to);
          }
        } else if (event.type === "conversation_started" || event.type === "conversation_ended") {
          const talking = event.type === "conversation_started";
          for (const id of event.participants) {
            const mover = movers.get(id as NpcId);
            if (!mover) continue;
            mover.partner = talking
              ? (event.participants.find((other) => other !== id) ?? null)
              : null;
          }
        }
      }
      reassign(minute, lastRate);
    },
    update(dtSeconds, minute, rate, look) {
      lastRate = rate;
      const dt = Math.max(0, dtSeconds);
      for (const mover of movers.values()) {
        const { body } = mover;
        before.copyFrom(body.position);
        const walk = mover.walk;
        const indoorsHere = places.indoors.has(mover.location);
        if (walk) {
          const span = walk.endMinute - walk.startMinute;
          const progress =
            span > 0 ? Math.min(1, Math.max(0, (minute - walk.startMinute) / span)) : 1;
          pointAlong(walk.path, progress * walk.path.length, scratch);
          const ground = navmesh?.closestPoint(scratch, 1);
          body.position.copyFrom(ground ?? scratch);
          if (progress >= 1 && !mover.simWalk) mover.walk = null;
          if (progress >= 1 && mover.simWalk && minute >= walk.endMinute) {
            // Reached the spot on time; the `arrived` event (or the next snapshot) ends the walk for the sim.
            body.position.copyFrom(mover.spot.position);
          }
        } else if (
          Math.hypot(
            body.position.x - mover.spot.position.x,
            body.position.z - mover.spot.position.z,
          ) > STRAY_METRES
        ) {
          body.position.copyFrom(mover.spot.position);
        }
        const moved = Math.hypot(body.position.x - before.x, body.position.z - before.z);
        mover.speed = dt > 0 ? moved / dt : 0;
        // Fade: shown while walking or outdoors; on an indoor doorstep, finish visible speech before going in.
        const fadeStep = rate > 0 ? dt / DOOR_FADE_SECONDS : 0;
        const inside = indoorsHere && (!walk || !mover.simWalk) && atSpot(mover);
        const finishingSpeech = body.opacity > 0.05 && options.keepVisible?.(mover.id);
        const target = inside && !finishingSpeech ? 0 : 1;
        if (body.opacity !== target)
          body.setOpacity(
            body.opacity +
              Math.sign(target - body.opacity) *
                Math.min(fadeStep, Math.abs(target - body.opacity)),
          );
        // Turn: the way they walk, else their spot's way or their partner.
        const facing =
          mover.speed > 0.02
            ? Math.atan2(body.position.x - before.x, body.position.z - before.z)
            : standingYaw(mover, look);
        if (facing !== null && (rate > 0 || mover.fresh))
          body.rotation.y = turnToward(
            body.rotation.y,
            facing,
            mover.fresh ? 1 : 1 - Math.exp(-TURN_RATE * dt),
          );
        mover.fresh = false;
      }
    },
    speedOf(id) {
      return movers.get(id)?.speed ?? 0;
    },
    isWalking(id) {
      return Boolean(movers.get(id)?.walk);
    },
    pathOf(id) {
      return movers.get(id)?.walk?.path ?? null;
    },
    locationOf(id) {
      return movers.get(id)?.location ?? null;
    },
  };
  return sync;
}
