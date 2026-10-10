/**
 * Cosine similarity of two vectors: 1 for the same direction, 0 for unrelated, -1 for opposite. 0 if either has no
 * length. Throws if the lengths differ, because vectors from different models cannot be compared (a bug).
 * Time O(D) for D dimensions, space O(1).
 */
export function cosineSimilarity(a: readonly number[], b: readonly number[]): number {
  if (a.length !== b.length) {
    throw new RangeError(`Cannot compare vectors of length ${a.length} and ${b.length}`);
  }
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i += 1) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    dot += x * y;
    normA += x * x;
    normB += y * y;
  }
  return normA === 0 || normB === 0 ? 0 : dot / Math.sqrt(normA * normB);
}
