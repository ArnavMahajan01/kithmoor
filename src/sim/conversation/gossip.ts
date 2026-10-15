import type { NpcId } from "@shared/ids";
import { compareStrings, sortedKeys } from "@shared/records";
import type { ActorId } from "../actors";
import { compareTime, toTotalMinutes } from "../clock";
import { memoriesOf } from "../memory/store";
import type { MemoryRecord } from "../memory/types";
import type { WorldState } from "../world";
import { CONVERSATION_CONFIG } from "./config";

// Something to talk about (spec 161). When a villager joins a conversation, up to two of their recent, important
// memories about someone who is not in it are picked and shown in their turn prompt as "On your mind". Nothing makes
// them bring it up. A memory that touches anything one of their secrets is about is never picked.

/** Who and what the villager's secrets are about. O(S * T) for S secrets of T subjects. */
function secretSubjects(world: WorldState, npcId: NpcId): Set<string> {
  const subjects = new Set<string>();
  for (const factId of sortedKeys(world.secrets[npcId] ?? {})) {
    for (const subject of world.facts[factId]?.subjects ?? []) subjects.add(subject);
  }
  return subjects;
}

const isPerson = (id: string) => id === "player" || id.startsWith("npc:");

/**
 * The texts of up to `gossipMax` memories `npcId` might bring up with `participants`: at least `gossipMinImportance`,
 * from the last `gossipWindowMinutes`, about a person who is neither the villager nor in the conversation, and touching
 * none of the villager's secrets. Most important first, then newest, then by id. Time O(K log K) for K memories.
 */
export function pickGossip(
  world: WorldState,
  npcId: NpcId,
  participants: readonly ActorId[],
): string[] {
  const config = CONVERSATION_CONFIG;
  const present = new Set<string>([npcId, ...participants]);
  const secret = secretSubjects(world, npcId);
  const now = toTotalMinutes(world.time);
  const fits = (memory: MemoryRecord) =>
    memory.importance >= config.gossipMinImportance &&
    now - toTotalMinutes(memory.time) <= config.gossipWindowMinutes &&
    memory.subjects.some((id) => isPerson(id) && !present.has(id)) &&
    !memory.subjects.some((id) => secret.has(id));
  return memoriesOf(world, npcId)
    .filter(fits)
    .sort(
      (a, b) =>
        b.importance - a.importance || compareTime(b.time, a.time) || compareStrings(a.id, b.id),
    )
    .slice(0, config.gossipMax)
    .map((memory) => memory.text);
}
