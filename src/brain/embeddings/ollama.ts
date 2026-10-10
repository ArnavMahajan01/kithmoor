import { z } from "zod";
import { err, ok, type Result } from "@shared/result";
import { brainError, type BrainError } from "../errors";
import { joinUrl, postJson } from "../http";
import { immediateScheduler, type JobScheduler } from "../queue";
import { DEFAULT_TIMEOUT_MS, combineSignals } from "../timeouts";
import type { Embedder } from "./types";

// Real embeddings in dev, from Ollama's OpenAI-compatible `/v1/embeddings`. Texts go in batches of at most 16, and
// every batch waits in the shared queue at `background` priority, so memory work never delays a villager's decision
// or the player.

/** The most texts sent in one request. */
export const EMBED_BATCH_SIZE = 16;

export interface OllamaEmbedderOptions {
  /** The server address without `/v1`, such as `http://localhost:11434`. */
  readonly url: string;
  /** The embedding model (`EMBED_MODEL`), such as `nomic-embed-text`. */
  readonly model: string;
  /** The queue to wait in. Default: no queue (requests run at once). Pass `brain.run` to share the brain's queue. */
  readonly schedule?: JobScheduler | undefined;
  /** Timeout for one batch request. Default 20 seconds. */
  readonly timeoutMs?: number | undefined;
  readonly fetch?: typeof fetch | undefined;
}

const ReplySchema = z.object({
  data: z.array(
    z.object({ index: z.number().int().nonnegative(), embedding: z.array(z.number()) }),
  ),
});

/** Time O(N × D) for N texts of D dimensions, spread over ceil(N / 16) requests; space O(N × D). */
export function createOllamaEmbedder(options: OllamaEmbedderOptions): Embedder {
  const schedule = options.schedule ?? immediateScheduler;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  const embedBatch = async (
    batch: readonly string[],
    signal: AbortSignal | undefined,
  ): Promise<Result<number[][], BrainError>> => {
    const posted = await postJson(
      joinUrl(options.url, "v1/embeddings"),
      { model: options.model, input: batch },
      { signal: combineSignals(signal, timeoutMs), fetch: options.fetch },
    );
    if (!posted.ok) return posted;

    const parsed = ReplySchema.safeParse(posted.value);
    if (!parsed.success) {
      return err(
        brainError(
          "bad_response",
          `the embeddings reply is not the promised shape: ${z.prettifyError(parsed.error)}`,
        ),
      );
    }
    const ordered = [...parsed.data.data].sort((a, b) => a.index - b.index);
    if (ordered.length !== batch.length) {
      return err(
        brainError(
          "bad_response",
          `asked for ${batch.length} embeddings but got ${ordered.length}`,
        ),
      );
    }
    return ok(ordered.map((item) => item.embedding));
  };

  return {
    model: options.model,
    async embed(texts, signal) {
      const vectors: number[][] = [];
      for (let start = 0; start < texts.length; start += EMBED_BATCH_SIZE) {
        const batch = texts.slice(start, start + EMBED_BATCH_SIZE);
        const result = await schedule({
          priority: "background",
          signal,
          start: () => embedBatch(batch, signal),
        });
        if (!result.ok) return result;
        vectors.push(...result.value);
      }
      return ok(vectors);
    },
  };
}
