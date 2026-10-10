import { z } from "zod";
import { hashText } from "@shared/hash";
import { err, ok, type Result } from "@shared/result";
import { brainError } from "../errors";
import type { Embedder } from "./types";

// Never embed the same text twice. Vectors are kept in memory, keyed by a hash of the text, and can be saved with a
// game and restored later. Saved vectors are tied to the model that made them: restoring ones from another model is
// refused, because their numbers mean something different.

export const EmbeddingCacheDataSchema = z.strictObject({
  version: z.literal(1),
  model: z.string().min(1),
  /** Hash of the text → its vector. */
  vectors: z.record(z.string(), z.array(z.number())),
});

export type EmbeddingCacheData = z.infer<typeof EmbeddingCacheDataSchema>;

export interface CachedEmbedder extends Embedder {
  /** The cached vectors as plain data, for a save file. O(entries × dimensions). */
  serialize(): EmbeddingCacheData;
  /**
   * Loads vectors saved earlier (validated first). Fails, and changes nothing, if the data is malformed or came from
   * a different model. Entries already cached are kept; saved ones fill in around them.
   */
  restore(data: unknown): Result<number, string>;
  /** How many vectors are cached. */
  size(): number;
}

export const DEFAULT_CACHE_ENTRIES = 10_000;

/**
 * Wraps an embedder with a cache of at most `maxEntries` vectors (oldest dropped first).
 *
 * `embed` makes one request for the texts it has not seen (each distinct text once, even if repeated in the call),
 * and none if every text is cached. Time O(N) hashing for N texts plus the inner embedder's cost for the misses;
 * space O(entries × dimensions).
 */
export function createCachedEmbedder(
  inner: Embedder,
  maxEntries: number = DEFAULT_CACHE_ENTRIES,
): CachedEmbedder {
  if (!Number.isInteger(maxEntries) || maxEntries < 1) {
    throw new RangeError(`Invalid maxEntries ${maxEntries}: expected a whole number >= 1`);
  }
  // A Map keeps insertion order, so its first key is the oldest entry.
  const cache = new Map<string, number[]>();

  const remember = (key: string, vector: number[]): void => {
    cache.delete(key);
    cache.set(key, vector);
    if (cache.size > maxEntries) {
      const oldest = cache.keys().next();
      if (!oldest.done) cache.delete(oldest.value);
    }
  };

  return {
    model: inner.model,
    size: () => cache.size,

    async embed(texts, signal) {
      const keys = texts.map(hashText);
      // Everything this call needs, by key. Read before inserting anything, so that making room for new vectors
      // cannot evict one this call still has to return.
      const found = new Map<string, number[]>();
      const missing = new Map<string, string>();
      keys.forEach((key, index) => {
        const cached = cache.get(key);
        const text = texts[index];
        if (cached !== undefined) found.set(key, cached);
        else if (text !== undefined) missing.set(key, text);
      });

      if (missing.size > 0) {
        const fetched = await inner.embed([...missing.values()], signal);
        if (!fetched.ok) return fetched;
        const missingKeys = [...missing.keys()];
        if (fetched.value.length !== missingKeys.length) {
          return err(
            brainError(
              "bad_response",
              `asked for ${missingKeys.length} embeddings but got ${fetched.value.length}`,
            ),
          );
        }
        missingKeys.forEach((key, index) => {
          const vector = fetched.value[index];
          if (vector === undefined) return;
          found.set(key, vector);
          remember(key, vector);
        });
      }

      const out: number[][] = [];
      for (const key of keys) {
        const vector = found.get(key);
        if (vector === undefined) return err(brainError("internal", "an embedding went missing"));
        out.push(vector);
      }
      return ok(out);
    },

    serialize() {
      return { version: 1, model: inner.model, vectors: Object.fromEntries(cache) };
    },

    restore(data) {
      const parsed = EmbeddingCacheDataSchema.safeParse(data);
      if (!parsed.success)
        return err(`the saved embeddings are not valid: ${z.prettifyError(parsed.error)}`);
      if (parsed.data.model !== inner.model) {
        return err(
          `the saved embeddings came from "${parsed.data.model}" but this embedder uses "${inner.model}"`,
        );
      }
      let restored = 0;
      for (const [key, vector] of Object.entries(parsed.data.vectors)) {
        if (!cache.has(key)) {
          remember(key, vector);
          restored += 1;
        }
      }
      return ok(restored);
    },
  };
}
