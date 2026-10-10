import { describe, expect, it } from "vitest";
import { createMemoryCallLog, withCallLog, type CallLogEntry } from "../call-log";
import { brainError } from "../errors";
import { GOOD_DECISION, TestDecisionSchema, expectErr, expectOk } from "../test-support";
import type { Brain, ThinkRequest } from "../types";
import { createMockBrain, mockFailure, mockRaw } from "./mock";
import { createReplayBrain } from "./replay";

const ask = (purpose: string, schema = TestDecisionSchema): ThinkRequest<typeof GOOD_DECISION> => ({
  purpose,
  system: "s",
  messages: [{ role: "user", content: "u" }],
  schema,
  priority: "near",
});

async function record(
  script: Parameters<typeof createMockBrain>[0],
  purposes: string[],
): Promise<CallLogEntry[]> {
  const log = createMemoryCallLog();
  const brain: Brain = withCallLog(createMockBrain(script), log, { runId: "orig" });
  for (const purpose of purposes) await brain.think(ask(purpose));
  return [...log.entries()];
}

const second = { ...GOOD_DECISION, intent: "sleep" };

describe("createReplayBrain", () => {
  it("returns the logged outputs in order, matched by purpose", async () => {
    const entries = await record({ a: [GOOD_DECISION], b: [second] }, ["a", "b"]);
    const replay = createReplayBrain(entries);
    expect(expectOk(await replay.think(ask("a"))).value).toEqual(GOOD_DECISION);
    expect(expectOk(await replay.think(ask("b"))).value).toEqual(second);
    expect(replay.remaining()).toBe(0);
  });

  it("gives back the raw text, tokens, attempts and latency that were logged", async () => {
    const entries = await record({ a: [mockRaw("oops"), GOOD_DECISION] }, ["a"]);
    const result = expectOk(await createReplayBrain(entries).think(ask("a")));
    expect(result).toMatchObject({
      raw: JSON.stringify(GOOD_DECISION),
      attempts: 2,
      model: "mock",
      latencyMs: entries[0]?.latencyMs,
      tokens: entries[0]?.tokens,
    });
  });

  it("reports a mismatch when the next logged purpose is different", async () => {
    const entries = await record({ a: [GOOD_DECISION], b: [second] }, ["a", "b"]);
    const replay = createReplayBrain(entries);
    const error = expectErr(await replay.think(ask("b")));
    expect(error.kind).toBe("replay_mismatch");
    expect(error.message).toContain('"a"');
    expect(error.message).toContain('"b"');
    // The log was not used up by the mismatch.
    expect(replay.remaining()).toBe(2);
    expect(expectOk(await replay.think(ask("a"))).value).toEqual(GOOD_DECISION);
  });

  it("reports a mismatch when the log has run out", async () => {
    const replay = createReplayBrain(await record({ a: [GOOD_DECISION] }, ["a"]));
    await replay.think(ask("a"));
    const error = expectErr(await replay.think(ask("a")));
    expect(error.kind).toBe("replay_mismatch");
    expect(error.message).toContain("no more calls");
  });

  it("replays a call that failed in the original run as the same failure", async () => {
    const entries = await record({ a: [mockFailure(brainError("timeout", "slow"))] }, ["a"]);
    expect(expectErr(await createReplayBrain(entries).think(ask("a")))).toEqual({
      kind: "timeout",
      message: "slow",
    });
  });

  it("replays invalid output as the same invalid_output error", async () => {
    const entries = await record({ a: [mockRaw("x"), mockRaw("y")] }, ["a"]);
    const error = expectErr(await createReplayBrain(entries).think(ask("a")));
    expect(error.kind).toBe("invalid_output");
    expect(error.raw).toBe("y");
  });

  it("reports a mismatch if the logged reply no longer fits the schema", async () => {
    const entries = await record({ a: [GOOD_DECISION] }, ["a"]);
    const stricter = TestDecisionSchema.extend({ mood: TestDecisionSchema.shape.intent });
    const error = expectErr(await createReplayBrain(entries).think(ask("a", stricter as never)));
    expect(error.kind).toBe("replay_mismatch");
    expect(error.message).toContain("call:1");
  });

  it("replays in the order calls started even if the log lists them by when they finished", async () => {
    const entries = await record({ a: [GOOD_DECISION], b: [second] }, ["a", "b"]);
    const replay = createReplayBrain([...entries].reverse());
    expect(expectOk(await replay.think(ask("a"))).value).toEqual(GOOD_DECISION);
    expect(expectOk(await replay.think(ask("b"))).value).toEqual(second);
  });

  it("does not change the entries it was given", async () => {
    const entries = await record({ a: [GOOD_DECISION], b: [second] }, ["a", "b"]);
    const copy = structuredClone(entries);
    const reversed = [...entries].reverse();
    createReplayBrain(reversed);
    expect(reversed).toEqual([...copy].reverse());
  });
});
