import { readFileSync } from "node:fs";
import { createMemoryCallLog, type CallLogEntry } from "@brain/call-log";
import { describe, expect, it } from "vitest";
import { brainBuilder } from "./brains";
import { parsePlayerScript } from "./player-script";
import { RunReportSchema } from "./report";
import { runSim, type RunConfig } from "./runner";
import type { TranscriptLine } from "./transcript";

const askEveryone = (() => {
  const parsed = parsePlayerScript(readFileSync("tools/fixtures/player-ask-everyone.json", "utf8"));
  if (!parsed.ok) throw new Error(parsed.error);
  return parsed.value;
})();

function config(overrides: Partial<RunConfig> = {}): RunConfig {
  return {
    cast: "starter",
    runId: "test",
    seed: 42,
    days: 1,
    mystery: "stolen-relic",
    brain: "mock",
    playerScript: null,
    commands: [],
    ...overrides,
  };
}

const mock = (seed: number) =>
  brainBuilder({
    provider: "mock",
    runId: "test",
    seed,
    env: { OLLAMA_URL: "http://localhost:11434" },
  });

describe("the harness loop (specs 185, 189, 190)", () => {
  it("runs one day with the mock brain: villagers think, a summary at midnight, a valid report", async () => {
    const lines: TranscriptLine[] = [];
    const { report, world } = await runSim(config(), mock(42), {
      onLines: (l) => lines.push(...l),
    });
    expect(world.time).toEqual({ day: 2, minute: 0 });
    expect(report.status).toBe("finished");
    expect(report.daySummaries.map((d) => d.day)).toEqual([1]);
    expect(report.totals.callsByPurpose["decision"]).toBeGreaterThan(20);
    expect(report.totals.fallbacks).toBe(0);
    expect(lines.some((l) => l.kind === "thought")).toBe(true);
    expect(lines.filter((l) => l.text === "═══ Day 1 summary ═══")).toHaveLength(1);
    expect(RunReportSchema.safeParse(report).success).toBe(true);
  });

  it("is deterministic with the mock brain: the same seed gives the same world hash", async () => {
    const a = await runSim(config({ days: 2 }), mock(7));
    const b = await runSim(config({ days: 2 }), mock(7));
    expect(a.report.finalHash).toBe(b.report.finalHash);
    const other = await runSim(config({ days: 2, seed: 8 }), mock(8));
    expect(other.report.finalHash).not.toBe(a.report.finalHash);
  });

  it("the scripted player asks everyone, and solves the mystery by accusing Mara with the evidence", async () => {
    const { report, applied } = await runSim(
      config({ days: 20, playerScript: "ask-everyone", commands: askEveryone }),
      mock(1),
    );
    expect(report.outcome).toBe("solved");
    expect(report.solvedByScriptDay).not.toBeNull();
    expect(report.secretFirstLeakedDay).not.toBeNull();
    expect(applied.some((entry) => entry.cmd.type === "accuse")).toBe(true);
    // The director had to expose the relic under the well for the player to see.
    expect(report.totals.nudges).toBeGreaterThan(0);
  });

  it("replays a run exactly from its calls and the player's commands (spec 193)", async () => {
    const log = createMemoryCallLog(100_000);
    const first = await runSim(
      config({ days: 4, playerScript: "ask-everyone", commands: askEveryone }),
      mock(3),
      {},
      log,
    );
    const entries: CallLogEntry[] = [...log.entries()];
    const replay = await runSim(
      config({ days: 4, brain: "replay", playerScript: "ask-everyone", commands: first.applied }),
      brainBuilder({
        provider: "replay",
        runId: "replay",
        seed: 3,
        env: { OLLAMA_URL: "http://localhost:11434" },
        replayEntries: entries,
      }),
    );
    expect(replay.report.finalHash).toBe(first.report.finalHash);
    expect(replay.report.totals.calls).toBe(first.report.totals.calls);
  });

  it("stops with a report of what ran when asked to (Ctrl-C)", async () => {
    const stop = new AbortController();
    stop.abort();
    const { report } = await runSim(config({ days: 3 }), mock(1), { signal: stop.signal });
    expect(report.status).toBe("finished");
    expect(report.finalTime).toBe("Day 1 06:00");
  });

  it("reports a crash instead of throwing, with what ran before it", async () => {
    const broken = () => ({
      brain: {
        think: () => {
          throw new Error("the brain fell over");
        },
      },
      model: "broken",
    });
    const { report } = await runSim(config(), broken);
    expect(report.status).toBe("crashed");
    expect(report.error).toContain("the brain fell over");
    expect(report.daySummaries).toHaveLength(1);
  });

  it("runs the village without a mystery", async () => {
    const { report, world } = await runSim(config({ mystery: null }), mock(42));
    expect(world.mystery).toBeNull();
    expect(report.daySummaries[0]?.mystery).toBeNull();
    expect(report.secretFirstLeakedDay).toBeNull();
  });
});

it("writes blocked input/output category counts into the checked run report without retaining rejected text", async () => {
  const commands = parsePlayerScript(
    JSON.stringify([{ at: "Day 1 06:10", cmd: { type: "say", text: "p0rn" } }]),
  );
  if (!commands.ok) throw new Error(commands.error);
  const { createMockBrain } = await import("@brain/adapters/mock");
  const brain = createMockBrain((call) =>
    call.purpose === "decision"
      ? { thought: "Quiet.", intent: "Wait", say: "p0rn", plan: [] }
      : undefined,
  );
  const { report, world } = await runSim(config({ commands: commands.value }), () => ({
    brain,
    model: "scripted-filter-test",
  }));
  expect(report.filterHits?.input.explicit).toBe(1);
  expect(report.filterHits?.output.explicit).toBeGreaterThan(0);
  expect(JSON.stringify(world)).not.toContain("p0rn");
  expect(RunReportSchema.safeParse(report).success).toBe(true);
});

it("records initial routine admissions separately from model calls and replays them from the report", async () => {
  const { createQueuedBrain } = await import("@brain/queue");
  const { withCallLog } = await import("@brain/call-log");
  const { createHarnessMockBrain } = await import("./mock-brain");
  const { cast } = await import("./runner");
  const { ok } = await import("@shared/result");
  const log = createMemoryCallLog(100_000);
  let release = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const original = await runSim(
    config({ mystery: null }),
    (sink, current) => {
      // This queue is the brain queue, not a fabricated statistic.
      const brain = createQueuedBrain(
        withCallLog(createHarnessMockBrain({ seed: 42, cast, world: current }), sink, {
          runId: "routine-report",
        }),
      );
      void brain.run({
        priority: "far",
        start: async () => {
          await gate;
          return ok(0);
        },
      });
      for (let i = 0; i < 5; i++)
        void brain.run({ priority: "far", start: () => Promise.resolve(ok(0)) });
      return { brain, model: "mock", stats: brain.stats };
    },
    {
      onEvents: (events) => {
        if (
          events.some((event) => event.type === "thought" && event.intent === "Follow my routine")
        )
          release();
      },
    },
    log,
  );
  expect(original.report.routineChoices?.length).toBeGreaterThan(0);
  expect(original.report.routineChoices?.every((choice) => choice.phase === "initial")).toBe(true);
  const replay = await runSim(
    config({
      mystery: null,
      brain: "replay",
      replayRoutineChoices: original.report.routineChoices,
    }),
    brainBuilder({
      provider: "replay",
      runId: "routine-report-replay",
      seed: 42,
      env: { OLLAMA_URL: "http://localhost:11434" },
      replayEntries: log.entries(),
    }),
  );
  expect(replay.report.finalHash).toBe(original.report.finalHash);
  expect(replay.report.status).toBe("finished");
});
