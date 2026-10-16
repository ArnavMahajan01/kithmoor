import { describe, expect, it } from "vitest";
import { batchTable, gateLines, median, parseBatchArgs, parseSeeds, type BatchRow } from "./batch";
import { compareLines } from "./compare";

describe("batches and comparisons (specs 195, 196)", () => {
  const row = (seed: number, over: Partial<BatchRow> = {}): BatchRow => ({
    seed,
    runId: `run-${seed}`,
    status: "finished",
    outcome: "solved",
    leakDay: 4,
    solvedDay: 6,
    hallucinationRate: 0.1,
    hallucinationsCaughtRate: 1,
    fallbacks: 2,
    avgLatencyMs: 800,
    avgDecisionLatencyMs: 900,
    callsPerDay: 100,
    stalledDays: 0,
    ...over,
  });

  it("reads seed ranges and lists", () => {
    expect(parseSeeds("1..4")).toEqual({ ok: true, value: [1, 2, 3, 4] });
    expect(parseSeeds("3,7,9")).toEqual({ ok: true, value: [3, 7, 9] });
    expect(parseSeeds("9..1").ok).toBe(false);
    expect(parseSeeds("lots").ok).toBe(false);
    expect(parseBatchArgs(["--seeds", "1..10", "--days", "30"])).toMatchObject({
      ok: true,
      value: { seedList: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], days: 30 },
    });
    expect(parseBatchArgs(["--days", "30"]).ok).toBe(false);
  });

  it("prints one row per seed and the means", () => {
    const table = batchTable([row(1), row(2, { outcome: "wrong", solvedDay: null })]);
    expect(table[0]).toMatch(/^seed\s+status\s+outcome\s+leak day\s+solved day/);
    expect(table).toHaveLength(6);
    expect(table.at(-1)).toMatch(/^mean\s+0 crashed\s+1\/2 solved/);
  });

  it("checks the phase 0 gate; a secret that never leaked counts as late", () => {
    const rows = Array.from({ length: 10 }, (_, i) => row(i + 1, { leakDay: i < 6 ? null : 2 }));
    const gate = gateLines(rows, 30);
    expect(gate[1]).toMatch(/^ {2}✓ crashes 0/);
    expect(gate[2]).toMatch(/^ {2}✓ secret first leaked: median never/);
    expect(gate[3]).toMatch(/^ {2}✓ solved by day 20: 10 of 10/);
    const bad = gateLines([row(1, { status: "crashed", solvedDay: null, leakDay: 1 })], 30);
    expect(bad.slice(1, 4).every((line) => line.startsWith("  ✗"))).toBe(true);
    expect(median([3, 1, 2])).toBe(2);
    expect(median([1, 2, 3, 4])).toBe(2.5);
  });

  it("compares two sets of runs by their means, marking better and worse", () => {
    const lines = compareLines([row(1), row(2)], [row(3, { fallbacks: 0, solvedDay: 4 })]);
    expect(lines[0]).toMatch(/^metric\s+A\s+B\s+B − A$/);
    expect(lines.find((l) => l.startsWith("fallbacks"))).toMatch(/2\s+0\s+-2 ▲$/);
    expect(lines.find((l) => l.startsWith("solved day"))).toMatch(/6\s+4\s+-2 ▲$/);
    expect(lines.find((l) => l.startsWith("stalled days"))).toMatch(/0\s+0\s+0$/);
  });
});
