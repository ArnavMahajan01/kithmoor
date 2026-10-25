import { expect, it } from "vitest";
import { createMockBrain } from "@brain/adapters/mock";
import { benchmarkModel, benchmarkTable, BENCHMARK_CASES } from "./run";

const valid = { thought: "The village is quiet.", intent: "wait", say: null, plan: [] };
it("uses twenty identical normal decision prompts per model and prints measured table values", async () => {
  const first = createMockBrain(() => valid),
    second = createMockBrain(() => valid);
  let clock = 0;
  const now = () => {
    clock += 10;
    return clock;
  };
  const a = await benchmarkModel("scripted-a", first, now),
    b = await benchmarkModel("scripted-b", second, now);
  expect(BENCHMARK_CASES).toHaveLength(20);
  expect(new Set(BENCHMARK_CASES.map((entry) => entry.id)).size).toBe(20);
  expect(first.calls).toHaveLength(20);
  expect(second.calls).toEqual(first.calls);
  expect(a.cases.every((entry) => entry.valid && entry.latencyMs === 10)).toBe(true);
  expect(benchmarkTable([a, b])).toContain("scripted-a | 20/20 (100%) | 20/20 | 10 | 10 | 10");
  expect(benchmarkTable([a, b])).toContain("scripted-b");
});

it("counts schema retries separately and preserves failures before any mind fallback", async () => {
  let calls = 0;
  const retrying = createMockBrain(() => (++calls % 2 ? { wrong: true } : valid));
  const retried = await benchmarkModel("retrying", retrying);
  expect(retrying.calls).toHaveLength(40);
  expect(benchmarkTable([retried])).toContain("20/20 (100%) | 0/20");
  const invalid = await benchmarkModel(
    "invalid",
    createMockBrain(() => ({ wrong: true })),
  );
  expect(invalid.cases.every((entry) => !entry.valid && entry.error === "invalid_output")).toBe(
    true,
  );
  expect(benchmarkTable([invalid])).toContain("0/20 (0%)");
  expect(
    benchmarkTable([{ model: "missing", available: false, error: "not installed", cases: [] }]),
  ).toContain("unavailable");
});
