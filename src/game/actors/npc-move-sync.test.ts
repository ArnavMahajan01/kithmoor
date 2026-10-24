import { describe, expect, it } from "vitest";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { RenderActor } from "@bridge/render-snapshot";
import type { LocationId, NpcId } from "@shared/ids";
import type { WorldEvent } from "@sim/events";
import { createPathCache } from "../map/path-cache";
import type { Spot } from "../map/spawn-points";
import { absoluteMinutes } from "./game-clock";
import { createNpcMoveSync, DOOR_FADE_SECONDS, type MovingBody } from "./npc-move-sync";

const SQUARE = "loc:square" as LocationId;
const WELL = "loc:well" as LocationId;
const TAVERN = "loc:tavern" as LocationId;
const MARA = "npc:mara" as NpcId;
const TOM = "npc:tom" as NpcId;
const ELDA = "npc:elda" as NpcId;

const spot = (name: string, x: number, z: number, facing: number | null = null): Spot => ({
  name,
  position: new Vector3(x, 0, z),
  facing,
});

const anchors = new Map<LocationId, Spot[]>([
  [
    SQUARE,
    [
      spot("anchor:square:1", 0, 0, 90),
      spot("anchor:square:2", 2, 0),
      spot("anchor:square:3", 4, 0),
    ],
  ],
  [WELL, [spot("anchor:well:1", 0, 20), spot("anchor:well:2", 2, 20)]],
  [TAVERN, [spot("anchor:tavern:1", 20, 0), spot("anchor:tavern:2", 20, 2)]],
]);
const doors = new Map<LocationId, Spot>([[TAVERN, spot("door:tavern", 18, 0)]]);

/** A navmesh with nothing in the way: straight paths, every point walkable. Counts path questions. */
function openGround() {
  const calls = { path: 0 };
  return {
    calls,
    path: (a: Vector3, b: Vector3) => {
      calls.path += 1;
      return [a.clone(), b.clone()];
    },
    closestPoint: (p: Vector3) => p.clone(),
  };
}

function body(): MovingBody & { alpha: number } {
  const state = {
    position: new Vector3(),
    rotation: new Vector3(),
    alpha: 1,
    get opacity() {
      return state.alpha;
    },
    setOpacity(alpha: number) {
      state.alpha = alpha;
    },
  };
  return state;
}

function setup(keepVisible?: (id: NpcId) => boolean) {
  const ground = openGround();
  const sync = createNpcMoveSync({
    places: {
      anchors,
      doors,
      indoors: new Set([TAVERN]),
      centres: new Map([[WELL, new Vector3(1, 0, 25)]]),
      north: new Vector3(0, 0, 1),
    },
    paths: createPathCache(ground),
    navmesh: ground,
    ...(keepVisible ? { keepVisible } : {}),
  });
  return { sync, ground };
}

const actor = (id: NpcId, location: LocationId, more: Partial<RenderActor> = {}): RenderActor => ({
  id,
  location,
  activity: "idle",
  walking: null,
  thinking: false,
  talking: false,
  ...more,
});

const at = (minute: number) => ({ day: 1, minute });
const moved = (
  id: NpcId,
  from: LocationId,
  to: LocationId,
  minute: number,
  minutes: number,
): WorldEvent => ({
  type: "moved",
  id: "evt:1" as WorldEvent["id"],
  time: at(minute),
  actorId: id,
  locationId: from,
  to,
  minutes,
});
const arrived = (id: NpcId, from: LocationId, to: LocationId, minute: number): WorldEvent => ({
  type: "arrived",
  id: "evt:2" as WorldEvent["id"],
  time: at(minute),
  actorId: id,
  locationId: to,
  from,
});
const look = () => null;

describe("villager movement (241)", () => {
  it("walks the path timed by the sim's minutes, arriving when the sim says", () => {
    const { sync } = setup();
    const mara = body();
    sync.add(actor(MARA, SQUARE), mara, 600);
    sync.update(0.1, 600, 1, look);
    expect(mara.position.asArray()).toEqual([0, 0, 0]);
    sync.events([moved(MARA, SQUARE, WELL, 600, 10)], 600);
    expect(sync.isWalking(MARA)).toBe(true);
    for (let minute = 604.1; minute < 605; minute += 0.1) sync.update(0.1, minute, 1, look);
    sync.update(0.1, 605, 1, look);
    // Halfway in time is halfway along the 20 m path.
    expect(mara.position.z).toBeCloseTo(10);
    // Turned (over a few frames) to face the way she walks (north = +z here).
    expect(mara.rotation.y).toBeCloseTo(0, 1);
    sync.update(0.1, 609.9, 1, look);
    expect(Vector3.Distance(mara.position, new Vector3(0, 0, 20))).toBeCloseTo(0.2);
    sync.update(0.1, 610, 1, look);
    expect(mara.position.z).toBeCloseTo(20);
    sync.events([arrived(MARA, SQUARE, WELL, 610)], 610);
    expect(sync.isWalking(MARA)).toBe(false);
    expect(sync.locationOf(MARA)).toBe(WELL);
  });

  it("snaps a villager still walking to their anchor on `arrived`", () => {
    const { sync } = setup();
    const mara = body();
    sync.add(actor(MARA, SQUARE), mara, 600);
    sync.events([moved(MARA, SQUARE, WELL, 600, 10)], 600);
    sync.update(0.1, 602, 1, look);
    expect(mara.position.z).toBeCloseTo(4);
    sync.events([arrived(MARA, SQUARE, WELL, 603)], 603);
    expect(mara.position.asArray()).toEqual([0, 0, 20]);
    expect(sync.isWalking(MARA)).toBe(false);
  });

  it("starts a walk a snapshot reports when no event did, ending when the sim says", () => {
    const { sync } = setup();
    const mara = body();
    sync.add(actor(MARA, SQUARE), mara, 600);
    sync.snapshot(
      [actor(MARA, SQUARE, { walking: { from: SQUARE, to: WELL, arrivesAt: at(604) } })],
      600,
    );
    sync.update(0.1, 602, 1, look);
    expect(mara.position.z).toBeCloseTo(10);
    // The sim's own `moved` arriving later keeps the path and takes its timing.
    sync.events([moved(MARA, SQUARE, WELL, 600, 4)], 602);
    sync.update(0.1, 603, 1, look);
    expect(mara.position.z).toBeCloseTo(15);
    // The snapshot after arrival puts her on the anchor.
    sync.snapshot([actor(MARA, WELL)], 604);
    expect(mara.position.asArray()).toEqual([0, 0, 20]);
  });

  it("puts a villager added mid-walk at the place they left, already walking", () => {
    const { sync } = setup();
    const tom = body();
    sync.add(
      actor(TOM, SQUARE, { walking: { from: SQUARE, to: WELL, arrivesAt: at(610) } }),
      tom,
      600,
    );
    expect(sync.isWalking(TOM)).toBe(true);
    sync.update(0.1, 605, 1, look);
    expect(tom.position.z).toBeCloseTo(10);
  });

  it("caches the path of a repeated walk between the same anchors (240)", () => {
    const { sync, ground } = setup();
    const mara = body();
    sync.add(actor(MARA, SQUARE), mara, 0);
    sync.events([moved(MARA, SQUARE, WELL, 0, 10)], 0);
    sync.events([arrived(MARA, SQUARE, WELL, 10)], 10);
    sync.events([moved(MARA, WELL, SQUARE, 20, 10)], 20);
    sync.events([arrived(MARA, WELL, SQUARE, 30)], 30);
    const asked = ground.calls.path;
    sync.events([moved(MARA, SQUARE, WELL, 40, 10)], 40);
    expect(ground.calls.path).toBe(asked);
  });
});

describe("pause and speed (251)", () => {
  it("stops mid-walk while the clock holds, and goes on from there", () => {
    const { sync } = setup();
    const mara = body();
    sync.add(actor(MARA, SQUARE), mara, 600);
    sync.events([moved(MARA, SQUARE, WELL, 600, 10)], 600);
    sync.update(0.1, 603, 1, look);
    const stopped = mara.position.clone();
    const turned = mara.rotation.y;
    for (let i = 0; i < 20; i += 1) sync.update(0.1, 603, 0, look);
    expect(mara.position.equals(stopped)).toBe(true);
    expect(mara.rotation.y).toBe(turned);
    expect(sync.speedOf(MARA)).toBe(0);
    // At 4 times the speed the clock reaches the end sooner; the walk follows the clock.
    sync.update(0.1, 607, 4, look);
    expect(mara.position.z).toBeCloseTo(14);
  });
});

describe("corrections while paused (251)", () => {
  it("puts a villager the sim placed elsewhere straight on their spot while the clock stands still", () => {
    const { sync } = setup();
    const mara = body();
    sync.add(actor(MARA, SQUARE), mara, 600);
    sync.update(0.1, 600, 0, look);
    sync.snapshot([actor(MARA, WELL)], 600);
    sync.update(0.1, 600, 0, look);
    expect(mara.position.asArray()).toEqual([0, 0, 20]);
    expect(sync.isWalking(MARA)).toBe(false);
  });
});

describe("anchor assignment in movement (243)", () => {
  it("gives villagers at one place distinct anchors in id order, and faces partners in a conversation", () => {
    const { sync } = setup();
    const [elda, mara, tom] = [body(), body(), body()];
    sync.add(actor(TOM, SQUARE), tom, 0);
    sync.add(actor(MARA, SQUARE), mara, 0);
    sync.add(actor(ELDA, SQUARE), elda, 0);
    // Elda moved into anchor 1 and the others stepped along: same result whatever order they came in.
    for (let i = 0; i < 60; i += 1) sync.update(0.1, i / 10, 1, look);
    expect(elda.position.x).toBeCloseTo(0);
    expect(mara.position.x).toBeCloseTo(2);
    expect(tom.position.x).toBeCloseTo(4);
    // Anchor 1 says face east (90 degrees clockwise from north).
    expect(elda.rotation.y).toBeCloseTo(Math.PI / 2, 2);
    sync.events(
      [
        {
          type: "conversation_started",
          id: "evt:3" as WorldEvent["id"],
          time: at(10),
          actorId: ELDA,
          locationId: SQUARE,
          conversationId: "conv:1" as never,
          participants: [ELDA, TOM],
        },
      ],
      10,
    );
    const positions = (id: string) =>
      id === ELDA ? elda.position : id === TOM ? tom.position : null;
    for (let i = 0; i < 30; i += 1) sync.update(0.1, 10, 1, positions);
    expect(elda.rotation.y).toBeCloseTo(Math.PI / 2, 2); // Tom is east of her
    expect(tom.rotation.y).toBeCloseTo(-Math.PI / 2, 2); // and she is west of him
    // A villager with no anchor facing turns to the place's middle.
    sync.events([moved(MARA, SQUARE, WELL, 20, 0)], 20);
    for (let i = 0; i < 30; i += 1) sync.update(0.1, 20, 1, positions);
    expect(mara.rotation.y).toBeCloseTo(Math.atan2(1, 5), 2);
  });
});

describe("indoor places (250)", () => {
  it("finishes visible speech before fading indoors, and never reveals an already hidden speaker", () => {
    let speaking = true;
    const { sync } = setup(() => speaking);
    const elda = body();
    sync.add(actor(ELDA, SQUARE), elda, 0);
    sync.events([moved(ELDA, SQUARE, TAVERN, 0, 0)], 0);
    sync.update(DOOR_FADE_SECONDS, 1, 1, look);
    expect(elda.position.asArray()).toEqual([18, 0, 0]);
    expect(elda.alpha).toBe(1);
    speaking = false;
    sync.update(DOOR_FADE_SECONDS, 2, 1, look);
    expect(elda.alpha).toBe(0);
    speaking = true;
    sync.update(DOOR_FADE_SECONDS, 3, 1, look);
    expect(elda.alpha).toBe(0);
  });

  it("walks to the door and fades out; leaving, fades in at the door", () => {
    const { sync } = setup();
    const elda = body();
    sync.add(actor(ELDA, SQUARE), elda, 0);
    sync.events([moved(ELDA, SQUARE, TAVERN, 0, 10)], 0);
    sync.update(0.1, 5, 1, look);
    expect(elda.alpha).toBe(1);
    sync.update(0.1, 10, 1, look);
    sync.events([arrived(ELDA, SQUARE, TAVERN, 10)], 10);
    expect(elda.position.asArray()).toEqual([18, 0, 0]);
    const frames = Math.ceil(DOOR_FADE_SECONDS / 0.1) + 1;
    for (let i = 0; i < frames; i += 1) sync.update(0.1, 10, 1, look);
    expect(elda.alpha).toBe(0);
    // Paused, a fade holds.
    sync.events([moved(ELDA, TAVERN, SQUARE, 20, 10)], 20);
    sync.update(0.1, 20, 0, look);
    expect(elda.alpha).toBe(0);
    sync.update(0.3, 20, 1, look);
    expect(elda.alpha).toBeCloseTo(0.5);
    for (let i = 0; i < frames; i += 1) sync.update(0.1, 21, 1, look);
    expect(elda.alpha).toBe(1);
  });

  it("starts a villager who is at home already hidden at the door", () => {
    const { sync } = setup();
    const elda = body();
    sync.add(actor(ELDA, TAVERN), elda, absoluteMinutes(at(360)));
    expect(elda.position.asArray()).toEqual([18, 0, 0]);
    expect(elda.alpha).toBe(0);
  });
});

it("rebuilds loaded movement at its saved progress instead of retaining the old walk (320)", () => {
  const { sync } = setup(),
    model = body();
  sync.add(actor(MARA, WELL), model, 800);
  sync.reset(
    [
      actor(MARA, SQUARE, {
        walking: { from: SQUARE, to: WELL, arrivesAt: at(380), startedMinute: 360 },
      }),
    ],
    370,
  );
  sync.update(0, 370, 0, () => null);
  expect(model.position.z).toBeCloseTo(10);
  sync.reset([actor(MARA, SQUARE)], 360);
  sync.update(0, 360, 0, () => null);
  expect(model.position.z).toBeCloseTo(0);
  expect(sync.isWalking(MARA)).toBe(false);
});

it("assigns all loaded starting anchors before advancing any walker (320)", () => {
  const { sync } = setup(),
    bodies = new Map([ELDA, MARA, TOM].map((id) => [id, body()]));
  const walkers = [ELDA, MARA, TOM].map((id) =>
    actor(id, SQUARE, {
      walking: { from: SQUARE, to: WELL, arrivesAt: at(380), startedMinute: 360 },
    }),
  );
  for (const a of walkers) sync.add(actor(a.id, SQUARE), bodies.get(a.id)!, 360);
  sync.reset(walkers, 370);
  sync.update(0, 370, 0, () => null);
  expect(bodies.get(MARA)?.position.x).toBeCloseTo(2);
  expect(bodies.get(MARA)?.position.z).toBeCloseTo(10);
});
