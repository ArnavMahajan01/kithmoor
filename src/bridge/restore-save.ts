import type { Save } from "@persistence/save-schema";
import { restoreRng } from "@shared/rng";
import { toTotalMinutes } from "@sim/clock";
import { findRoute } from "@sim/pathing";
import type { WorldState } from "@sim/world";
import { buildRenderSnapshot, type LoopState, type RenderSnapshot } from "./render-snapshot";

/** A checked save restores truth; pending model work belongs to the abandoned runtime. O(world size). */
export function restoreSavedWorld(save: Save): WorldState {
  return {
    ...save.world,
    rngState: restoreRng(save.rngState).state(),
    npcs: Object.fromEntries(
      Object.entries(save.world.npcs).map(([id, npc]) => [
        id,
        { ...npc, thinking: false, thinkingSince: null },
      ]),
    ),
    conversations: Object.fromEntries(
      Object.entries(save.world.conversations).flatMap(([id, conversation]) => {
        if (!conversation) return [];
        const restored = { ...conversation };
        delete restored.replyPending;
        return [[id, restored]];
      }),
    ),
  };
}
/** Load-only timing reconstructs an ongoing walk even when its start event left the capped log. */
export function buildLoadedSnapshot(world: WorldState, loop: LoopState): RenderSnapshot {
  const snapshot = buildRenderSnapshot(world, loop);
  return {
    ...snapshot,
    actors: snapshot.actors.map((actor) => {
      if (!actor.walking) return actor;
      const route = findRoute(world.graph, actor.walking.from, actor.walking.to);
      return route.ok
        ? {
            ...actor,
            walking: {
              ...actor.walking,
              startedMinute: Math.max(
                0,
                toTotalMinutes(actor.walking.arrivesAt) - route.value.minutes,
              ),
            },
          }
        : actor;
    }),
  };
}
