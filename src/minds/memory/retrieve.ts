import type { MemoryId, NpcId } from "@shared/ids";
import { compareStrings } from "@shared/records";
import { compareTime, type GameTime } from "@sim/clock";
import { memoriesOf } from "@sim/memory/store";
import { recencyScore } from "@sim/memory/recency";
import type { MemoryRecord } from "@sim/memory/types";
import type { WorldState } from "@sim/world";
import { relevanceScore } from "./relevance";

// Picking the memories that go into a prompt, the Generative Agents way: every memory gets a recency, an importance and
// a relevance score; each is scaled to 0–1 across the villager's memories (min-max), and the weighted sum ranks them.

export interface RetrievalWeights {
  readonly recency: number;
  readonly importance: number;
  readonly relevance: number;
}

export const RETRIEVAL_CONFIG = {
  /** How many memories go into a decision prompt. */
  k: 8,
  /** Equal by default. */
  weights: { recency: 1, importance: 1, relevance: 1 } satisfies RetrievalWeights,
} as const;

export interface RetrievalQuery {
  /** The moment of asking, for recency. */
  readonly now: GameTime;
  /** The query's vector, or null if there is none (every memory then counts as equally relevant). */
  readonly vector: readonly number[] | null;
}

export interface RetrievalOptions {
  /** The vector of a memory, if it has one (`MemoryVectors.get`). Without it every memory is equally relevant. */
  readonly vectorOf?: ((id: MemoryId) => readonly number[] | undefined) | undefined;
  readonly weights?: Partial<RetrievalWeights> | undefined;
  /** Only memories that pass this are considered. */
  readonly filter?: ((memory: MemoryRecord) => boolean) | undefined;
}

export interface ScoredMemory {
  readonly memory: MemoryRecord;
  /** The weighted sum of the three scaled parts. */
  readonly score: number;
  /** The raw parts, before scaling: recency 0–1, importance 1–10, relevance 0–1. */
  readonly recency: number;
  readonly importance: number;
  readonly relevance: number;
}

/** Each value scaled to 0–1 between the smallest and largest. All 0 when they are all the same. O(N). */
function minMax(values: readonly number[]): number[] {
  let low = Infinity;
  let high = -Infinity;
  for (const value of values) {
    low = Math.min(low, value);
    high = Math.max(high, value);
  }
  const range = high - low;
  return values.map((value) => (range > 0 ? (value - low) / range : 0));
}

/**
 * Every memory scored for the query, best first. Ties break by newer first, then by id, so the order is always the
 * same. Time O(M (D + log M)) for M memories and D vector dimensions, space O(M).
 */
export function scoreMemories(
  memories: readonly MemoryRecord[],
  query: RetrievalQuery,
  options: RetrievalOptions = {},
): ScoredMemory[] {
  const weights = { ...RETRIEVAL_CONFIG.weights, ...options.weights };
  const pool = options.filter ? memories.filter(options.filter) : memories;
  const recency = pool.map((memory) => recencyScore(memory, query.now));
  const importance = pool.map((memory) => memory.importance);
  const relevance = pool.map((memory) =>
    relevanceScore(query.vector, options.vectorOf?.(memory.id)),
  );
  const [r, i, v] = [minMax(recency), minMax(importance), minMax(relevance)];

  return pool
    .map((memory, index) => ({
      memory,
      score:
        weights.recency * (r[index] ?? 0) +
        weights.importance * (i[index] ?? 0) +
        weights.relevance * (v[index] ?? 0),
      recency: recency[index] ?? 0,
      importance: importance[index] ?? 0,
      relevance: relevance[index] ?? 0,
    }))
    .sort(
      (a, b) =>
        b.score - a.score ||
        compareTime(b.memory.time, a.memory.time) ||
        compareStrings(b.memory.id, a.memory.id),
    );
}

/**
 * The `k` memories of `npcId` that best fit the query (`scoreMemories`), best first. Time O(M (D + log M)).
 */
export function retrieveMemories(
  world: Pick<WorldState, "memories">,
  npcId: NpcId,
  query: RetrievalQuery,
  k: number = RETRIEVAL_CONFIG.k,
  options: RetrievalOptions = {},
): MemoryRecord[] {
  if (!Number.isInteger(k) || k < 0)
    throw new RangeError(`k must be a whole number >= 0, got ${k}`);
  return scoreMemories(memoriesOf(world, npcId), query, options)
    .slice(0, k)
    .map(({ memory }) => memory);
}
