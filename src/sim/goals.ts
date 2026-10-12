import type { NpcId } from "@shared/ids";
import { clipText } from "./actions/common";
import { GOALS_MAX } from "./npc-profile";
import type { NpcState } from "./npc-state";
import type { WorldState } from "./world";

// A villager's goals for the day. Reflection replaces them each night (minds/memory/reflection); pinned goals, such as
// the ones a mystery gives a villager, always stay, first in the list, whatever reflection decides.

/** A goal is a short phrase; longer text is cut. */
export const GOAL_MAX_CHARS = 120;

const key = (goal: string) => goal.trim().toLowerCase().replace(/\s+/g, " ");

/**
 * Pinned goals first, then the new ones in order, each trimmed and cut to `GOAL_MAX_CHARS`, blanks and repeats (ignoring
 * case and spacing) dropped, at most `GOALS_MAX` in all. O(G) for G goals.
 */
export function mergeGoals(pinned: readonly string[], goals: readonly string[]): string[] {
  const seen = new Set<string>();
  const merged: string[] = [];
  for (const goal of [...pinned, ...goals]) {
    const text = clipText(goal, GOAL_MAX_CHARS);
    if (text === "" || seen.has(key(text)) || merged.length >= GOALS_MAX) continue;
    seen.add(key(text));
    merged.push(text);
  }
  return merged;
}

function withNpc(world: WorldState, npcId: NpcId, change: (npc: NpcState) => NpcState): WorldState {
  const npc = world.npcs[npcId];
  if (!npc) throw new RangeError(`Unknown villager ${npcId}`);
  return { ...world, npcs: { ...world.npcs, [npcId]: change(npc) } };
}

/**
 * Returns a new world with the villager's goals replaced by `goals`, keeping their pinned goals (`mergeGoals`). Throws
 * if the id is not a villager. O(N + G) for N villagers.
 */
export function setGoals(world: WorldState, npcId: NpcId, goals: readonly string[]): WorldState {
  return withNpc(world, npcId, (npc) => ({ ...npc, goals: mergeGoals(npc.pinnedGoals, goals) }));
}

/**
 * Returns a new world with these goals pinned for the villager (replacing earlier pins) and placed first in their
 * goals. Throws if the id is not a villager or there are more than `GOALS_MAX` pins. O(N + G).
 */
export function pinGoals(world: WorldState, npcId: NpcId, pinned: readonly string[]): WorldState {
  if (pinned.length > GOALS_MAX) {
    throw new RangeError(`At most ${GOALS_MAX} goals can be pinned, got ${pinned.length}`);
  }
  const kept = mergeGoals(pinned, []);
  return withNpc(world, npcId, (npc) => ({
    ...npc,
    pinnedGoals: kept,
    goals: mergeGoals(kept, npc.goals),
  }));
}

/** A one-line opinion is cut to this many characters. */
export const OPINION_MAX_CHARS = 160;

/**
 * Returns a new world with the villager's one-line opinion of the player replaced (trimmed and cut). A blank opinion
 * leaves the old one. Throws if the id is not a villager. O(N).
 */
export function setOpinionOfPlayer(world: WorldState, npcId: NpcId, opinion: string): WorldState {
  const text = clipText(opinion, OPINION_MAX_CHARS);
  if (text === "") return world;
  return withNpc(world, npcId, (npc) => ({ ...npc, opinionOfPlayer: text }));
}
