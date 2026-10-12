import type { NpcId } from "@shared/ids";
import { createLogger, type Logger } from "@shared/logger";
import type { Perception } from "@sim/perception";
import type { NameLookup } from "@sim/perception-text";
import { memoriesOf } from "@sim/memory/store";
import type { MemoryRecord } from "@sim/memory/types";
import type { WorldState } from "@sim/world";
import { retrieveMemories, RETRIEVAL_CONFIG } from "./retrieve";
import type { MemoryVectors } from "./vectors";

// Step 2 of the decision loop, "recall": what a villager brings to mind before deciding. The query is the situation in
// a few words plus what they are trying to do; the memories that fit it best are retrieved.

export interface RecallOptions {
  /** Where memory vectors are kept. Without it, relevance plays no part (every memory counts as equally relevant). */
  readonly vectors?: MemoryVectors | undefined;
  /** How many memories to bring to mind. Defaults to `RETRIEVAL_CONFIG.k` (8). */
  readonly k?: number | undefined;
  readonly signal?: AbortSignal | undefined;
  /** Where embedding failures are reported. Defaults to a `memory` logger. */
  readonly logger?: Logger | undefined;
}

/**
 * The situation as query text: where the villager is, who and what is around, what they carry and heard, and their
 * current intent. Names only, never ids. O(size of the perception).
 */
export function recallQueryText(
  perception: Perception,
  names: NameLookup,
  intent: string | null,
): string {
  const actor = (id: string) => names.actors[id as keyof typeof names.actors] ?? "someone";
  const object = (id: string) => names.objects[id as keyof typeof names.objects] ?? "something";
  const parts = [`At ${names.locations[perception.location] ?? "somewhere"}.`];
  if (perception.actorsHere.length > 0) {
    parts.push(`With ${perception.actorsHere.map(({ id }) => actor(id)).join(", ")}.`);
  }
  if (perception.objectsHere.length > 0) {
    parts.push(`Seeing ${perception.objectsHere.map(object).join(", ")}.`);
  }
  if (perception.carrying.length > 0) {
    parts.push(`Carrying ${perception.carrying.map(object).join(", ")}.`);
  }
  for (const speech of perception.heard)
    parts.push(`${actor(speech.speakerId)} said: ${speech.text}`);
  if (intent) parts.push(`Trying to: ${intent}.`);
  return parts.join(" ");
}

/**
 * The memories `npcId` brings to mind now, best first. With a vector store, memories without a vector are embedded
 * first and the situation is embedded as the query; if embedding fails, the failure is logged and memories are ranked
 * by recency and importance alone. Never throws because of a model failure.
 * Time O(M (D + log M)) for M memories, plus at most two embedding requests.
 */
export async function recall(
  world: WorldState,
  npcId: NpcId,
  perception: Perception,
  names: NameLookup,
  options: RecallOptions = {},
): Promise<MemoryRecord[]> {
  const memories = memoriesOf(world, npcId);
  const k = options.k ?? RETRIEVAL_CONFIG.k;
  if (memories.length === 0 || k === 0) return [];

  const { vectors } = options;
  let queryVector: readonly number[] | null = null;
  if (vectors) {
    const logger = options.logger ?? createLogger("memory");
    const ensured = await vectors.ensure(memories, options.signal);
    if (!ensured.ok) logger.warn(`${npcId}: could not embed memories (${ensured.error.kind})`);
    const text = recallQueryText(perception, names, world.npcs[npcId]?.currentIntent ?? null);
    const query = await vectors.embedQuery(text, options.signal);
    if (query.ok) queryVector = query.value;
    else logger.warn(`${npcId}: could not embed the situation (${query.error.kind})`);
  }
  return retrieveMemories(world, npcId, { now: world.time, vector: queryVector }, k, {
    vectorOf: vectors ? (id) => vectors.get(id) : undefined,
  });
}
