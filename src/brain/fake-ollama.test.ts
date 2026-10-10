import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { createBrain } from "./factory";
import { createCachedEmbedder } from "./embeddings/cache";
import { createOllamaEmbedder } from "./embeddings/ollama";
import { cosineSimilarity } from "./embeddings/similarity";
import { sampleFromSchema, startFakeOllama, type FakeOllama } from "./fake-ollama";
import { checkBrainHealth } from "./health";
import { TestDecisionSchema, expectErr, expectOk } from "./test-support";
import { warmUpBrain } from "./warmup";

// These tests use the real `fetch` against a server on this machine that pretends to be Ollama. Nothing leaves the
// computer, and no model runs.

let server: FakeOllama | undefined;
afterEach(async () => {
  await server?.close();
  server = undefined;
});

const env = (url: string) => ({
  BRAIN_PROVIDER: "ollama" as const,
  OLLAMA_URL: url,
  OLLAMA_MODEL: "fake-model",
});
const ask = {
  purpose: "decision",
  system: "You are Mara.",
  messages: [{ role: "user", content: "What now?" }],
  schema: TestDecisionSchema,
  priority: "near",
} as const;

describe("sampleFromSchema", () => {
  it("builds a value that satisfies the schema", () => {
    const schema = z.strictObject({
      a: z.string(),
      b: z.number().int(),
      c: z.boolean(),
      d: z.enum(["x", "y"]),
      e: z.array(z.string()),
    });
    const json = z.toJSONSchema(schema);
    expect(schema.safeParse(sampleFromSchema(json)).success).toBe(true);
  });
});

describe("the brain against a fake Ollama over real HTTP", () => {
  it("warms up, passes the health check, and answers a decision with a valid, validated reply", async () => {
    server = await startFakeOllama();
    const brain = createBrain(env(server.url), { runId: "e2e" });

    const health = await warmUpBrain(brain);
    expect(health).toMatchObject({ ok: true, model: "fake-model" });

    const decision = expectOk(await brain.think(ask));
    expect(TestDecisionSchema.safeParse(decision.value).success).toBe(true);
    expect(decision.tokens.prompt).toBe(20);
    expect(server.requests).toEqual([
      "POST /api/generate",
      "POST /v1/chat/completions",
      "POST /v1/chat/completions",
    ]);
  });

  it("retries once when the fake model first answers with junk", async () => {
    let calls = 0;
    server = await startFakeOllama({
      chatContent: (body) =>
        ++calls === 1
          ? "Sure thing!"
          : JSON.stringify(
              sampleFromSchema(
                (body as { response_format: { json_schema: { schema: unknown } } }).response_format
                  .json_schema.schema,
              ),
            ),
    });
    const brain = createBrain(env(server.url), { runId: "e2e" });
    expect(expectOk(await brain.think(ask)).attempts).toBe(2);
  });

  it("returns an http error when the server answers 500", async () => {
    server = await startFakeOllama({ failStatus: 500 });
    const brain = createBrain(env(server.url), { runId: "e2e" });
    expect(expectErr(await brain.think(ask))).toMatchObject({ kind: "http", status: 500 });
  });

  it("times out a slow server for real", async () => {
    server = await startFakeOllama({ delayMs: 400 });
    const brain = createBrain(env(server.url), { runId: "e2e", timeoutsMs: { near: 50 } });
    const started = Date.now();
    expect(expectErr(await brain.think(ask)).kind).toBe("timeout");
    expect(Date.now() - started).toBeLessThan(300);
  });

  it("cancels a slow call when the caller aborts", async () => {
    server = await startFakeOllama({ delayMs: 400 });
    const brain = createBrain(env(server.url), { runId: "e2e" });
    const controller = new AbortController();
    const pending = brain.think({ ...ask, signal: controller.signal });
    setTimeout(() => controller.abort(), 30);
    expect(expectErr(await pending).kind).toBe("aborted");
  });

  it("reports a network error when nothing is listening", async () => {
    server = await startFakeOllama();
    const url = server.url;
    await server.close();
    server = undefined;
    const health = await checkBrainHealth(createBrain(env(url), { runId: "e2e" }));
    expect(health).toMatchObject({ ok: false, error: { kind: "network" } });
  });

  it("embeds two sentences and finds the related pair more similar", async () => {
    server = await startFakeOllama();
    const embedder = createCachedEmbedder(
      createOllamaEmbedder({ url: server.url, model: "fake-embed" }),
    );
    const [a, b, c] = expectOk(
      await embedder.embed([
        "Mara baked bread in the square",
        "who baked the bread",
        "Tom dug by the river",
      ]),
    );
    if (a === undefined || b === undefined || c === undefined)
      throw new Error("expected three vectors");
    expect(cosineSimilarity(a, b)).toBeGreaterThan(cosineSimilarity(a, c));

    await embedder.embed(["Mara baked bread in the square"]);
    expect(server.requests.filter((r) => r.endsWith("/v1/embeddings"))).toHaveLength(1);
  });
});
