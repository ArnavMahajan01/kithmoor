import { describe, expect, it } from "vitest";
import { hashNumber, hashText } from "./hash";

describe("hashNumber", () => {
  it("gives the same number for the same text, every time", () => {
    expect(hashNumber("Mara baked bread")).toBe(hashNumber("Mara baked bread"));
    expect(hashNumber("")).toBe(hashNumber(""));
  });

  it("gives different numbers for different text", () => {
    const texts = ["a", "b", "ab", "ba", "Mara", "mara", "Mara ", ""];
    const hashes = new Set(texts.map(hashNumber));
    expect(hashes.size).toBe(texts.length);
  });

  it("stays a safe non-negative integer (53 bits)", () => {
    for (const text of ["", "x", "a much longer line of text to hash"]) {
      const value = hashNumber(text);
      expect(Number.isSafeInteger(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(0);
    }
  });

  it("has known values (a change here would invalidate saved caches)", () => {
    expect(hashNumber("")).toBe(3338908027751811);
  });
});

describe("hashText", () => {
  it("is the same hash as 14 hex characters", () => {
    const text = hashText("Mara baked bread");
    expect(text).toMatch(/^[0-9a-f]{14}$/);
    expect(parseInt(text, 16)).toBe(hashNumber("Mara baked bread"));
  });
});
