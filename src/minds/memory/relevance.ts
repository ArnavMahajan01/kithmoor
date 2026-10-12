import { cosineSimilarity } from "@brain/embeddings/similarity";

// Memories about the current situation matter more. Relevance is the cosine similarity of the situation's vector and
// the memory's vector, with anything pointing away (below 0) counted as 0, so it runs from 0 to 1.

/** What a memory with no vector yet, or a situation with no vector, scores: halfway, neither relevant nor not. */
export const UNKNOWN_RELEVANCE = 0.5;

/**
 * How relevant a memory is to a query, 0–1. `UNKNOWN_RELEVANCE` when either vector is missing. Throws if the vectors
 * have different lengths, which means they came from different models (a bug). Time O(D) for D dimensions.
 */
export function relevanceScore(
  queryVector: readonly number[] | null | undefined,
  memoryVector: readonly number[] | null | undefined,
): number {
  if (!queryVector || !memoryVector) return UNKNOWN_RELEVANCE;
  return Math.max(0, cosineSimilarity(queryVector, memoryVector));
}
