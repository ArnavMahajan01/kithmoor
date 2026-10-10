import { hashNumber, hashText } from "@shared/hash";
import { ok } from "@shared/result";
import type { Embedder } from "./types";

// A deterministic embedder for tests: no model, no network, the same vectors on every run and machine.
//
// Method (the "hashing trick"): each lowercase word is hashed to one of `dimensions` slots and to a sign, and its
// slot gets +1 or -1; the vector is then scaled to length 1. Texts that share words share slots, so they get a
// higher cosine similarity than texts that share none. That is enough to test retrieval code, though it knows
// nothing about meaning.

export const MOCK_EMBED_DIMENSIONS = 32;

const WORD = /[a-z0-9']+/g;

/** The vector for one text. Time O(L) for L characters, space O(dimensions). */
export function mockEmbedding(text: string, dimensions: number = MOCK_EMBED_DIMENSIONS): number[] {
  const vector: number[] = new Array<number>(dimensions).fill(0);
  const words = text.toLowerCase().match(WORD) ?? [];
  // Text with no words at all (only punctuation) still gets a stable, non-zero vector from the whole text.
  for (const word of words.length === 0 ? [hashText(text)] : words) {
    const hash = hashNumber(word);
    const slot = hash % dimensions;
    vector[slot] = (vector[slot] ?? 0) + (Math.floor(hash / dimensions) % 2 === 0 ? 1 : -1);
  }
  const length = Math.sqrt(vector.reduce((sum, x) => sum + x * x, 0));
  return length === 0 ? vector : vector.map((x) => x / length);
}

export function createMockEmbedder(dimensions: number = MOCK_EMBED_DIMENSIONS): Embedder {
  if (!Number.isInteger(dimensions) || dimensions < 1) {
    throw new RangeError(`Invalid dimensions ${dimensions}: expected a whole number >= 1`);
  }
  return {
    model: `mock-hash-${dimensions}`,
    embed: (texts) => Promise.resolve(ok(texts.map((text) => mockEmbedding(text, dimensions)))),
  };
}
