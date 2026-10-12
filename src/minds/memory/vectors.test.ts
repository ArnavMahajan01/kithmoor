import { describe, expect, it } from "vitest";
import { brainError } from "@brain/errors";
import { createMockEmbedder, mockEmbedding } from "@brain/embeddings/mock";
import type { Embedder } from "@brain/embeddings/types";
import { expectErr, expectOk } from "@brain/test-support";
import { memoryId } from "@shared/ids";
import { err, ok } from "@shared/result";
import { mara } from "../test-support";
import { relevanceScore, UNKNOWN_RELEVANCE } from "./relevance";
import { record } from "./test-support";
import { createMemoryVectors } from "./vectors";

const time = { day: 1, minute: 400 };

/** The mock embedder, counting the texts it is asked for. */
function counting(): Embedder & { asked: string[][] } {
  const inner = createMockEmbedder();
  const asked: string[][] = [];
  return {
    model: inner.model,
    asked,
    embed: (texts, signal) => {
      asked.push([...texts]);
      return inner.embed(texts, signal);
    },
  };
}

describe("createMemoryVectors", () => {
  it("embeds memories that have no vector yet, in one request, and keys them by memory id", async () => {
    const embedder = counting();
    const vectors = createMemoryVectors(embedder);
    const a = record(mara, "Tom fished by the river.", time);
    const b = record(mara, "Elda poured ale.", time);
    expect(expectOk(await vectors.ensure([a, b]))).toBe(2);
    expect(vectors.get(a.id)).toEqual(mockEmbedding(a.text));
    expect(expectOk(await vectors.ensure([a, b]))).toBe(0);
    const c = record(mara, "The chapel bell rang.", time);
    await vectors.ensure([a, b, c]);
    expect(embedder.asked).toEqual([[a.text, b.text], [c.text]]);
    expect(vectors.size()).toBe(3);
  });

  it("adds nothing when embedding fails, and passes the error on", async () => {
    const failing: Embedder = {
      model: "down",
      embed: () => Promise.resolve(err(brainError("network", "down"))),
    };
    const vectors = createMemoryVectors(failing);
    expect(expectErr(await vectors.ensure([record(mara, "x", time)])).kind).toBe("network");
    expect(vectors.size()).toBe(0);
    expect(expectErr(await vectors.embedQuery("x")).kind).toBe("network");
  });

  it("returns bad_response if the embedder gives the wrong number of vectors", async () => {
    const short: Embedder = { model: "short", embed: () => Promise.resolve(ok([[1]])) };
    const vectors = createMemoryVectors(short);
    const result = await vectors.ensure([record(mara, "a", time), record(mara, "b", time)]);
    expect(expectErr(result).kind).toBe("bad_response");
  });

  it("embeds a query without storing it", async () => {
    const vectors = createMemoryVectors(createMockEmbedder());
    expect(expectOk(await vectors.embedQuery("who took the relic"))).toEqual(
      mockEmbedding("who took the relic"),
    );
    expect(vectors.size()).toBe(0);
  });

  it("forgets vectors of memories that are gone", async () => {
    const vectors = createMemoryVectors(createMockEmbedder());
    const a = record(mara, "a", time);
    const b = record(mara, "b", time);
    await vectors.ensure([a, b]);
    expect(vectors.keepOnly(new Set([a.id]))).toBe(1);
    expect(vectors.get(b.id)).toBeUndefined();
  });

  it("saves as plain data outside the world and restores into a new store, for the same model only", async () => {
    const first = createMemoryVectors(createMockEmbedder());
    const a = record(mara, "Tom fished.", time);
    await first.ensure([a]);
    const saved = JSON.parse(JSON.stringify(first.serialize())) as unknown;

    const second = createMemoryVectors(createMockEmbedder());
    expect(expectOk(second.restore(saved))).toBe(1);
    expect(second.get(a.id)).toEqual(first.get(a.id));

    const other = createMemoryVectors(createMockEmbedder(16));
    expect(expectErr(other.restore(saved))).toMatch(/mock-hash-32/);
    expect(
      expectErr(second.restore({ version: 1, model: "mock-hash-32", vectors: { "evt:1": [1] } })),
    ).toMatch(/not a memory id/);
    expect(expectErr(second.restore(null))).toMatch(/not valid/);
    expect(second.get(memoryId("mem:9999"))).toBeUndefined();
  });
});

describe("relevanceScore", () => {
  it("is the cosine similarity, from 0 to 1, with opposite directions counted as 0", () => {
    expect(relevanceScore([1, 0], [1, 0])).toBe(1);
    expect(relevanceScore([1, 0], [0, 1])).toBe(0);
    expect(relevanceScore([1, 0], [-1, 0])).toBe(0);
    expect(relevanceScore([1, 1], [1, 0])).toBeCloseTo(Math.SQRT1_2);
  });

  it("memories without a vector yet score 0.5, and so does a query without one", () => {
    expect(UNKNOWN_RELEVANCE).toBe(0.5);
    expect(relevanceScore([1, 0], undefined)).toBe(0.5);
    expect(relevanceScore(null, [1, 0])).toBe(0.5);
  });

  it("gives related text a higher score than unrelated text with the mock embedder", () => {
    const query = mockEmbedding("who was at the chapel with the relic");
    const related = mockEmbedding("Tom was at the chapel near the relic");
    const unrelated = mockEmbedding("Elda poured ale at the tavern");
    expect(relevanceScore(query, related)).toBeGreaterThan(relevanceScore(query, unrelated));
  });

  it("throws for vectors of different lengths (different models)", () => {
    expect(() => relevanceScore([1, 0], [1, 0, 0])).toThrow(RangeError);
  });
});
