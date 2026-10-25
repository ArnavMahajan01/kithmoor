import {
  FilterCategorySchema,
  type FilterCounterKey,
  type FilterDirection,
} from "@shared/filter-counts";
import { isId } from "@shared/ids";
import { appendEvent } from "./event-log";
import type { WorldState } from "./world";
/** Records one rejected result, not each matching word. Fixed-size counters; event-log copy O(cap). No rejected text. */
export function recordFilterHit(
  world: WorldState,
  hit: { direction: FilterDirection; category: string; npcId?: string | undefined },
): WorldState {
  const checked = FilterCategorySchema.safeParse(hit.category);
  const category = checked.success ? checked.data : "other";
  const key: FilterCounterKey = `blocked_${hit.direction}_${category}`;
  const actorId =
    hit.npcId && isId("npc", hit.npcId) && world.npcs[hit.npcId] ? hit.npcId : "player";
  const actor = actorId === "player" ? world.player : world.npcs[actorId];
  return appendEvent(
    { ...world, counters: { ...world.counters, [key]: (world.counters[key] ?? 0) + 1 } },
    {
      type: "filter_blocked",
      time: world.time,
      actorId,
      locationId: actor?.location ?? world.player.location,
      direction: hit.direction,
      category,
    },
  );
}
