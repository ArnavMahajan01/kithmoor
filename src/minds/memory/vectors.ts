import { z } from "zod";
import type { Embedder } from "@brain/embeddings/types";
import { brainError, type BrainError } from "@brain/errors";
import { isId, type MemoryId } from "@shared/ids";
import { err, ok, type Result } from "@shared/result";
import type { MemoryRecord } from "@sim/memory/types";

// Memory vectors: one embedding per memory, keyed by memory id. They live here in the minds layer and not in the world,
// because they are model output that can always be rebuilt from the memory text, and a world must stay small plain
// data. They are saved separately (`serialize` / `restore`) and tied to the embedding model that made them.
//
// Embedding goes through the embedder it is given, which for Ollama waits in the shared queue at `background`
// priority. Wrap the embedder with `createCachedEmbedder` so the same text is never embedded twice.

export const MemoryVectorsDataSchema = z.strictObject({
  version: z.literal(1),
  model: z.string().min(1),
  /** Memory id → its vector. */
  vectors: z.record(z.string(), z.array(z.number())),
});

export type MemoryVectorsData = z.infer<typeof MemoryVectorsDataSchema>;

export interface MemoryVectors {
  /** The embedding model the vectors come from. */
  readonly model: string;
  /** The vector for a memory, if it has been embedded. O(1). */
  get(id: MemoryId): readonly number[] | undefined;
  /**
   * Embeds every memory in the list that has no vector yet, in one request, and returns how many were added. Memories
   * that already have one cost nothing. On failure nothing is added and the error is returned.
   */
  ensure(
    memories: readonly MemoryRecord[],
    signal?: AbortSignal,
  ): Promise<Result<number, BrainError>>;
  /** The vector for a piece of query text, such as a situation or a question. Not stored here. */
  embedQuery(text: string, signal?: AbortSignal): Promise<Result<readonly number[], BrainError>>;
  /** Drops vectors for memories that no longer exist (pruned), so the store does not grow forever. Returns how many. */
  keepOnly(ids: ReadonlySet<string>): number;
  size(): number;
  /** The vectors as plain data, for a save file. O(entries × dimensions). */
  serialize(): MemoryVectorsData;
  /** Loads saved vectors (validated first). Fails, and changes nothing, if malformed or from another model. */
  restore(data: unknown): Result<number, string>;
}

/** A vector store backed by `embedder`. Time O(M) per `ensure` call for M memories, plus the embedding of new ones. */
export function createMemoryVectors(embedder: Embedder): MemoryVectors {
  const vectors = new Map<MemoryId, readonly number[]>();

  return {
    model: embedder.model,
    get: (id) => vectors.get(id),
    size: () => vectors.size,

    async ensure(memories, signal) {
      const missing = memories.filter((memory) => !vectors.has(memory.id));
      if (missing.length === 0) return ok(0);
      const embedded = await embedder.embed(
        missing.map((memory) => memory.text),
        signal,
      );
      if (!embedded.ok) return embedded;
      if (embedded.value.length !== missing.length) {
        return err(
          brainError(
            "bad_response",
            `asked for ${missing.length} embeddings but got ${embedded.value.length}`,
          ),
        );
      }
      missing.forEach((memory, index) => {
        const vector = embedded.value[index];
        if (vector) vectors.set(memory.id, vector);
      });
      return ok(missing.length);
    },

    async embedQuery(text, signal) {
      const embedded = await embedder.embed([text], signal);
      if (!embedded.ok) return embedded;
      const vector = embedded.value[0];
      return vector ? ok(vector) : err(brainError("bad_response", "no embedding came back"));
    },

    keepOnly(ids) {
      let dropped = 0;
      for (const id of [...vectors.keys()]) {
        if (!ids.has(id)) {
          vectors.delete(id);
          dropped += 1;
        }
      }
      return dropped;
    },

    serialize() {
      const out: Record<string, number[]> = {};
      for (const [id, vector] of vectors) out[id] = [...vector];
      return { version: 1, model: embedder.model, vectors: out };
    },

    restore(data) {
      const parsed = MemoryVectorsDataSchema.safeParse(data);
      if (!parsed.success) {
        return err(`the saved memory vectors are not valid: ${z.prettifyError(parsed.error)}`);
      }
      if (parsed.data.model !== embedder.model) {
        return err(
          `the saved memory vectors came from "${parsed.data.model}" but this store uses "${embedder.model}"`,
        );
      }
      const entries = Object.entries(parsed.data.vectors);
      const bad = entries.find(([id]) => !isId("mem", id));
      if (bad)
        return err(`the saved memory vectors have a key "${bad[0]}" that is not a memory id`);
      for (const [id, vector] of entries) vectors.set(id as MemoryId, vector);
      return ok(entries.length);
    },
  };
}
