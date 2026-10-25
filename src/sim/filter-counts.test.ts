import { expect, it } from "vitest";
import { filterCounts } from "@shared/filter-counts";
import { WorldSchema } from "@persistence/world-schema";
import { checkInvariants } from "./invariants";
import { starterWorld } from "./test-world";
import { recordFilterHit } from "./filter-counts";
import { recordObservations } from "./memory/observe";
import { buildNames } from "./perception-text";
import { STARTER_NPCS } from "@content/npcs";
it("counts directions/categories with a typed private event and no new villager memories", () => {
  const initial = starterWorld();
  const input = { direction: "input" as const, category: "explicit" };
  const one = recordFilterHit(initial, input);
  const two = recordFilterHit(one, { direction: "output", category: "hate", npcId: "npc:mara" });
  const next = recordFilterHit(two, { direction: "output", category: "not-a-category" });
  expect(filterCounts(next.counters)).toEqual({
    input: { explicit: 1 },
    output: { hate: 1, other: 1 },
  });
  expect(initial.counters).not.toHaveProperty("blocked_input_explicit");
  expect(recordFilterHit(initial, input)).toEqual(one);
  expect(next.events.every((e) => e.type === "filter_blocked")).toBe(true);
  expect(recordObservations(next, buildNames(next, STARTER_NPCS)).memories).toEqual(
    initial.memories,
  );
  expect(WorldSchema.safeParse(next).success).toBe(true);
  expect(checkInvariants(next)).toEqual([]);
});
