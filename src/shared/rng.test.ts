import { describe, expect, it } from "vitest";
import { createRng, restoreRng, type Rng } from "./rng";

const take = (rng: Rng, n: number): number[] => Array.from({ length: n }, () => rng.next());

describe("createRng", () => {
  it("produces the same sequence for the same seed", () => {
    expect(take(createRng(42), 20)).toEqual(take(createRng(42), 20));
  });

  it("produces different sequences for different seeds", () => {
    expect(take(createRng(1), 5)).not.toEqual(take(createRng(2), 5));
  });

  it("returns floats in [0, 1)", () => {
    for (const x of take(createRng(7), 1000)) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });

  it("int() stays within inclusive bounds and reaches both ends", () => {
    const rng = createRng(3);
    const seen = new Set(Array.from({ length: 500 }, () => rng.int(1, 6)));
    expect([...seen].sort()).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("int() rejects bad bounds", () => {
    expect(() => createRng(1).int(5, 1)).toThrow(RangeError);
    expect(() => createRng(1).int(0.5, 2)).toThrow(RangeError);
  });

  it("pick() returns an element and rejects empty arrays", () => {
    const items = ["a", "b", "c"] as const;
    expect(items).toContain(createRng(9).pick(items));
    expect(() => createRng(9).pick([])).toThrow(RangeError);
  });
});

describe("restoreRng", () => {
  it("continues the exact same sequence from a saved state", () => {
    const original = createRng(123);
    take(original, 10);
    const restored = restoreRng(original.state());
    expect(take(restored, 20)).toEqual(take(original, 20));
  });

  it("round-trips state through JSON", () => {
    const original = createRng(5);
    const restored = restoreRng(JSON.parse(JSON.stringify(original.state())) as number[]);
    expect(restored.state()).toEqual(original.state());
  });

  it("returns a copy, so mutating a snapshot does not affect the generator", () => {
    const rng = createRng(8);
    const snapshot = rng.state();
    snapshot[0] = 0;
    expect(rng.state()).not.toEqual(snapshot);
  });

  it("rejects malformed state", () => {
    expect(() => restoreRng([1, 2, 3])).toThrow(RangeError);
    expect(() => restoreRng([1, 2, 3, -1])).toThrow(RangeError);
    expect(() => restoreRng([1, 2, 3, 1.5])).toThrow(RangeError);
  });
});
