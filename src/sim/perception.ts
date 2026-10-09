import type { EventId, LocationId, NpcId, ObjectId } from "@shared/ids";
import { compareStrings, entriesOf } from "@shared/records";
import { actorsAt, type ActorId } from "./actors";
import { EPOCH, timeOfDay, type GameTime, type TimeOfDay } from "./clock";
import { eventsAt } from "./event-log";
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
  /** Speech at this location since the NPC last thought, oldest first. */
  readonly heard: readonly HeardSpeech[];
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

/** Everything an NPC perceives right now. Throws if the id is not a villager in this world. */
export function perceive(world: WorldState, npcId: NpcId): Perception {
  const self = world.npcs[npcId];
  if (!self) throw new RangeError(`Unknown villager ${npcId}`);

  const actorsHere = actorsAt(world, self.location)
    .filter((actor) => actor.id !== npcId)
    .map(({ id, activity }) => ({ id, activity }));

  // Events from the minute of the last think are included again; each carries its id so readers can skip
  // ones they have already seen. Missing a line of speech would be worse than hearing one twice.
  const heard: HeardSpeech[] = [];
  for (const event of eventsAt(world, self.location, self.lastThinkAt ?? EPOCH)) {
    if (event.type === "said" && event.actorId !== npcId) {
      heard.push({
        eventId: event.id,
        speakerId: event.actorId,
        text: event.text,
        time: event.time,
      });
    }
  }

  return {
    time: world.time,
    timeOfDay: timeOfDay(world.time),
    location: self.location,
    objectsHere: visibleObjectsAt(world, self.location),
    actorsHere,
    carrying: inventoryOf(world, npcId),
    heard,
    self,
  };
}
