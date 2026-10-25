import { z } from "zod";
import { brainError, type BrainError } from "@brain/errors";
import type { Brain } from "@brain/types";
import type { MemoryId, NpcId } from "@shared/ids";
import { createLogger, type Logger } from "@shared/logger";
import { err, ok, type Result } from "@shared/result";
import { sortedKeys } from "@shared/records";
import { memoriesOf, setModelImportance } from "@sim/memory/store";
import { ImportanceSchema, type MemoryRecord } from "@sim/memory/types";
import type { WorldState } from "@sim/world";
import { profileOf, type Cast } from "../cast";
import { buildImportancePrompt, IMPORTANCE_PROMPT_VERSION } from "../prompts/importance";
import { onPrivateWorld, type WorldRef } from "../world-ref";

// Letting the model score the memories the heuristic can't judge: what was said in a conversation, and what a villager
// concluded when reflecting. Observations keep the code's score. Scoring is background work: it never holds up a
// decision, and until it is done a memory keeps the score it was made with.

/** What the model call is called in the call log and in mock scripts. */
export const IMPORTANCE_PURPOSE = "importance";

/** The most memories scored in one call. */
export const IMPORTANCE_BATCH_SIZE = 10;

/** Room for ten small numbers. */
export const IMPORTANCE_MAX_TOKENS = 80;

/** The kinds of memory the model scores. */
const MODEL_SCORED: ReadonlySet<MemoryRecord["kind"]> = new Set(["conversation", "reflection"]);

export const ImportanceReplySchema = z.strictObject({
  importance: z
    .array(ImportanceSchema)
    .min(1)
    .max(IMPORTANCE_BATCH_SIZE)
    .describe("one whole number 1–10 per memory, in order"),
});

export interface ImportanceScore {
  readonly memoryId: MemoryId;
  readonly importance: number;
}

/** The villager's memories still waiting for a model score, oldest first, at most one batch. O(K). */
export function memoriesToScore(world: Pick<WorldState, "memories">, npcId: NpcId): MemoryRecord[] {
  return memoriesOf(world, npcId)
    .filter((memory) => MODEL_SCORED.has(memory.kind) && memory.scoredBy === undefined)
    .slice(0, IMPORTANCE_BATCH_SIZE);
}

export interface ImportanceContext {
  readonly cast: Cast;
  readonly signal?: AbortSignal | undefined;
}

/**
 * Asks the model to score one batch of the villager's waiting memories, at `background` priority. Returns the scores
 * (none if nothing is waiting, without a call), or the brain's error; a reply with the wrong number of scores is an
 * `invalid_output` error. Does not change the world. Time O(K) plus the model call.
 */
export async function scoreImportance(
  world: WorldState,
  npcId: NpcId,
  brain: Brain,
  context: ImportanceContext,
): Promise<Result<ImportanceScore[], BrainError>> {
  const batch = memoriesToScore(world, npcId);
  if (batch.length === 0) return ok([]);
  const prompt = buildImportancePrompt({
    profile: profileOf(context.cast, npcId),
    texts: batch.map((memory) => memory.text),
  });
  const result = await brain.think({
    purpose: IMPORTANCE_PURPOSE,
    promptVersion: IMPORTANCE_PROMPT_VERSION,
    system: prompt.system,
    messages: prompt.messages,
    schema: ImportanceReplySchema,
    priority: "background",
    signal: context.signal,
    maxTokens: IMPORTANCE_MAX_TOKENS,
  });
  if (!result.ok) return result;
  const scores = result.value.value.importance;
  if (scores.length !== batch.length) {
    return err(
      brainError(
        "invalid_output",
        `asked to score ${batch.length} memories but got ${scores.length} scores`,
      ),
    );
  }
  return ok(
    batch.map((memory, index) => ({
      memoryId: memory.id,
      importance: scores[index] ?? memory.importance,
    })),
  );
}

/** Returns a new world with the scores applied (memories pruned meanwhile are skipped). Time O(S (K + N)). */
export function applyImportanceScores(
  world: WorldState,
  npcId: NpcId,
  scores: readonly ImportanceScore[],
): WorldState {
  return scores.reduce(
    (next, score) => setModelImportance(next, npcId, score.memoryId, score.importance),
    world,
  );
}

export interface ImportanceRunOptions extends ImportanceContext {
  /** Where failures are reported. Defaults to a `memory` logger. */
  readonly logger?: Logger | undefined;
}

/**
 * Scores one batch for every villager with memories waiting, one villager at a time in id order, and applies the
 * scores. A failed call is logged and leaves that villager's scores as they were (they are tried again next time).
 * Never throws because of a model failure. Time O(N K) plus one model call per villager with memories waiting.
 */
export async function runImportanceScoring(
  world: WorldState,
  brain: Brain,
  options: ImportanceRunOptions,
): Promise<WorldState> {
  return onPrivateWorld(world, (ref) => runImportanceScoringOn(ref, brain, options));
}

/**
 * `runImportanceScoring` on the live world (spec 201): each villager's batch is scored from the world as it was and
 * applied to the world as it is when the answer comes back (memories pruned meanwhile are skipped). Same cost.
 */
export async function runImportanceScoringOn(
  ref: WorldRef,
  brain: Brain,
  options: ImportanceRunOptions,
): Promise<void> {
  const logger = options.logger ?? createLogger("memory");
  for (const id of sortedKeys(ref.get().npcs)) {
    const scored = await scoreImportance(ref.get(), id, brain, options);
    if (scored.ok) ref.set(applyImportanceScores(ref.get(), id, scored.value));
    else if (scored.error.kind !== "deferred")
      logger.warn(
        `${id}: could not score memories (${scored.error.kind}): ${scored.error.message}`,
      );
  }
}
