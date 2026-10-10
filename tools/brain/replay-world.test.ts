import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createMockBrain } from "@brain/adapters/mock";
import { createReplayBrain } from "@brain/adapters/replay";
import { createMemoryCallLog, withCallLog } from "@brain/call-log";
import { createFileCallLog, readCallLogFile } from "@brain/call-log-file";
import { hashNumber } from "@shared/hash";
import { createStarterWorld } from "../shared/starter-world";
import { runToyMinds, toyDecisionSchema, TOY_PURPOSE } from "./toy-mind";

let dir = "";
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "kithmoor-replay-"));
});
afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

const KINDS = ["walk", "say", "wait"] as const;

/** A mock "mind": a fixed rule from the prompt text to a decision, so the mock run is the same every time. */
function scriptedMock() {
  const places = Object.keys(createStarterWorld(1).graph.locations).sort();
  return createMockBrain((call) => {
    const text = call.messages.map((m) => m.content).join("|");
    const h = hashNumber(text);
    return {
      kind: KINDS[h % 3],
      place: places[h % places.length],
      text: `Hello number ${h % 97}.`,
    };
  });
}

const ROUNDS = 12;

describe("replaying a mock-generated log", () => {
  it("reproduces the same world", async () => {
    const log = createMemoryCallLog(10_000);
    const recorded = withCallLog(scriptedMock(), log, { runId: "original" });
    const original = await runToyMinds(createStarterWorld(7), recorded, ROUNDS);

    // The run did something worth reproducing.
    expect(log.entries().length).toBeGreaterThan(10);
    expect(original.events.length).toBeGreaterThan(10);

    const replayed = await runToyMinds(
      createStarterWorld(7),
      createReplayBrain(log.entries()),
      ROUNDS,
    );
    expect(replayed).toEqual(original);
  });

  it("reproduces the same world from a calls.jsonl file on disk", async () => {
    const fileLog = createFileCallLog("original", dir);
    const recorded = withCallLog(scriptedMock(), fileLog, { runId: "original" });
    const original = await runToyMinds(createStarterWorld(7), recorded, ROUNDS);

    const read = readCallLogFile(fileLog.path);
    if (!read.ok) throw new Error(read.error);
    const replay = createReplayBrain(read.value);
    const replayed = await runToyMinds(createStarterWorld(7), replay, ROUNDS);

    expect(replayed).toEqual(original);
    expect(replay.remaining()).toBe(0);
  });

  it("is not just the same by accident: a different mock run gives a different world", async () => {
    const log = createMemoryCallLog(10_000);
    const a = await runToyMinds(
      createStarterWorld(7),
      withCallLog(scriptedMock(), log, { runId: "a" }),
      ROUNDS,
    );
    const waiting = createMockBrain(() => ({
      kind: "wait",
      place: Object.keys(a.graph.locations)[0],
      text: "",
    }));
    const b = await runToyMinds(createStarterWorld(7), waiting, ROUNDS);
    expect(b).not.toEqual(a);
  });

  it("stops with a mismatch error, not a wrong world, if the game asks for something else", async () => {
    const log = createMemoryCallLog();
    await runToyMinds(createStarterWorld(7), withCallLog(scriptedMock(), log, { runId: "a" }), 1);
    const replay = createReplayBrain(log.entries());
    const result = await replay.think({
      purpose: "reflection",
      system: "s",
      messages: [],
      schema: toyDecisionSchema(["loc:square"]),
      priority: "background",
    });
    expect(result).toMatchObject({ ok: false, error: { kind: "replay_mismatch" } });
    expect(TOY_PURPOSE).toBe("toy-decision");
  });
});

describe("a brain that fails does not stop the world", () => {
  it("lets the villagers do nothing while the clock keeps moving", async () => {
    const brain = createMockBrain({}); // nothing scripted: every call fails with a config error
    const start = createStarterWorld(7);
    const end = await runToyMinds(start, brain, 4);
    expect(end.time.minute).toBeGreaterThan(start.time.minute);
    expect(Object.values(end.npcs).every((npc) => npc.activity === "idle")).toBe(true);
  });
});
