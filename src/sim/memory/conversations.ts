import type { ConversationId, EventId, NpcId } from "@shared/ids";
import { PLAYER, type ActorId } from "../actors";
import { clipText } from "../actions/common";
import { CONVERSATION_CONFIG } from "../conversation/config";
import { eventNumber, eventsAfter } from "../event-log";
import { joinNames } from "../event-text";
import type { WorldEvent } from "../events";
import type { NameLookup } from "../perception-text";
import type { WorldState } from "../world";
import { MEMORY_CONFIG } from "./config";
import { eventSubjects, heuristicImportance } from "./importance";
import { addMemory, memoriesOf, withMemories } from "./store";
import { MEMORY_TEXT_MAX_CHARS } from "./types";

// Conversations are remembered as one memory each, not one per line (spec 160). Each villager in a conversation gets a
// single code-built memory when it ends: who, where, how long, what the others claimed, and, with the player, up to two
// of the player's lines (spec 169). Someone nearby who is not in it keeps one "Overheard …" memory for the whole
// conversation (spec 162). No model is involved.

type Ended = Extract<WorldEvent, { type: "conversation_ended" }>;
type Said = Extract<WorldEvent, { type: "said" }>;

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const isNpc = (id: ActorId): id is NpcId => id !== PLAYER;

/** The claims checked in these lines, in order: who made each and what it said. O(log M + K). */
function claimsIn(
  world: WorldState,
  lineEventIds: readonly EventId[],
): { speaker: ActorId; statement: string }[] {
  const [first] = lineEventIds;
  if (first === undefined) return [];
  const lines = new Set<string>(lineEventIds);
  const found: { speaker: ActorId; statement: string }[] = [];
  for (const event of eventsAfter(world, eventNumber(first) - 1)) {
    if (event.type === "claim_checked" && lines.has(event.saidEventId)) {
      found.push({ speaker: event.actorId, statement: event.statement });
    }
  }
  return found;
}

/**
 * The memory text for `npcId`: "You talked with Tom at The Chapel (4 lines). Tom claimed: "…" The newcomer said: "…"
 * and "…"" What others claimed is listed as said, never as true or false: a listener can't know which it was. At
 * most two claims, cut to the memory text limit. O(length).
 */
export function conversationMemoryText(
  world: WorldState,
  event: Ended,
  npcId: NpcId,
  names: NameLookup,
): string {
  const nameOf = (id: ActorId) => names.actors[id] ?? "someone";
  const others = event.participants.filter((id) => id !== npcId);
  const place = names.locations[event.locationId] ?? "somewhere";
  const lines = event.lineCount === 1 ? "1 line" : `${event.lineCount} lines`;
  const parts = [`You talked with ${joinNames(others.map(nameOf))} at ${place} (${lines}).`];
  for (const claim of claimsIn(world, event.lineEventIds)
    .filter((found) => found.speaker !== npcId && found.speaker !== PLAYER)
    .slice(0, 2)) {
    parts.push(`${capitalize(nameOf(claim.speaker))} claimed: ${JSON.stringify(claim.statement)}`);
  }
  if (event.playerLines.length > 0) {
    const quotes = event.playerLines.map((line) => JSON.stringify(line));
    parts.push(`${capitalize(nameOf(PLAYER))} said: ${joinNames(quotes)}`);
  }
  return clipText(parts.join(" "), MEMORY_TEXT_MAX_CHARS);
}

/**
 * One `conversation` memory for every villager in the conversation that ended (spec 160), in the order they joined.
 * A conversation with the player is at least `playerMemoryMinImportance` (spec 169); one between villagers starts at
 * `memoryImportance`, until the model scores it. Time O(P * (K + N + log M)).
 */
export function rememberConversation(
  world: WorldState,
  event: Ended,
  names: NameLookup,
): WorldState {
  const config = CONVERSATION_CONFIG;
  const withPlayer = event.participants.includes(PLAYER);
  let next = world;
  for (const npcId of event.participants.filter(isNpc)) {
    if (!next.npcs[npcId]) continue;
    next = addMemory(next, {
      npcId,
      time: event.time,
      kind: "conversation",
      text: conversationMemoryText(next, event, npcId, names),
      importance: withPlayer
        ? Math.max(config.memoryImportance, config.playerMemoryMinImportance)
        : config.memoryImportance,
      subjects: event.participants.filter((id) => id !== npcId).sort(),
      sourceEventIds: [...event.lineEventIds, event.id].slice(-MEMORY_CONFIG.maxSourceEvents),
      conversationId: event.conversationId,
    });
  }
  return next;
}

/** True if `npcId` is in the conversation this line belongs to (or is its speaker or the one spoken to). O(P). */
export function isInConversation(world: WorldState, said: Said, npcId: NpcId): boolean {
  if (npcId === said.actorId || npcId === said.toId) return true;
  const id = said.conversationId;
  return id !== undefined && (world.conversations[id]?.participants.includes(npcId) ?? false);
}

/**
 * `npcId`, who is near a conversation but not in it, overhears a line of it (spec 162). The first line they hear makes
 * one memory, "Overheard Tom telling Elda: "…""; later lines of the same conversation only add to its sources and time,
 * so the whole conversation is one memory. Taking a later time moves the memory to the end of the stream, so the
 * stream stays in time order when the villager remembered something else between two lines. O(K + N).
 */
export function rememberOverheard(
  world: WorldState,
  said: Said & { conversationId: ConversationId },
  npcId: NpcId,
  names: NameLookup,
): WorldState {
  const existing = memoriesOf(world, npcId).find(
    (memory) => memory.conversationId === said.conversationId,
  );
  if (existing) {
    const updated = {
      ...existing,
      time: said.time,
      sourceEventIds: [...existing.sourceEventIds, said.id].slice(-MEMORY_CONFIG.maxSourceEvents),
    };
    const others = memoriesOf(world, npcId).filter((memory) => memory.id !== existing.id);
    return withMemories(world, npcId, [...others, updated]);
  }
  const speaker = capitalize(names.actors[said.actorId] ?? "someone");
  const to = said.toId === null ? null : (names.actors[said.toId] ?? "someone");
  const line = JSON.stringify(said.text);
  const text =
    to === null
      ? `Overheard ${speaker} saying: ${line}`
      : `Overheard ${speaker} telling ${to}: ${line}`;
  return addMemory(world, {
    npcId,
    time: said.time,
    kind: "observation",
    text: clipText(text, MEMORY_TEXT_MAX_CHARS),
    importance: heuristicImportance(said, npcId, world),
    subjects: eventSubjects(said),
    sourceEventIds: [said.id],
    conversationId: said.conversationId,
  });
}
