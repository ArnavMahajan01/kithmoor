import { describe, expect, it } from "vitest";
import { ok } from "@shared/result";
import { createMockBrain } from "./adapters/mock";
import { createOllamaBrain } from "./adapters/ollama";
import { brainError } from "./errors";
import { HEALTH_PURPOSE } from "./health";
import { chatReply, stubFetch } from "./test-support";
import { isWarmable, warmUpBrain } from "./warmup";

const options = { url: "http://localhost:11434", model: "llama3.2" };

describe("isWarmable", () => {
  it("is true for the Ollama brain and false for the mock", () => {
    expect(isWarmable(createOllamaBrain(options))).toBe(true);
    expect(isWarmable(createMockBrain({}))).toBe(false);
  });
});

describe("warmUpBrain", () => {
  it("for Ollama: warms up with a long keep_alive first, then runs the health check", async () => {
    const { fetch, requests } = stubFetch((request) =>
      request.url.endsWith("/api/generate")
        ? Response.json({ done: true })
        : chatReply('{"ok": true}'),
    );
    const health = await warmUpBrain(createOllamaBrain({ ...options, fetch }));

    expect(health).toMatchObject({ ok: true, model: "stub-model" });
    expect(requests.map((r) => new URL(r.url).pathname)).toEqual([
      "/api/generate",
      "/v1/chat/completions",
    ]);
    expect(requests[0]?.body).toMatchObject({ model: "llama3.2", keep_alive: "30m" });
  });

  it("for a brain that can't warm up: the health check is the warm-up", async () => {
    const brain = createMockBrain({ [HEALTH_PURPOSE]: [{ ok: true }] });
    expect(await warmUpBrain(brain)).toMatchObject({ ok: true, model: "mock" });
    expect(brain.calls).toHaveLength(1);
  });

  it("reports a failed warm-up without running the health check", async () => {
    const { fetch, requests } = stubFetch(() => new Response("no such model", { status: 404 }));
    const health = await warmUpBrain(createOllamaBrain({ ...options, fetch }));
    expect(health).toMatchObject({ ok: false, model: null, error: { kind: "http", status: 404 } });
    expect(requests).toHaveLength(1);
  });

  it("passes the caller's signal to the warm-up", async () => {
    const controller = new AbortController();
    controller.abort();
    const { fetch } = stubFetch(() => Response.json({}));
    const health = await warmUpBrain(createOllamaBrain({ ...options, fetch }), {
      signal: controller.signal,
    });
    expect(health).toMatchObject({ ok: false, error: { kind: "aborted" } });
  });

  it("works on any object with a warmUp, such as a decorated brain", async () => {
    const calls: string[] = [];
    const brain = {
      ...createMockBrain({ [HEALTH_PURPOSE]: [{ ok: true }] }),
      warmUp: () => {
        calls.push("warm");
        return Promise.resolve(ok({ model: "x", latencyMs: 1 }));
      },
    };
    expect((await warmUpBrain(brain)).ok).toBe(true);
    expect(calls).toEqual(["warm"]);
    void brainError;
  });
});
