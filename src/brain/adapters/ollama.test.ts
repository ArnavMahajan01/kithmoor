import { describe, expect, it } from "vitest";
import {
  GOOD_DECISION,
  TestDecisionSchema,
  chatReply,
  expectErr,
  expectOk,
  hangingResponder,
  stubFetch,
} from "../test-support";
import type { ThinkRequest } from "../types";
import { createOllamaBrain, WARM_UP_KEEP_ALIVE } from "./ollama";

const ask: ThinkRequest<typeof GOOD_DECISION> = {
  purpose: "decision",
  promptVersion: "decision@1",
  system: "You are Mara.",
  messages: [{ role: "user", content: "What now?" }],
  schema: TestDecisionSchema,
  priority: "near",
};

const options = { url: "http://localhost:11434", model: "llama3.2" };

describe("createOllamaBrain", () => {
  it("asks <url>/v1/chat/completions with the model, messages, and the JSON schema as response_format", async () => {
    const { fetch, requests } = stubFetch(() => chatReply(JSON.stringify(GOOD_DECISION)));
    const brain = createOllamaBrain({ ...options, fetch });
    const result = expectOk(await brain.think({ ...ask, temperature: 0, maxTokens: 120 }));

    expect(result.value).toEqual(GOOD_DECISION);
    expect(requests).toHaveLength(1);
    expect(requests[0]?.url).toBe("http://localhost:11434/v1/chat/completions");
    expect(requests[0]?.body).toMatchObject({
      model: "llama3.2",
      temperature: 0,
      max_tokens: 120,
      messages: [
        { role: "system", content: "You are Mara." },
        { role: "user", content: "What now?" },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "decision",
          strict: true,
          schema: { type: "object", required: ["thought", "intent", "plan"] },
        },
      },
    });
  });

  it("copes with a trailing slash on the url", async () => {
    const { fetch, requests } = stubFetch(() => chatReply(JSON.stringify(GOOD_DECISION)));
    await createOllamaBrain({ ...options, url: "http://localhost:11434/", fetch }).think(ask);
    expect(requests[0]?.url).toBe("http://localhost:11434/v1/chat/completions");
  });

  it("makes the purpose safe to use as a schema name", async () => {
    const { fetch, requests } = stubFetch(() => chatReply(JSON.stringify(GOOD_DECISION)));
    await createOllamaBrain({ ...options, fetch }).think({ ...ask, purpose: "npc decision/v2" });
    expect(requests[0]?.body).toMatchObject({
      response_format: { json_schema: { name: "npc_decision_v2" } },
    });
  });

  it("reports the model the server says answered, and its token counts", async () => {
    const { fetch } = stubFetch(() =>
      chatReply(JSON.stringify(GOOD_DECISION), {
        usage: { prompt_tokens: 50, completion_tokens: 20 },
      }),
    );
    const result = expectOk(await createOllamaBrain({ ...options, fetch }).think(ask));
    expect(result.model).toBe("stub-model");
    expect(result.tokens).toEqual({ prompt: 50, completion: 20 });
  });

  it("retries once on invalid JSON, with the correction in the second request", async () => {
    let call = 0;
    const { fetch, requests } = stubFetch(() =>
      chatReply(call++ === 0 ? "bake some bread" : JSON.stringify(GOOD_DECISION)),
    );
    const result = expectOk(await createOllamaBrain({ ...options, fetch }).think(ask));
    expect(result.attempts).toBe(2);
    expect(requests).toHaveLength(2);
    expect(JSON.stringify(requests[1]?.body)).toContain("Reply with valid JSON only.");
  });

  it("returns http, network and timeout failures without retrying", async () => {
    const http = stubFetch(() => new Response("model not found", { status: 404 }));
    const httpError = expectErr(
      await createOllamaBrain({ ...options, fetch: http.fetch }).think(ask),
    );
    expect(httpError).toMatchObject({ kind: "http", status: 404 });
    expect(http.requests).toHaveLength(1);

    const down = stubFetch(() => {
      throw new TypeError("fetch failed");
    });
    expect(
      expectErr(await createOllamaBrain({ ...options, fetch: down.fetch }).think(ask)).kind,
    ).toBe("network");
  });

  it("a stubbed slow fetch returns a timeout error", async () => {
    const { fetch, requests } = stubFetch(hangingResponder);
    const brain = createOllamaBrain({ ...options, fetch, timeoutsMs: { near: 20 } });
    const error = expectErr(await brain.think(ask));
    expect(error.kind).toBe("timeout");
    expect(requests).toHaveLength(1);
  });

  it("stops a slow call when the caller cancels", async () => {
    const { fetch } = stubFetch(hangingResponder);
    const controller = new AbortController();
    const pending = createOllamaBrain({ ...options, fetch }).think({
      ...ask,
      signal: controller.signal,
    });
    controller.abort();
    expect(expectErr(await pending).kind).toBe("aborted");
  });

  it("exposes the configured model name", () => {
    expect(createOllamaBrain(options).model).toBe("llama3.2");
  });
});

describe("OllamaBrain.warmUp", () => {
  it("posts the model with a long keep_alive to /api/generate, with no prompt", async () => {
    const { fetch, requests } = stubFetch(() =>
      Response.json({ model: "llama3.2", done: true, done_reason: "load" }),
    );
    let clock = 1000;
    const brain = createOllamaBrain({ ...options, fetch, now: () => (clock += 250) });
    const info = expectOk(await brain.warmUp());

    expect(info).toEqual({ model: "llama3.2", latencyMs: 250 });
    expect(requests[0]?.url).toBe("http://localhost:11434/api/generate");
    expect(requests[0]?.body).toEqual({
      model: "llama3.2",
      keep_alive: WARM_UP_KEEP_ALIVE,
      stream: false,
    });
  });

  it("uses the keep_alive the caller configured", async () => {
    const { fetch, requests } = stubFetch(() => Response.json({}));
    await createOllamaBrain({ ...options, fetch, keepAlive: "-1" }).warmUp();
    expect(requests[0]?.body).toMatchObject({ keep_alive: "-1" });
  });

  it("returns the error when the server is down, and times out if loading takes too long", async () => {
    const down = stubFetch(() => {
      throw new TypeError("fetch failed");
    });
    expect(
      expectErr(await createOllamaBrain({ ...options, fetch: down.fetch }).warmUp()).kind,
    ).toBe("network");

    const slow = stubFetch(hangingResponder);
    const result = await createOllamaBrain({ ...options, fetch: slow.fetch }).warmUp({
      timeoutMs: 15,
    });
    expect(expectErr(result).kind).toBe("timeout");
  });
});
