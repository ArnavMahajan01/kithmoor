import { mkdtempSync, readFileSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createMockBrain } from "./adapters/mock";
import { withCallLog } from "./call-log";
import { createFileCallLog, readCallLogFile } from "./call-log-file";
import { GOOD_DECISION, TestDecisionSchema, expectErr, expectOk } from "./test-support";

let dir = "";
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "kithmoor-calls-"));
});
afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

const ask = {
  purpose: "decision",
  system: "You are Mara.",
  messages: [{ role: "user", content: "What now?" }],
  schema: TestDecisionSchema,
  priority: "near",
} as const;

describe("createFileCallLog", () => {
  it("writes runs/<runId>/calls.jsonl, one line per call, and reads it back", async () => {
    const log = createFileCallLog("run-7", dir);
    expect(log.path).toBe(join(dir, "run-7", "calls.jsonl"));
    expect(existsSync(log.path)).toBe(false);

    const brain = withCallLog(
      createMockBrain({ decision: [GOOD_DECISION, { ...GOOD_DECISION, intent: "rest" }] }),
      log,
      {
        runId: "run-7",
      },
    );
    await brain.think(ask);
    await brain.think(ask);

    const lines = readFileSync(log.path, "utf8").trimEnd().split("\n");
    expect(lines).toHaveLength(2);
    expect(JSON.parse(lines[0] ?? "")).toMatchObject({
      callId: "call:1",
      runId: "run-7",
      purpose: "decision",
    });

    const entries = expectOk(readCallLogFile(log.path));
    expect(entries.map((e) => e.parsed)).toEqual([
      GOOD_DECISION,
      { ...GOOD_DECISION, intent: "rest" },
    ]);
  });

  it("appends to an existing log instead of overwriting it", async () => {
    const first = createFileCallLog("again", dir);
    const second = createFileCallLog("again", dir);
    const brain = (log: typeof first) =>
      withCallLog(createMockBrain({ decision: [GOOD_DECISION] }), log, { runId: "again" });
    await brain(first).think(ask);
    await brain(second).think(ask);
    expect(expectOk(readCallLogFile(first.path))).toHaveLength(2);
  });

  it("refuses a run id that could escape the runs folder", () => {
    expect(() => createFileCallLog("../evil", dir)).toThrow();
    expect(() => createFileCallLog("a/b", dir)).toThrow();
    expect(() => createFileCallLog("", dir)).toThrow();
  });
});

describe("readCallLogFile", () => {
  it("returns an error, not an exception, for a missing file", () => {
    expect(expectErr(readCallLogFile(join(dir, "nope.jsonl")))).toMatch(/could not read/);
  });
});
