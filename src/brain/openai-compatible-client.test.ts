import { describe, expect, it } from "vitest";
import { chatCompletion } from "./openai-compatible-client";
import { chatReply, expectErr, expectOk, hangingResponder, stubFetch } from "./test-support";

const base = {
  baseUrl: "http://localhost:11434/v1",
  model: "llama3.2",
  messages: [
    { role: "system", content: "You are Mara." },
    { role: "user", content: "Hello" },
  ],
} as const;

describe("chatCompletion", () => {
  it("returns the text, tokens, model, and finish reason on success", async () => {
    const { fetch } = stubFetch(() =>
      chatReply('{"ok":true}', { usage: { prompt_tokens: 12, completion_tokens: 4 } }),
    );
    const reply = expectOk(await chatCompletion({ ...base, fetch }));
    expect(reply).toEqual({
      text: '{"ok":true}',
      tokens: { prompt: 12, completion: 4 },
      model: "stub-model",
      finishReason: "stop",
    });
  });

  it("posts to <baseUrl>/chat/completions with the model and messages", async () => {
    const { fetch, requests } = stubFetch(() => chatReply("hi"));
    await chatCompletion({ ...base, fetch });
    expect(requests[0]?.url).toBe("http://localhost:11434/v1/chat/completions");
    expect(requests[0]?.body).toEqual({ model: "llama3.2", messages: base.messages });
  });

  it("sends temperature, max_tokens and response_format only when given", async () => {
    const { fetch, requests } = stubFetch(() => chatReply("hi"));
    await chatCompletion({
      ...base,
      fetch,
      temperature: 0,
      maxTokens: 100,
      responseFormat: {
        type: "json_schema",
        json_schema: { name: "decision", strict: true, schema: { type: "object" } },
      },
    });
    expect(requests[0]?.body).toMatchObject({
      temperature: 0,
      max_tokens: 100,
      response_format: {
        type: "json_schema",
        json_schema: { name: "decision", schema: { type: "object" } },
      },
    });
  });

  it("uses zeros when the server reports no usage, and our model name when it names none", async () => {
    const { fetch } = stubFetch(() => Response.json({ choices: [{ message: { content: "hi" } }] }));
    const reply = expectOk(await chatCompletion({ ...base, fetch }));
    expect(reply.tokens).toEqual({ prompt: 0, completion: 0 });
    expect(reply.model).toBe("llama3.2");
    expect(reply.finishReason).toBeNull();
  });

  it("treats null content as an empty reply and passes on a cut-off finish reason", async () => {
    const { fetch } = stubFetch(() => chatReply(null, { finishReason: "length", usage: null }));
    const reply = expectOk(await chatCompletion({ ...base, fetch }));
    expect(reply.text).toBe("");
    expect(reply.finishReason).toBe("length");
  });

  it("returns an http error for a 500", async () => {
    const { fetch } = stubFetch(() => new Response("boom", { status: 500 }));
    const error = expectErr(await chatCompletion({ ...base, fetch }));
    expect(error).toMatchObject({ kind: "http", status: 500 });
  });

  it("returns a network error when the server cannot be reached", async () => {
    const { fetch } = stubFetch(() => {
      throw new TypeError("fetch failed");
    });
    expect(expectErr(await chatCompletion({ ...base, fetch })).kind).toBe("network");
  });

  it("returns bad_response for a body that is not a chat completion", async () => {
    const { fetch } = stubFetch(() => Response.json({ choices: [] }));
    const error = expectErr(await chatCompletion({ ...base, fetch }));
    expect(error.kind).toBe("bad_response");
    const other = stubFetch(() => Response.json({ error: "nope" }));
    expect(expectErr(await chatCompletion({ ...base, fetch: other.fetch })).kind).toBe(
      "bad_response",
    );
  });

  it("returns a timeout error when the signal times out", async () => {
    const { fetch } = stubFetch(hangingResponder);
    const result = await chatCompletion({ ...base, fetch, signal: AbortSignal.timeout(10) });
    expect(expectErr(result).kind).toBe("timeout");
  });

  it("sends the api key when given", async () => {
    const { fetch, requests } = stubFetch(() => chatReply("hi"));
    await chatCompletion({ ...base, fetch, apiKey: "k" });
    expect(requests[0]?.headers["authorization"]).toBe("Bearer k");
  });
});
