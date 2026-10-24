import { describe, expect, it } from "vitest";
import { z } from "zod";
import { partialSay } from "./partial-say";
import { chatCompletionStream } from "./openai-compatible-client";
import { createBrain } from "./factory";
import { createMemoryCallLog } from "./call-log";

function streamFetch(chunks: string[], done = true): typeof fetch {
  const data =
    chunks
      .map((content) => `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\r\n\r\n`)
      .join("") + (done ? "data: [DONE]\n\n" : "");
  const bytes = new TextEncoder().encode(data);
  return () =>
    Promise.resolve(
      new Response(
        new ReadableStream({
          start(controller) {
            for (let offset = 0; offset < bytes.length; offset += 3)
              controller.enqueue(bytes.slice(offset, offset + 3));
            controller.close();
          },
        }),
      ),
    );
}

describe("reply streaming", () => {
  it("withholds incomplete escapes and never exposes other fields", () => {
    expect(partialSay('{"say":"Hi \\u00')).toBe("Hi ");
    expect(partialSay('{"say":"Hi \\u00e9\\n\\"friend\\"", "thought":"private"}')).toBe(
      'Hi é\n"friend"',
    );
    expect(partialSay('{"thought":"private", "say":"Hello"}')).toBe("");
    expect(partialSay('{"say":"\\uD83D')).toBe("");
    expect(partialSay('{"say":"\\uD83D\\uDE00')).toBe("😀");
  });
  it("reads split SSE/UTF-8, reports progressive text, rejects a truncated stream", async () => {
    const seen: string[] = [];
    const result = await chatCompletionStream({
      baseUrl: "http://test/v1",
      model: "test",
      messages: [],
      fetch: streamFetch(['{"say":"', "Café", '"}']),
      onText: (text) => seen.push(text),
    });
    expect(result.ok && result.value.text).toBe('{"say":"Café"}');
    expect(seen).toContain('{"say":"Café');
    const truncated = await chatCompletionStream({
      baseUrl: "http://test/v1",
      model: "test",
      messages: [],
      fetch: streamFetch(['{"say":"Hi"}'], false),
    });
    expect(truncated.ok).toBe(false);
  });
  it("streams through the real adapter, queue and call log, then validates the full JSON", async () => {
    const log = createMemoryCallLog();
    const brain = createBrain(
      { BRAIN_PROVIDER: "ollama", OLLAMA_URL: "http://test", OLLAMA_MODEL: "test" },
      {
        runId: "stream",
        callLog: log,
        fetch: streamFetch(['{"say":"Hello', ' there", "thought":"private"}']),
      },
    );
    const seen: string[] = [];
    const result = await brain.thinkStream?.(
      {
        purpose: "reply",
        system: "Say hello",
        messages: [],
        schema: z.object({ say: z.string(), thought: z.string() }),
        priority: "player",
      },
      (text) => seen.push(text),
    );
    expect(result?.ok).toBe(true);
    expect(seen).toContain("Hello");
    expect(seen).toContain("Hello there");
    expect(seen.join(" ")).not.toContain("private");
    expect(brain.stats().inFlight).toBe(0);
    expect(log.entries()).toHaveLength(1);
  });
});
