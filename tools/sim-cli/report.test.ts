import { describe, expect, it } from "vitest";
import { npcId } from "@shared/ids";
import { PLAYER } from "@sim/actors";
import type { WorldEvent } from "@sim/events";
import { firstLeak, percentile, summarizeDay, totalsOf } from "./report";
import { startingWorld } from "./runner";
import { daySummaryLines } from "./transcript";

const MARA = npcId("npc:mara");
const TOM = npcId("npc:tom");
const world = startingWorld(42, "stolen-relic");

describe("day summaries and the report (specs 189, 190)", () => {
  it("percentile is nearest-rank, 0 for nothing", () => {
    expect(percentile([], 95)).toBe(0);
    expect(percentile([5, 1, 3, 2, 4], 95)).toBe(5);
    expect(percentile([5, 1, 3, 2, 4], 50)).toBe(3);
  });

  it("counts a day's calls, fallbacks and claims", () => {
    const events = [
      {
        type: "think_finished",
        ok: false,
        id: "evt:1",
        time: { day: 1, minute: 400 },
        actorId: MARA,
      },
      {
        type: "claim_checked",
        id: "evt:2",
        time: { day: 1, minute: 401 },
        actorId: TOM,
        saidEventId: "evt:1",
        category: "hallucinated",
        factId: null,
        rumorId: "rumor:1",
        statement: "x",
      },
    ] as unknown as WorldEvent[];
    const calls = [
      { day: 1, purpose: "decision", latencyMs: 100, ok: true },
      { day: 1, purpose: "decision", latencyMs: 300, ok: false },
      { day: 1, purpose: "referee", latencyMs: 50, ok: true },
    ];
    const day = summarizeDay(world, 1, calls, events);
    expect(day).toMatchObject({
      calls: 3,
      failedCalls: 1,
      avgDecisionLatencyMs: 200,
      fallbacks: 1,
      refereeCalls: 1,
      hallucinationsCaught: 1,
      mystery: { known: 0, total: 4 },
    });
    expect(totalsOf([day], calls)).toMatchObject({ calls: 3, fallbacks: 1, callsPerDay: 3 });
    expect(daySummaryLines(day)[0]?.text).toBe("═══ Day 1 summary ═══");
  });

  it("a leak is the culprit's secret held by anyone else, not from the seed", () => {
    expect(firstLeak(world)).toBeNull();
    const knowledge = {
      ...world.knowledge,
      [PLAYER]: {
        "fact:relic-under-well": {
          learnedAt: { day: 4, minute: 420 },
          source: "witnessed",
          believed: true,
        },
      },
    };
    expect(firstLeak({ ...world, knowledge })).toEqual({
      day: 4,
      source: "witnessed",
    });
  });
});
