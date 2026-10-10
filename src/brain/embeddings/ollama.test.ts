import { describe, expect, it } from "vitest";
import { ok, type Result } from "@shared/result";
import type { BrainError } from "../errors";
import { createBrainQueue } from "../queue";
import {
  expectErr,
  expectOk,
  hangingResponder,
  stubFetch,
  type StubResponder,
} from "../test-support";
import { createOllamaEmbedder, EMBED_BATCH_SIZE } from "./ollama";

const options = { url: "http://localhost:11434", model: "nomic-embed-text" };

/** Answers like Ollama's /v1/embeddings: vector [length of text, index]. */
const embeddingsResponder: StubResponder = (request) => {
  const input = (request.body as { input: string[] }).input;
  return Response.json({
    object: "list",
    data: input.map((text, index) => ({
      object: "embedding",
      index,
      embedding: [text.length, index],
    })),
    model: "nomic-embed-text",
  });
};

describe("createOllamaEmbedder", () => {
  it("posts texts to <url>/v1/embeddings with the embedding model and returns one vector each, in order", async () => {
    const { fetch, requests } = stubFetch(embeddingsResponder);
    const embedder = createOllamaEmbedder({ ...options, fetch });
    const vectors = expectOk(await embedder.embed(["hi", "there you"]));

    expect(vectors).toEqual([
      [2, 0],
      [9, 1],
    ]);
    expect(requests).toHaveLength(1);
    expect(requests[0]?.url).toBe("http://localhost:11434/v1/embeddings");
    expect(requests[0]?.body).toEqual({ model: "nomic-embed-text", input: ["hi", "there you"] });
    expect(embedder.model).toBe("nomic-embed-text");
  });

  it("batches at most 16 texts per request and keeps the order across batches", async () => {
    expect(EMBED_BATCH_SIZE).toBe(16);
    const { fetch, requests } = stubFetch(embeddingsResponder);
    const texts = Array.from({ length: 40 }, (_, i) => "x".repeat(i + 1));
    const vectors = expectOk(await createOllamaEmbedder({ ...options, fetch }).embed(texts));

    expect(requests.map((r) => (r.body as { input: string[] }).input.length)).toEqual([16, 16, 8]);
    expect(vectors.map((v) => v[0])).toEqual(texts.map((t) => t.length));
  });

  it("sends nothing for an empty list", async () => {
    const { fetch, requests } = stubFetch(embeddingsResponder);
    expect(expectOk(await createOllamaEmbedder({ ...options, fetch }).embed([]))).toEqual([]);
    expect(requests).toHaveLength(0);
  });

  it("puts the vectors back in order if the server lists them out of order", async () => {
    const { fetch } = stubFetch(() =>
      Response.json({
        data: [
          { index: 1, embedding: [2] },
          { index: 0, embedding: [1] },
        ],
      }),
    );
    expect(expectOk(await createOllamaEmbedder({ ...options, fetch }).embed(["a", "b"]))).toEqual([
      [1],
      [2],
    ]);
  });

  it("returns bad_response if the count or shape is wrong", async () => {
    const short = stubFetch(() => Response.json({ data: [{ index: 0, embedding: [1] }] }));
    expect(
      expectErr(await createOllamaEmbedder({ ...options, fetch: short.fetch }).embed(["a", "b"]))
        .kind,
    ).toBe("bad_response");
    const odd = stubFetch(() => Response.json({ nope: true }));
    expect(
      expectErr(await createOllamaEmbedder({ ...options, fetch: odd.fetch }).embed(["a"])).kind,
    ).toBe("bad_response");
  });

  it("returns http, network, and timeout failures, stopping at the first", async () => {
    const http = stubFetch(() => new Response("model not found", { status: 404 }));
    const many = Array.from({ length: 40 }, () => "t");
    expect(
      expectErr(await createOllamaEmbedder({ ...options, fetch: http.fetch }).embed(many)),
    ).toMatchObject({ kind: "http", status: 404 });
    expect(http.requests).toHaveLength(1);

    const slow = stubFetch(hangingResponder);
    const timeout = await createOllamaEmbedder({
      ...options,
      fetch: slow.fetch,
      timeoutMs: 15,
    }).embed(["a"]);
    expect(expectErr(timeout).kind).toBe("timeout");
  });

  it("waits in the shared queue at background priority, behind a player request", async () => {
    const queue = createBrainQueue();
    const order: string[] = [];
    const { fetch } = stubFetch(embeddingsResponder);
    const embedder = createOllamaEmbedder({ ...options, fetch, schedule: queue.run });

    let release: () => void = () => undefined;
    const blocker = queue.run({
      priority: "far",
      start: () =>
        new Promise<Result<number, BrainError>>((resolve) => {
          order.push("blocker");
          release = () => resolve(ok(1));
        }),
    });
    const embedding = embedder.embed(["a"]).then((r) => {
      order.push("embeddings");
      return r;
    });
    const player = queue
      .run({ priority: "player", start: () => Promise.resolve(ok(2)) })
      .then(() => order.push("player"));

    expect(queue.stats().queued).toMatchObject({ background: 1, player: 1 });
    release();
    await Promise.all([blocker, embedding, player]);
    expect(order).toEqual(["blocker", "player", "embeddings"]);
  });

  it("is cancelled while waiting in the queue", async () => {
    const queue = createBrainQueue();
    const { fetch, requests } = stubFetch(embeddingsResponder);
    const embedder = createOllamaEmbedder({ ...options, fetch, schedule: queue.run });
    void queue.run({ priority: "far", start: () => new Promise(() => undefined) });
    const controller = new AbortController();
    const pending = embedder.embed(["a"], controller.signal);
    controller.abort();
    expect(expectErr(await pending).kind).toBe("aborted");
    expect(requests).toHaveLength(0);
  });
});
