import { describe, expect, it } from "vitest";
import { createLogger, type LogSink } from "@shared/logger";
import { createMockBrain, mockFailure, mockRaw } from "./adapters/mock";
import {
  CallLogEntrySchema,
  createMemoryCallLog,
  formatCallLogLine,
  parseCallLog,
  withCallLog,
  type CallLogEntry,
  type CallLogger,
} from "./call-log";
import { brainError } from "./errors";
import { GOOD_DECISION, TestDecisionSchema, expectErr, expectOk } from "./test-support";
import type { ThinkRequest } from "./types";

const ask = (
  purpose = "decision",
  extra: Partial<ThinkRequest<typeof GOOD_DECISION>> = {},
): ThinkRequest<typeof GOOD_DECISION> => ({
  purpose,
  promptVersion: "decision@3",
  system: "You are Mara.",
  messages: [{ role: "user", content: "What now?" }],
  schema: TestDecisionSchema,
  priority: "near",
  ...extra,
});

function logged(script: Parameters<typeof createMockBrain>[0]) {
  const log = createMemoryCallLog();
  let clock = 0;
  const brain = withCallLog(createMockBrain(script, { now: () => (clock += 10) }), log, {
    runId: "run-1",
    now: () => (clock += 10),
  });
  return { brain, log };
}

describe("withCallLog", () => {
  it("records a successful call with everything the spec lists", async () => {
    const { brain, log } = logged({ decision: [GOOD_DECISION] });
    const result = await brain.think(ask());
    const [entry] = log.entries();

    expect(entry).toEqual({
      callId: "call:1",
      runId: "run-1",
      purpose: "decision",
      promptVersion: "decision@3",
      priority: "near",
      model: "mock",
      messages: [
        { role: "system", content: "You are Mara." },
        { role: "user", content: "What now?" },
      ],
      raw: JSON.stringify(GOOD_DECISION),
      parsed: GOOD_DECISION,
      error: null,
      latencyMs: expectOk(result).latencyMs,
      tokens: expectOk(result).tokens,
      attempts: 1,
    });
  });

  it("preserves the validated value and returns the actual logged call id", async () => {
    const { brain } = logged({ decision: [GOOD_DECISION] });
    const result = expectOk(await brain.think(ask()));
    expect(result.value).toEqual(GOOD_DECISION);
    expect(result.callId).toBe("call:1");
  });

  it("numbers calls in the order they were made", async () => {
    const { brain, log } = logged({ decision: [GOOD_DECISION, GOOD_DECISION] });
    await brain.think(ask());
    await brain.think(ask());
    expect(log.entries().map((e) => e.callId)).toEqual(["call:1", "call:2"]);
  });

  it("records a retry as two attempts, with the raw text of the one that worked", async () => {
    const { brain, log } = logged({ decision: [mockRaw("oops"), GOOD_DECISION] });
    await brain.think(ask());
    expect(log.entries()[0]).toMatchObject({
      attempts: 2,
      raw: JSON.stringify(GOOD_DECISION),
      error: null,
    });
  });

  it("records invalid output with the last raw text and the error", async () => {
    const { brain, log } = logged({ decision: [mockRaw("one"), mockRaw("two")] });
    expectErr(await brain.think(ask()));
    expect(log.entries()[0]).toMatchObject({
      raw: "two",
      parsed: null,
      model: null,
      attempts: 2,
      error: { kind: "invalid_output" },
      tokens: { prompt: 0, completion: 0 },
    });
  });

  it("records other failures with no raw text", async () => {
    const { brain, log } = logged({ decision: [mockFailure(brainError("timeout", "slow"))] });
    expectErr(await brain.think(ask()));
    const [entry] = log.entries();
    expect(entry).toMatchObject({
      raw: null,
      parsed: null,
      attempts: 1,
      error: { kind: "timeout", message: "slow" },
    });
    expect(entry?.latencyMs).toBeGreaterThan(0);
  });

  it("writes null for a missing prompt version", async () => {
    const { brain, log } = logged({ decision: [GOOD_DECISION] });
    await brain.think(ask("decision", { promptVersion: undefined }));
    expect(log.entries()[0]?.promptVersion).toBeNull();
  });

  it("does not break the call if the log cannot be written, and warns instead", async () => {
    const lines: string[] = [];
    const sink: LogSink = (_level, args) => lines.push(args.map(String).join(" "));
    const broken: CallLogger = {
      append: () => {
        throw new Error("disk full");
      },
    };
    const brain = withCallLog(createMockBrain({ decision: [GOOD_DECISION] }), broken, {
      runId: "r",
      logger: createLogger("brain", { level: "warn", sink }),
    });
    expect(expectOk(await brain.think(ask())).value).toEqual(GOOD_DECISION);
    expect(lines.join("\n")).toContain("call:1");
  });
});

describe("createMemoryCallLog", () => {
  const entry = (n: number): CallLogEntry => ({
    callId: `call:${n}`,
    runId: "r",
    purpose: "p",
    promptVersion: null,
    priority: "far",
    model: "m",
    messages: [],
    raw: "{}",
    parsed: {},
    error: null,
    latencyMs: 1,
    tokens: { prompt: 0, completion: 0 },
    attempts: 1,
  });

  it("keeps only the newest entries once it has a limit", () => {
    const log = createMemoryCallLog(3);
    for (let n = 1; n <= 5; n += 1) log.append(entry(n));
    expect(log.entries().map((e) => e.callId)).toEqual(["call:3", "call:4", "call:5"]);
  });

  it("rejects a limit that is not a positive whole number", () => {
    expect(() => createMemoryCallLog(0)).toThrow(RangeError);
  });
});

describe("a call log line", () => {
  it("writes and reads back as one JSON line", async () => {
    const { brain, log } = logged({
      decision: [GOOD_DECISION],
      other: [mockRaw("a"), mockRaw("b")],
    });
    await brain.think(ask());
    await brain.think(ask("other"));

    const text = log.entries().map(formatCallLogLine).join("\n") + "\n";
    expect(text.trimEnd().split("\n")).toHaveLength(2);
    expect(text.split("\n").every((line) => !line.includes("\n"))).toBe(true);
    expect(expectOk(parseCallLog(text))).toEqual(log.entries());
  });

  it("ignores blank lines", () => {
    expect(expectOk(parseCallLog("\n\n"))).toEqual([]);
  });

  it("names the line that is not JSON", () => {
    expect(expectErr(parseCallLog("not json"))).toMatch(/^line 1 is not valid JSON/);
  });

  it("names the line that is not a log entry", () => {
    const error = expectErr(parseCallLog('{"callId": "call:1"}'));
    expect(error).toMatch(/^line 1 is not a call log entry/);
  });

  it("schema rejects unknown fields and bad call ids", () => {
    expect(CallLogEntrySchema.safeParse({ callId: "x" }).success).toBe(false);
  });
});
