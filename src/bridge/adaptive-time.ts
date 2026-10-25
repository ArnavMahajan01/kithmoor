import { entriesOf } from "@shared/records";
import type { NpcId } from "@shared/ids";
import type { WorldState } from "@sim/world";
import { nearbyLocations, npcPriority } from "@minds/performance/distance";

export const ADAPTIVE_TIME = { waitMs: 5_000, minimumFactor: 0.5 } as const;
export interface AdaptiveTimeConfig {
  readonly waitMs: number;
  readonly minimumFactor: number;
}

/** Runtime-only real wait observations; no clock or scheduler in the simulation. O(N + graph degree), O(N) space. */
export function createAdaptiveTime(config: AdaptiveTimeConfig = ADAPTIVE_TIME) {
  if (
    !Number.isFinite(config.waitMs) ||
    config.waitMs <= 0 ||
    !Number.isFinite(config.minimumFactor) ||
    config.minimumFactor < 0.5 ||
    config.minimumFactor > 1
  )
    throw new RangeError("Adaptive time requires positive waitMs and a factor between 0.5 and 1");
  const waiting = new Map<NpcId, number>();
  return {
    observe(world: WorldState, nowMs: number): number {
      const near = nearbyLocations(world);
      let delayed = false;
      for (const id of waiting.keys()) if (!world.npcs[id]?.thinking) waiting.delete(id);
      for (const [id, npc] of entriesOf(world.npcs)) {
        if (!npc.thinking) continue;
        const since = waiting.get(id) ?? nowMs;
        waiting.set(id, since);
        if (npcPriority(world, id, near) === "near" && nowMs - since > config.waitMs)
          delayed = true;
      }
      return delayed ? config.minimumFactor : 1;
    },
    reset() {
      waiting.clear();
    },
  };
}
