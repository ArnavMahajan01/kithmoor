import { describe, expect, it } from "vitest";
import { expectOk } from "../test-support";
import { cosineSimilarity } from "./similarity";
import { createMockEmbedder, mockEmbedding, MOCK_EMBED_DIMENSIONS } from "./mock";

describe("mockEmbedding", () => {
  it("is stable across runs: the same text gives the same numbers", () => {
    expect(mockEmbedding("Mara baked bread this morning")).toEqual(
      mockEmbedding("Mara baked bread this morning"),
    );
  });

  it("has known values (a change here would silently change every saved cache)", () => {
    const vector = mockEmbedding("hello world", 8);
    expect(vector).toHaveLength(8);
    expect(vector.map((x) => Number(x.toFixed(4)))).toEqual([0, 0.7071, 0, 0, 0, 0, 0.7071, 0]);
  });

  it("returns a vector of length 1 (unit length) with the default size", () => {
    const vector = mockEmbedding("the baker opened the shop");
    expect(vector).toHaveLength(MOCK_EMBED_DIMENSIONS);
    expect(Math.hypot(...vector)).toBeCloseTo(1);
  });

  it("ignores case and punctuation", () => {
    expect(mockEmbedding("Mara, baked BREAD!")).toEqual(mockEmbedding("mara baked bread"));
  });

  it("gives texts that share words a higher similarity than texts that share none", () => {
    const query = mockEmbedding("who baked the bread in the square");
    const related = mockEmbedding("Mara baked bread in the square");
    const unrelated = mockEmbedding("Tom dug a ditch by the river");
    expect(cosineSimilarity(query, related)).toBeGreaterThan(cosineSimilarity(query, unrelated));
  });

  it("gives text with no words a stable non-zero vector", () => {
    const vector = mockEmbedding("?!?");
    expect(vector).toEqual(mockEmbedding("?!?"));
    expect(Math.hypot(...vector)).toBeGreaterThan(0);
  });
});

describe("createMockEmbedder", () => {
  it("embeds a list of texts in order", async () => {
    const embedder = createMockEmbedder();
    const vectors = expectOk(await embedder.embed(["a b", "c d"]));
    expect(vectors).toEqual([mockEmbedding("a b"), mockEmbedding("c d")]);
  });

  it("handles an empty list", async () => {
    expect(expectOk(await createMockEmbedder().embed([]))).toEqual([]);
  });

  it("names its model after its size so caches can tell it apart", () => {
    expect(createMockEmbedder(16).model).toBe("mock-hash-16");
    expect(createMockEmbedder(16).model).not.toBe(createMockEmbedder(32).model);
  });

  it("rejects a size that is not a positive whole number", () => {
    expect(() => createMockEmbedder(0)).toThrow(RangeError);
  });
});
