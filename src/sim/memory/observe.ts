import { compareTime } from "../clock";
import { type NpcId } from "@shared/ids";
import { sortedKeys } from "@shared/records";
import { PLAYER } from "../actors";
import { clipText } from "../actions/common";
import { toTotalMinutes } from "../clock";
import { eventNumber, eventsAfter } from "../event-log";
import { describeEvent } from "../event-text";
import type { EventType, WorldEvent } from "../events";
import { learnWitnessedFacts } from "../knowledge/witness";
import { isMysteryObject } from "../objects";
import type { NameLookup } from "../perception-text";
import type { WorldState } from "../world";
import { MEMORY_CONFIG } from "./config";
import { isInConversation, rememberConversation, rememberOverheard } from "./conversations";
import { eventSubjects, heuristicImportance } from "./importance";
import { addMemory, memoriesOf, withMemories } from "./store";
import { MEMORY_TEXT_MAX_CHARS, type MemoryRecord, type NewMemory } from "./types";

// What a villager witnesses becomes a memory. After events happen, each one is shown to every villager where it
// happened (and always to the one who did it), worded from that villager's point of view with `describeEvent`, and
// added to their memory stream. A run of the same dull observation is merged into one memory with a count, so a long
// afternoon of fishing is one memory, not forty.

/**
 * Events nobody remembers: the bookkeeping around a model call, and thoughts. A thought is private reasoning, not
 * something that happened (its intent and plan are already in the villager's state), and remembering every thought
 * would split runs of the same observation so they could never merge.
 */
export const UNREMEMBERED_EVENTS: ReadonlySet<EventType> = new Set<EventType>([
  "filter_blocked",
  "think_started",
  "think_finished",
  "thought",
  "claim_checked",
  "conversation_started",
]);

/** The villagers who witness an event: everyone now at its location, and the villager who did it. Id order. O(N). */
export function witnessesOf(world: WorldState, event: WorldEvent): NpcId[] {
  return sortedKeys(world.npcs).filter((id) => {
    const npc = world.npcs[id];
    return (
      npc !== undefined &&
      !npc.offMap &&
      (!npc.presentSince || compareTime(event.time, npc.presentSince) >= 0) &&
      (id === event.actorId || npc.location === event.locationId)
    );
  });
}

/**
 * The memory `npcId` forms of `event`: the event in words from their point of view (cut to the memory text limit), its
 * subjects, and the importance heuristic. Their own refusal is a `rejection`; anything else an `observation`. O(1).
 */
export function observationFor(
  world: WorldState,
  event: WorldEvent,
  npcId: NpcId,
  names: NameLookup,
): NewMemory {
  const text = describeEvent(event, names, npcId).replace(/\s+/g, " ");
  return {
    npcId,
    time: event.time,
    kind: event.type === "action_rejected" && event.actorId === npcId ? "rejection" : "observation",
    text: clipText(text, MEMORY_TEXT_MAX_CHARS),
    importance: heuristicImportance(event, npcId, world),
    subjects: eventSubjects(event),
    sourceEventIds: [event.id],
  };
}

/** True if an observation may be merged with the same one again: it is not about the player or a mystery object. O(S). */
function isMergeable(world: WorldState, memory: Pick<MemoryRecord, "kind" | "subjects">): boolean {
  return (
    memory.kind === "observation" &&
    !memory.subjects.some((id) => id === PLAYER || isMysteryObject(world, id))
  );
}

/**
 * Adds an observation to its villager's stream, or merges it into their latest memory when that is the same
 * observation (same text) from at most `dedupeWindowMinutes` earlier, and neither is about the player or a mystery
 * object. A merged memory takes the newer time, counts one more (`count`), keeps the higher importance, and keeps the
 * last `maxSourceEvents` source events. Time O(K + N) for K memories of that villager and N villagers.
 */
export function rememberObservation(world: WorldState, memory: NewMemory): WorldState {
  const memories = memoriesOf(world, memory.npcId);
  const last = memories.at(-1);
  const gap = last ? toTotalMinutes(memory.time) - toTotalMinutes(last.time) : Infinity;
  if (
    !last ||
    last.text !== memory.text ||
    gap > MEMORY_CONFIG.dedupeWindowMinutes ||
    !isMergeable(world, last) ||
    !isMergeable(world, memory)
  ) {
    return addMemory(world, memory);
  }
  const merged: MemoryRecord = {
    ...last,
    time: memory.time,
    count: (last.count ?? 1) + 1,
    importance: Math.max(last.importance, memory.importance),
    sourceEventIds: [...last.sourceEventIds, ...memory.sourceEventIds].slice(
      -MEMORY_CONFIG.maxSourceEvents,
    ),
  };
  return withMemories(world, memory.npcId, [...memories.slice(0, -1), merged]);
}

/**
 * Turns every event since the last call (`observedUpTo`) into memories for its witnesses, skipping
 * `UNREMEMBERED_EVENTS`, and moves the cursor past them. Witnesses also learn any fact the event shows
 * (`learnWitnessedFacts`, spec 144). Conversations are different (memory/conversations.ts): a line said in one is not
 * remembered by those in it, who get one memory of the whole conversation when it ends (`conversation_ended`), while
 * anyone else there keeps one "Overheard …" memory of it. Call it after every tick and after every round of thinking;
 * witnesses are whoever is at the place when it runs, so calling it often keeps that exact. `names` are the display
 * names (with the villagers' names from the cast). Pure and deterministic.
 * Time O(E * (W * (K + N) + F * P)) for E new events, W witnesses each, K memories per villager, N villagers, and F
 * facts with P witness patterns each.
 */
export function recordObservations(world: WorldState, names: NameLookup): WorldState {
  const events = eventsAfter(world, world.observedUpTo);
  const last = events.at(-1);
  if (!last) return world;
  let next = world;
  for (const event of events) {
    if (event.type === "conversation_ended") {
      next = rememberConversation(next, event, names);
      continue;
    }
    if (UNREMEMBERED_EVENTS.has(event.type)) continue;
    const witnesses = witnessesOf(next, event);
    for (const witness of witnesses) {
      if (event.type === "said" && event.conversationId !== undefined) {
        // A line of a conversation: those in it remember the whole conversation once it ends; others overhear it.
        if (!isInConversation(next, event, witness)) {
          next = rememberOverheard(
            next,
            { ...event, conversationId: event.conversationId },
            witness,
            names,
          );
        }
        continue;
      }
      next = rememberObservation(next, observationFor(next, event, witness, names));
    }
    next = learnWitnessedFacts(next, event, witnesses);
  }
  return { ...next, observedUpTo: eventNumber(last.id) };
}
