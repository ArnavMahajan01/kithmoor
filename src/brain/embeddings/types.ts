import type { Result } from "@shared/result";
import type { BrainError } from "../errors";

// Vectors for memory relevance: each text becomes a list of numbers, and texts with similar meaning get similar
// lists (compared with `cosineSimilarity`). Vectors from different models cannot be compared.

export interface Embedder {
  /** Names the model the vectors come from, so saved vectors are never mixed with another model's. */
  readonly model: string;
  /**
   * One vector per text, in the same order. An empty list gives an empty result without any request.
   * Failures are values, like every other model call.
   */
  embed(texts: readonly string[], signal?: AbortSignal): Promise<Result<number[][], BrainError>>;
}
