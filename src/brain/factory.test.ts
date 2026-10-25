import { describe, expect, it } from "vitest";
import { createLogger, type LogSink } from "@shared/logger";
import { createMemoryCallLog } from "./call-log";
import { createBrain, providerMaxConcurrent, type BrainEnv } from "./factory";
import { checkBrainHealth } from "./health";
import {
  GOOD_DECISION,
  TestDecisionSchema,
  chatReply,
  expectErr,
  expectOk,
  stubFetch,
} from "./test-support";
import { warmUpBrain } from "./warmup";
import type { CallLogEntry } from "./call-log";

const env = (overrides: Partial<BrainEnv> = {}): BrainEnv => ({
  BRAIN_PROVIDER: "mock",
  OLLAMA_URL: "http://localhost:11434",
  OLLAMA_MODEL: undefined,
  ...overrides,
});

const ask = {
  purpose: "decision",
  system: "s",
  messages: [],
  schema: TestDecisionSchema,
  priority: "near",
} as const;

describe("createBrain with the mock provider", () => {
  it("works with no network: the health check passes", async () => {
    const { fetch, requests } = stubFetch(() => {
      throw new Error("network used");
    });
    const brain = createBrain(env(), { runId: "t", fetch });
    expect(await checkBrainHealth(brain)).toMatchObject({ ok: true, model: "mock" });
    expect(requests).toHaveLength(0);
  });

  it("describes itself", () => {
    const brain = createBrain(env(), { runId: "t" });
    expect(brain.provider).toBe("mock");
    expect(brain.model).toBe("mock");
  });

  it("answers anything else with a clear error, not a crash", async () => {
    const brain = createBrain(env(), { runId: "t" });
    const error = expectErr(await brain.think(ask));
    expect(error.kind).toBe("config");
    expect(error.message).toContain("decision");
  });

  it("logs every call to the call log it is given, tagged with the run id", async () => {
    const callLog = createMemoryCallLog();
    const brain = createBrain(env(), { runId: "run-42", callLog });
    await checkBrainHealth(brain);
    expect(callLog.entries()).toHaveLength(1);
    expect(callLog.entries()[0]).toMatchObject({
      runId: "run-42",
      purpose: "health",
      callId: "call:1",
    });
  });

  it("has a queue: stats are available and update", async () => {
    const brain = createBrain(env(), { runId: "t" });
    expect(brain.stats()).toMatchObject({ inFlight: 0, failures: 0, queued: { player: 0 } });
    await brain.think(ask);
    expect(brain.stats().failures).toBe(1);
  });

  it("cannot warm up, so the health check alone is the warm-up", async () => {
    const brain = createBrain(env(), { runId: "t" });
    expect(brain.warmUp).toBeUndefined();
    expect((await warmUpBrain(brain)).ok).toBe(true);
  });
});

describe("createBrain with the ollama provider", () => {
  it("requires OLLAMA_MODEL", () => {
    expect(() => createBrain(env({ BRAIN_PROVIDER: "ollama" }), { runId: "t" })).toThrow(
      /OLLAMA_MODEL/,
    );
  });

  it("talks to OLLAMA_URL with OLLAMA_MODEL, logs, queues, and can warm up", async () => {
    let chats = 0;
    const { fetch, requests } = stubFetch((request) => {
      if (request.url.endsWith("/api/generate")) return Response.json({ done: true });
      chats += 1;
      return chatReply(chats === 1 ? JSON.stringify(GOOD_DECISION) : '{"ok": true}');
    });
    const callLog = createMemoryCallLog();
    const brain = createBrain(
      env({
        BRAIN_PROVIDER: "ollama",
        OLLAMA_MODEL: "qwen2.5:7b",
        OLLAMA_URL: "http://gpu-box:11434",
      }),
      { runId: "t", callLog, fetch },
    );

    expect(brain.model).toBe("qwen2.5:7b");
    expect(expectOk(await brain.think(ask)).value).toEqual(GOOD_DECISION);
    expect(requests[0]?.url).toBe("http://gpu-box:11434/v1/chat/completions");
    expect(requests[0]?.body).toMatchObject({ model: "qwen2.5:7b" });
    expect(callLog.entries()).toHaveLength(1);

    expect(brain.warmUp).toBeTypeOf("function");
    expect((await warmUpBrain(brain)).ok).toBe(true);
    expect(requests.some((r) => r.url === "http://gpu-box:11434/api/generate")).toBe(true);
  });

  it("passes timeouts through", async () => {
    const { fetch } = stubFetch(
      (_request, signal) =>
        new Promise((_resolve, reject) =>
          signal?.addEventListener("abort", () => reject(signal.reason as Error)),
        ),
    );
    const brain = createBrain(env({ BRAIN_PROVIDER: "ollama", OLLAMA_MODEL: "m" }), {
      runId: "t",
      fetch,
      timeoutsMs: { near: 15 },
    });
    expect(expectErr(await brain.think(ask)).kind).toBe("timeout");
    expect(brain.stats().failures).toBe(1);
  });
});

describe("createBrain with the replay provider", () => {
  it("needs a log to replay", () => {
    expect(() => createBrain(env({ BRAIN_PROVIDER: "replay" }), { runId: "t" })).toThrow(/replay/);
  });

  it("serves the logged replies", async () => {
    const recorded = createMemoryCallLog();
    const original = createBrain(env(), { runId: "orig", callLog: recorded });
    await checkBrainHealth(original);

    const entries: CallLogEntry[] = [...recorded.entries()];
    const replay = createBrain(env({ BRAIN_PROVIDER: "replay" }), {
      runId: "again",
      replayEntries: entries,
    });
    expect(replay.model).toBe("replay");
    expect(await checkBrainHealth(replay)).toMatchObject({ ok: true });
  });
});

describe("createBrain with other providers", () => {
  it("says clearly that cloud is not built yet", () => {
    expect(() => createBrain(env({ BRAIN_PROVIDER: "cloud" }), { runId: "t" })).toThrow(
      /cloud.*not available/,
    );
  });

  it("names an unknown provider and what is allowed", () => {
    const bad = { ...env(), BRAIN_PROVIDER: "gpt-9" } as unknown as BrainEnv;
    expect(() => createBrain(bad, { runId: "t" })).toThrow(
      /Unknown BRAIN_PROVIDER "gpt-9".*mock, replay, ollama/,
    );
  });

  it("logs which brain is ready", () => {
    const lines: string[] = [];
    const sink: LogSink = (_level, args) => lines.push(args.map(String).join(" "));
    createBrain(env(), { runId: "t", logger: createLogger("brain", { level: "info", sink }) });
    expect(lines.join("\n")).toContain("provider mock");
  });
});

describe("provider queue capacity", () => {
  it("selects only the active provider configuration", () => {
    expect(providerMaxConcurrent(env({ OLLAMA_MAX_CONCURRENT: 2 }))).toBe(1);
    expect(providerMaxConcurrent(env({ BRAIN_PROVIDER: "ollama", OLLAMA_MAX_CONCURRENT: 2 }))).toBe(
      2,
    );
    expect(providerMaxConcurrent(env({ BRAIN_PROVIDER: "replay", REPLAY_MAX_CONCURRENT: 3 }))).toBe(
      3,
    );
  });

  it("admits two actual adapter requests together and honors an explicit override", async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const { fetch, requests } = stubFetch(async () => {
      await gate;
      return chatReply(JSON.stringify(GOOD_DECISION));
    });
    const config = env({
      BRAIN_PROVIDER: "ollama",
      OLLAMA_MODEL: "local",
      OLLAMA_MAX_CONCURRENT: 2,
    });
    const brain = createBrain(config, { runId: "parallel", fetch });
    const calls = [brain.think(ask), brain.think(ask), brain.think(ask)];
    expect(brain.stats()).toMatchObject({ inFlight: 2, queued: { near: 1 } });
    expect(requests).toHaveLength(2);
    release();
    expect((await Promise.all(calls)).every((r) => r.ok)).toBe(true);
    const single = createBrain(config, { runId: "override", maxConcurrent: 1, fetch });
    const pending = [single.think(ask), single.think(ask)];
    expect(single.stats()).toMatchObject({ inFlight: 1, queued: { near: 1 } });
    await Promise.all(pending);
  });
});
