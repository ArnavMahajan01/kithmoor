import { describe, expect, it } from "vitest";
import { err, ok } from "@shared/result";
import { brainError } from "../errors";
import { expectErr, expectOk } from "../test-support";
import { createCachedEmbedder } from "./cache";
import { createMockEmbedder, mockEmbedding } from "./mock";
import type { Embedder } from "./types";

/** An embedder that counts what it is asked. */
function counting(model = "counting"): Embedder & { requests: string[][] } {
  const requests: string[][] = [];
  return {
    model,
    requests,
    embed: (texts) => {
      requests.push([...texts]);
      return Promise.resolve(ok(texts.map((t) => [t.length, 1])));
    },
  };
}

describe("createCachedEmbedder", () => {
  it("a second call for the same text makes no request", async () => {
    const inner = counting();
    const cached = createCachedEmbedder(inner);
    const first = expectOk(await cached.embed(["Mara baked bread"]));
    const second = expectOk(await cached.embed(["Mara baked bread"]));
    expect(second).toEqual(first);
    expect(inner.requests).toHaveLength(1);
  });

  it("asks the inner embedder only for texts it has not seen, once each, in one request", async () => {
    const inner = counting();
    const cached = createCachedEmbedder(inner);
    await cached.embed(["a", "bb"]);
    const vectors = expectOk(await cached.embed(["bb", "ccc", "a", "ccc", "dddd"]));
    expect(inner.requests).toEqual([
      ["a", "bb"],
      ["ccc", "dddd"],
    ]);
    expect(vectors.map((v) => v[0])).toEqual([2, 3, 1, 3, 4]);
  });

  it("returns vectors in the order of the texts asked for", async () => {
    const cached = createCachedEmbedder(createMockEmbedder());
    const vectors = expectOk(await cached.embed(["red apple", "blue sea"]));
    expect(vectors[0]).toEqual(mockEmbedding("red apple"));
    expect(vectors[1]).toEqual(mockEmbedding("blue sea"));
  });

  it("makes no request at all for an empty list", async () => {
    const inner = counting();
    expect(expectOk(await createCachedEmbedder(inner).embed([]))).toEqual([]);
    expect(inner.requests).toHaveLength(0);
  });

  it("caches nothing when the request fails, and passes the error on", async () => {
    let fail = true;
    const inner: Embedder = {
      model: "flaky",
      embed: (texts) =>
        Promise.resolve(fail ? err(brainError("network", "down")) : ok(texts.map(() => [1]))),
    };
    const cached = createCachedEmbedder(inner);
    expect(expectErr(await cached.embed(["a"])).kind).toBe("network");
    expect(cached.size()).toBe(0);
    fail = false;
    expect(expectOk(await cached.embed(["a"]))).toEqual([[1]]);
  });

  it("returns bad_response if the inner embedder gives the wrong number of vectors", async () => {
    const inner: Embedder = { model: "short", embed: () => Promise.resolve(ok([[1]])) };
    expect(expectErr(await createCachedEmbedder(inner).embed(["a", "b"])).kind).toBe(
      "bad_response",
    );
  });

  it("drops the oldest vectors beyond its limit, without breaking a call larger than the limit", async () => {
    const inner = counting();
    const cached = createCachedEmbedder(inner, 2);
    const vectors = expectOk(await cached.embed(["a", "bb", "ccc"]));
    expect(vectors.map((v) => v[0])).toEqual([1, 2, 3]);
    expect(cached.size()).toBe(2);
    await cached.embed(["a"]);
    expect(inner.requests).toEqual([["a", "bb", "ccc"], ["a"]]);
  });

  it("rejects a limit that is not a positive whole number", () => {
    expect(() => createCachedEmbedder(counting(), 0)).toThrow(RangeError);
  });

  it("is the same model as the embedder it wraps", () => {
    expect(createCachedEmbedder(counting("nomic-embed-text")).model).toBe("nomic-embed-text");
  });
});

describe("serialize and restore", () => {
  it("saves vectors as plain JSON and loads them into a new cache without any request", async () => {
    const first = createCachedEmbedder(counting());
    await first.embed(["a", "bb", "ccc"]);
    const saved = JSON.parse(JSON.stringify(first.serialize())) as unknown;

    const inner = counting();
    const second = createCachedEmbedder(inner);
    expect(expectOk(second.restore(saved))).toBe(3);
    const vectors = expectOk(await second.embed(["ccc", "a"]));
    expect(vectors.map((v) => v[0])).toEqual([3, 1]);
    expect(inner.requests).toHaveLength(0);
  });

  it("keys vectors by a hash, not by the text", async () => {
    const cached = createCachedEmbedder(counting());
    await cached.embed(["a very private thought"]);
    const saved = cached.serialize();
    expect(JSON.stringify(saved)).not.toContain("private");
    expect(Object.keys(saved.vectors)[0]).toMatch(/^[0-9a-f]{14}$/);
    expect(saved).toMatchObject({ version: 1, model: "counting" });
  });

  it("refuses vectors from a different model and changes nothing", async () => {
    const other = createCachedEmbedder(counting("other-model"));
    await other.embed(["a"]);
    const target = createCachedEmbedder(counting("nomic-embed-text"));
    expect(expectErr(target.restore(other.serialize()))).toContain("other-model");
    expect(target.size()).toBe(0);
  });

  it("refuses malformed data", () => {
    const cached = createCachedEmbedder(counting());
    expect(expectErr(cached.restore({ version: 2 }))).toMatch(/not valid/);
    expect(expectErr(cached.restore(null))).toMatch(/not valid/);
    expect(cached.size()).toBe(0);
  });

  it("does not overwrite vectors it already has", async () => {
    const cached = createCachedEmbedder(counting());
    await cached.embed(["a"]);
    const saved = cached.serialize();
    expect(expectOk(cached.restore(saved))).toBe(0);
  });
});
