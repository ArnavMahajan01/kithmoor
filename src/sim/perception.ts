import type { EventId, LocationId, NpcId, ObjectId } from "@shared/ids";
import { compareStrings, entriesOf } from "@shared/records";
import { actorsAt, type ActorId } from "./actors";
import { timeOfDay, type GameTime, type TimeOfDay } from "./clock";
import { eventNumber, eventsAfter } from "./event-log";
import { inventoryOf } from "./inventory";
import type { NpcState } from "./npc-state";
import { isClosed, isContainer } from "./objects";
import type { WorldState } from "./world";

// The raw input for an NPC's next decision: what is around them and what they just heard. It holds ids and
// plain data only; turning it into prompt text is perception-text.ts. Whatever is not listed here, the NPC
// does not know about.

export interface PerceivedActor {
  readonly id: ActorId;
  readonly activity: string;
}

export interface HeardSpeech {
  readonly eventId: EventId;
  readonly speakerId: ActorId;
  readonly text: string;
  readonly time: GameTime;
}

export interface Perception {
  readonly time: GameTime;
  readonly timeOfDay: TimeOfDay;
  readonly location: LocationId;
  /** Visible objects in the room, including inside open containers, sorted by id. */
  readonly objectsHere: readonly ObjectId[];
  /** Everyone else here, sorted by id. */
  readonly actorsHere: readonly PerceivedActor[];
  /** What the NPC is holding, sorted by id. */
  readonly carrying: readonly ObjectId[];
  /** Speech at this location that the NPC has not heard before, oldest first. */
  readonly heard: readonly HeardSpeech[];
  /** Number of the last event in the log when this was taken; pass the perception to `markPerceived`. */
  readonly eventCursor: number;
  readonly self: NpcState;
}

/**
 * Objects anyone at a location can see, sorted by id. An object is skipped if it is `hidden`, and so is
 * everything inside it; so is everything inside a closed container (`isClosed`). Held objects are not "here".
 * Time O(P + V log V) for P placements and V visible objects, space O(P).
 */
export function visibleObjectsAt(
  world: Pick<WorldState, "objects" | "placements">,
  locationId: LocationId,
): ObjectId[] {
  const inside = new Map<ObjectId, ObjectId[]>();
  const pending: ObjectId[] = [];
  for (const [id, placement] of entriesOf(world.placements)) {
    if ("at" in placement) {
      if (placement.at === locationId) pending.push(id);
    } else if ("inside" in placement) {
      const siblings = inside.get(placement.inside);
      if (siblings) siblings.push(id);
      else inside.set(placement.inside, [id]);
    }
  }

  const visible: ObjectId[] = [];
  for (let id = pending.pop(); id !== undefined; id = pending.pop()) {
    const object = world.objects[id];
    if (!object || object.properties.hidden === true) continue;
    visible.push(id);
    if (isContainer(object) && !isClosed(object)) pending.push(...(inside.get(id) ?? []));
  }
  return visible.sort(compareStrings);
}

/**
 * Everything an NPC perceives right now. Throws if the id is not a villager in this world.
 * Time O(P + V log V + log M + K) for P placements, V visible objects, M events, and K events since the last look.
 */
export function perceive(world: WorldState, npcId: NpcId): Perception {
  const self = world.npcs[npcId];
  if (!self) throw new RangeError(`Unknown villager ${npcId}`);

  const actorsHere = actorsAt(world, self.location)
    .filter((actor) => actor.id !== npcId)
    .map(({ id, activity }) => ({ id, activity }));

  // Speech is new if it comes after the last event this villager's earlier perceptions covered (`heardUpTo`),
  // so each line is heard once, however many events share a minute.
  const heard: HeardSpeech[] = [];
  for (const event of eventsAfter(world, self.heardUpTo)) {
    if (event.type === "said" && event.locationId === self.location && event.actorId !== npcId) {
      heard.push({
        eventId: event.id,
        speakerId: event.actorId,
        text: event.text,
        time: event.time,
      });
    }
  }
  const last = world.events.at(-1);
  const eventCursor = last ? Math.max(eventNumber(last.id), self.heardUpTo) : self.heardUpTo;

  return {
    time: world.time,
    timeOfDay: timeOfDay(world.time),
    location: self.location,
    objectsHere: visibleObjectsAt(world, self.location),
    actorsHere,
    carrying: inventoryOf(world, npcId),
    heard,
    eventCursor,
    self,
  };
}

/**
 * Records that a villager has taken in a perception, so the speech in it is not returned again. Call it right
 * after `perceive`, before any slow work: events added meanwhile are numbered higher than the cursor, so they
 * are heard next time instead of lost. The cursor never moves backwards. O(N) for N villagers (record copy).
 */
export function markPerceived(world: WorldState, npcId: NpcId, perception: Perception): WorldState {
  const npc = world.npcs[npcId];
  if (!npc) throw new RangeError(`Unknown villager ${npcId}`);
  if (perception.self.id !== npcId) {
    throw new RangeError(`That perception belongs to ${perception.self.id}, not ${npcId}`);
  }
  if (perception.eventCursor <= npc.heardUpTo) return world;
  return {
    ...world,
    npcs: { ...world.npcs, [npcId]: { ...npc, heardUpTo: perception.eventCursor } },
  };
}
