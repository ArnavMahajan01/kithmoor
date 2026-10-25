import { expect, it } from "vitest";
import { createMockBrain } from "@brain/adapters/mock";
import { compareTime } from "@sim/clock";
import { tick } from "@sim/scheduler";
import { cast, decision, mara, tom, moveNpc, world } from "../test-support";
import { runMindStep } from "../mind-loop";
import { distanceThinkEligibility, distanceThinkGap } from "./thinking-lod";
it("uses near times one and far times three for configured base gaps", () => {
  expect(distanceThinkGap("near", 15)).toBe(15);
  expect(distanceThinkGap("far", 15)).toBe(45);
  expect(distanceThinkGap("far", 60)).toBe(180);
  expect(() => distanceThinkGap("far", NaN)).toThrow();
});
it("schedules distant idle decisions less often without changing near gaps", async () => {
  const initial = world();
  const placed = moveNpc(initial, tom, initial.player.location);
  const brain = createMockBrain(() => decision());
  const next = await runMindStep(placed, brain, { cast });
  expect(next.npcs[tom]?.nextThinkAt).toEqual({ day: 1, minute: 390 });
  expect(next.npcs[mara]?.nextThinkAt).toEqual({ day: 1, minute: 390 });
  expect(distanceThinkEligibility(tick(next, 30), [mara, tom])).not.toContain(mara);
  const later = await runMindStep(tick(next, 30), brain, { cast });
  expect(brain.calls.filter((call) => call.purpose === "decision")).toHaveLength(4);
  expect(compareTime(later.npcs[mara]!.nextThinkAt, next.npcs[mara]!.nextThinkAt)).toBe(0);
});

it("defers distant plan completion but releases it when the player approaches", async () => {
  const brain = createMockBrain(() =>
    decision({ plan: [{ type: "wait", minutes: 5, activity: "working" }] }),
  );
  const initial = world();
  const next = await runMindStep(initial, brain, { cast });
  const later = tick(next, 10);
  expect(distanceThinkEligibility(later, [mara])).not.toContain(mara);
  const approached = {
    ...later,
    player: { ...later.player, location: later.npcs[mara]!.location },
  };
  expect(distanceThinkEligibility(approached, [mara])).toContain(mara);
  expect(distanceThinkEligibility(tick(next, 90), [mara])).toContain(mara);
});

it("keeps runtime distance intervals when unrelated events have pruned the old think event", () => {
  const initial = world();
  const later = tick(initial, 10);
  expect(
    distanceThinkEligibility({ ...later, events: [] }, [mara], 30, new Map([[mara, 360]])),
  ).not.toContain(mara);
});
