import { describe, expect, it } from "vitest";
import { estimateTokens, fitToBudget, type PromptBlock } from "./tokens";

const block = (name: string, chars: number, priority: number): PromptBlock => ({
  name,
  text: "x".repeat(chars),
  priority,
});

describe("estimateTokens", () => {
  it("is about one token per four characters, rounded up", () => {
    expect(estimateTokens("")).toBe(0);
    expect(estimateTokens("a")).toBe(1);
    expect(estimateTokens("abcd")).toBe(1);
    expect(estimateTokens("abcde")).toBe(2);
    expect(estimateTokens("x".repeat(400))).toBe(100);
  });
});

describe("fitToBudget", () => {
  const blocks = [
    block("rules", 40, 10), // 10 tokens
    block("memories", 80, 3), // 20
    block("perception", 40, 8), // 10
    block("goals", 40, 5), // 10
  ];

  it("keeps everything when it already fits", () => {
    const fitted = fitToBudget(blocks, 50);
    expect(fitted.kept).toEqual(blocks);
    expect(fitted.dropped).toEqual([]);
    expect(fitted.tokens).toBe(50);
  });

  it("drops the lowest priority first, and only as many as needed", () => {
    const fitted = fitToBudget(blocks, 35);
    expect(fitted.dropped).toEqual(["memories"]);
    expect(fitted.kept.map((b) => b.name)).toEqual(["rules", "perception", "goals"]);
    expect(fitted.tokens).toBe(30);
  });

  it("keeps dropping in priority order for a tighter budget", () => {
    const fitted = fitToBudget(blocks, 20);
    expect(fitted.dropped).toEqual(["memories", "goals"]);
    expect(fitted.kept.map((b) => b.name)).toEqual(["rules", "perception"]);
  });

  it("keeps the original order of what remains", () => {
    const fitted = fitToBudget([block("a", 40, 1), block("b", 40, 9), block("c", 40, 5)], 20);
    expect(fitted.kept.map((b) => b.name)).toEqual(["b", "c"]);
  });

  it("drops the later block first when priorities tie", () => {
    const fitted = fitToBudget([block("first", 40, 5), block("second", 40, 5)], 10);
    expect(fitted.dropped).toEqual(["second"]);
    expect(fitted.kept.map((b) => b.name)).toEqual(["first"]);
  });

  it("can drop everything for a budget of zero, and handles no blocks", () => {
    expect(fitToBudget(blocks, 0).kept).toEqual([]);
    expect(fitToBudget([], 100)).toEqual({ kept: [], dropped: [], tokens: 0 });
  });

  it("does not change the blocks it was given", () => {
    const copy = structuredClone(blocks);
    fitToBudget(blocks, 10);
    expect(blocks).toEqual(copy);
  });

  it("rejects a budget that is negative or not a number", () => {
    expect(() => fitToBudget(blocks, -1)).toThrow(RangeError);
    expect(() => fitToBudget(blocks, Number.NaN)).toThrow(RangeError);
  });
});
