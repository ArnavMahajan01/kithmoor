import type { NpcId } from "@shared/ids";
import { isBusy } from "../actors";
import type { WorldState } from "../world";

/**
 * True if a villager is free to talk: in the world, not busy with something (walking, waiting, sleeping), not already
 * in a conversation, and not waiting on a model call. O(1).
 */
export function isFreeToTalk(world: WorldState, npcId: NpcId): boolean {
  const npc = world.npcs[npcId];
  return (
    npc !== undefined &&
    !npc.offMap &&
    !isBusy(npc, world.time) &&
    npc.pending === null &&
    npc.inConversation === null &&
    !npc.thinking
  );
}

/** A player may interrupt a stationary wait, but never travel, thinking or another conversation. O(1). */
export function isFreeForPlayerTalk(world: WorldState, npcId: NpcId): boolean {
  const npc = world.npcs[npcId];
  return (
    npc !== undefined &&
    !npc.offMap &&
    npc.pending === null &&
    npc.inConversation === null &&
    !npc.thinking
  );
}
