import { idSchema } from "@shared/id-schemas";
import { GameTimeSchema } from "@sim/clock";
import { FilterCountsSchema } from "@shared/filter-counts";
import { z } from "zod";
import type { FactId } from "@shared/ids";
import { PLAYER, type ActorId } from "@sim/actors";
import type { WorldEvent } from "@sim/events";
import {
  CLAIM_CATEGORIES,
  ClaimCountsSchema,
  emptyClaimCounts,
} from "@sim/knowledge/claim-category";
import type { KnowledgeSource } from "@sim/knowledge/knowledge";
import { progressOn } from "@sim/mystery/progress";
import type { WorldState } from "@sim/world";

// What a run measured (specs 189, 190): a summary per in-game day, printed at each midnight, and the run's report,
// written as `report.json`. Everything here is counted from the run's model calls and its events, or read from the
// world at the end of a day, so a report says only what really happened.

/** One model call as the harness counts it: on which game day it was made, what for, how long, and whether it worked. */
export interface CallRecord {
  readonly day: number;
  readonly purpose: string;
  readonly latencyMs: number;
  readonly ok: boolean;
}

export const DaySummarySchema = z.strictObject({
  day: z.number().int().min(1),
  calls: z.number().int().nonnegative(),
  callsByPurpose: z.record(z.string(), z.number().int().nonnegative()),
  failedCalls: z.number().int().nonnegative(),
  avgLatencyMs: z.number().nonnegative(),
  p95LatencyMs: z.number().nonnegative(),
  avgDecisionLatencyMs: z.number().nonnegative(),
  /** Decisions the model gave nothing usable for, so the villager's fallback was used. */
  fallbacks: z.number().int().nonnegative(),
  refereeCalls: z.number().int().nonnegative(),
  /** Facts anyone came to hold that day (not counting what the mystery seed gave them). */
  factsLearned: z.number().int().nonnegative(),
  rumorsCreated: z.number().int().nonnegative(),
  /** Claims judged lies (the speaker held the truth and said otherwise). */
  lies: z.number().int().nonnegative(),
  claims: ClaimCountsSchema,
  /** Hallucinated claims that were recorded as rumours, so nobody took them as known. */
  hallucinationsCaught: z.number().int().nonnegative(),
  /** Required facts the player held at the end of the day, out of all of them; null without a mystery. */
  mystery: z.strictObject({ known: z.number().int(), total: z.number().int() }).nullable(),
  nudges: z.number().int().nonnegative(),
  /** Things villagers did (thoughts and actions, not refusals). */
  villagerEvents: z.number().int().nonnegative(),
  /** True if no villager did anything all day. */
  stalled: z.boolean(),
});
export type DaySummary = z.infer<typeof DaySummarySchema>;

export const RunTotalsSchema = DaySummarySchema.omit({
  day: true,
  mystery: true,
  stalled: true,
}).extend({
  callsPerDay: z.number().nonnegative(),
  stalledDays: z.number().int().nonnegative(),
});
export type RunTotals = z.infer<typeof RunTotalsSchema>;

export const RoutineChoiceSchema = z.strictObject({
  npcId: idSchema("npc"),
  time: GameTimeSchema,
  phase: z.enum(["initial", "prepared"]),
});
export type RoutineChoice = z.infer<typeof RoutineChoiceSchema>;

export const RunReportSchema = z.strictObject({
  routineChoices: z.array(RoutineChoiceSchema).optional(),
  /** Optional for older run folders; current writers always include it. */
  filterHits: FilterCountsSchema.optional(),
  runId: z.string().min(1),
  seed: z.number().int(),
  /** Days asked for, and whole or part days actually run (fewer if the run ended early). */
  days: z.number().int().min(1),
  daysRun: z.number().int().nonnegative(),
  brain: z.string(),
  model: z.string(),
  mystery: z.string().nullable(),
  playerScript: z.string().nullable(),
  status: z.enum(["finished", "crashed"]),
  error: z.string().nullable(),
  outcome: z.enum(["solved", "wrong", "abandoned"]).nullable(),
  finalTime: z.string(),
  /** `hashWorld` of the world at the end (spec 194): a replay must end with the same. */
  finalHash: z.string(),
  wallMs: z.number().nonnegative(),
  daySummaries: z.array(DaySummarySchema),
  totals: RunTotalsSchema,
  /** The first day anyone but its keeper came to hold one of the culprit's secrets; null if nobody did. */
  secretFirstLeakedDay: z.number().int().nullable(),
  /** Where that first leak came from: a villager's id, `player`, or `witnessed` (a scene or seeing it happen). */
  secretLeakedBy: z.string().nullable(),
  /** The day a scripted player solved the mystery; null if they didn't, or there was no script. */
  solvedByScriptDay: z.number().int().nullable(),
  /** Hallucinated claims out of every fact claim checked; null if no claims were checked. */
  hallucinationRate: z.number().min(0).max(1).nullable(),
  /** Hallucinated claims that became rumours, out of all of them; null if there were none. */
  hallucinationsCaughtRate: z.number().min(0).max(1).nullable(),
});
export type RunReport = z.infer<typeof RunReportSchema>;

/** Values in ascending order; the nearest-rank p-th percentile, 0 for none. O(n log n). */
export function percentile(values: readonly number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[rank] ?? 0;
}

export function mean(values: readonly number[]): number {
  return values.length === 0 ? 0 : values.reduce((sum, v) => sum + v, 0) / values.length;
}

const round = (value: number) => Math.round(value);

const VILLAGER_DOINGS: ReadonlySet<WorldEvent["type"]> = new Set([
  "thought",
  "moved",
  "arrived",
  "picked_up",
  "dropped",
  "gave",
  "said",
  "used",
  "consumed",
  "waited",
]);

/** The parts of a day's numbers that come from calls and events, before the world is read. */
function countCallsAndEvents(calls: readonly CallRecord[], events: readonly WorldEvent[]) {
  const byPurpose: Record<string, number> = {};
  for (const call of calls) byPurpose[call.purpose] = (byPurpose[call.purpose] ?? 0) + 1;
  const decisions = calls.filter((c) => c.purpose === "decision").map((c) => c.latencyMs);
  const claims = { ...emptyClaimCounts() } as Record<(typeof CLAIM_CATEGORIES)[number], number>;
  let fallbacks = 0;
  let caught = 0;
  let doings = 0;
  for (const event of events) {
    if (event.type === "think_finished" && !event.ok) fallbacks += 1;
    if (event.type === "claim_checked") {
      claims[event.category] += 1;
      if (event.category === "hallucinated" && event.rumorId !== null) caught += 1;
    }
    if (VILLAGER_DOINGS.has(event.type) && event.actorId !== undefined && event.actorId !== PLAYER)
      doings += 1;
  }
  const latencies = calls.map((c) => c.latencyMs);
  return {
    calls: calls.length,
    callsByPurpose: byPurpose,
    failedCalls: calls.filter((c) => !c.ok).length,
    avgLatencyMs: round(mean(latencies)),
    p95LatencyMs: round(percentile(latencies, 95)),
    avgDecisionLatencyMs: round(mean(decisions)),
    fallbacks,
    refereeCalls: byPurpose["referee"] ?? 0,
    lies: claims.lie,
    claims,
    hallucinationsCaught: caught,
    villagerEvents: doings,
  };
}

/** How many facts anyone came to hold on `day`, from someone or by seeing it (not from the seed). O(A · F). */
function factsLearnedOn(world: WorldState, day: number): number {
  let count = 0;
  for (const facts of Object.values(world.knowledge)) {
    for (const known of Object.values(facts ?? {})) {
      if (known && known.source !== "seed" && known.learnedAt.day === day) count += 1;
    }
  }
  return count;
}

/** The summary of `day`, from its calls and events and the world at (or after) its end. */
export function summarizeDay(
  world: WorldState,
  day: number,
  calls: readonly CallRecord[],
  events: readonly WorldEvent[],
): DaySummary {
  const counted = countCallsAndEvents(calls, events);
  const progress = world.mystery ? progressOn(world, day) : undefined;
  return {
    day,
    ...counted,
    factsLearned: factsLearnedOn(world, day),
    rumorsCreated: world.rumors.filter((r) => r.time.day === day).length,
    mystery: world.mystery
      ? {
          known: progress?.known ?? 0,
          total: progress?.total ?? world.mystery.solution.requiredFactIds.length,
        }
      : null,
    nudges: world.mystery?.nudgeLog.filter((n) => n.day === day).length ?? 0,
    stalled: counted.villagerEvents === 0,
  };
}

/** The whole run's numbers: sums of the days, and latencies over every call. */
export function totalsOf(days: readonly DaySummary[], calls: readonly CallRecord[]): RunTotals {
  const all = countCallsAndEvents(calls, []);
  const sum = (pick: (d: DaySummary) => number) => days.reduce((total, d) => total + pick(d), 0);
  const claims = emptyClaimCounts() as Record<(typeof CLAIM_CATEGORIES)[number], number>;
  for (const d of days) for (const k of CLAIM_CATEGORIES) claims[k] += d.claims[k];
  return {
    calls: all.calls,
    callsByPurpose: all.callsByPurpose,
    failedCalls: all.failedCalls,
    avgLatencyMs: all.avgLatencyMs,
    p95LatencyMs: all.p95LatencyMs,
    avgDecisionLatencyMs: all.avgDecisionLatencyMs,
    refereeCalls: all.refereeCalls,
    fallbacks: sum((d) => d.fallbacks),
    factsLearned: sum((d) => d.factsLearned),
    rumorsCreated: sum((d) => d.rumorsCreated),
    lies: sum((d) => d.lies),
    claims,
    hallucinationsCaught: sum((d) => d.hallucinationsCaught),
    nudges: sum((d) => d.nudges),
    villagerEvents: sum((d) => d.villagerEvents),
    callsPerDay: days.length === 0 ? 0 : Math.round((all.calls / days.length) * 10) / 10,
    stalledDays: days.filter((d) => d.stalled).length,
  };
}

/**
 * The first day someone other than its keeper came to hold one of the culprit's secrets, and from whom. Read from
 * knowledge (which is never removed), so it can be worked out at the end. O(A · S).
 */
export function firstLeak(world: WorldState): { day: number; source: KnowledgeSource } | null {
  const culprit = world.mystery?.solution.culprit;
  if (!culprit) return null;
  const secrets = Object.keys(world.secrets[culprit] ?? {}) as FactId[];
  let first: { day: number; minutes: number; source: KnowledgeSource } | null = null;
  for (const [actor, facts] of Object.entries(world.knowledge) as [
    ActorId,
    (typeof world.knowledge)[ActorId],
  ][]) {
    if (actor === culprit) continue;
    for (const fact of secrets) {
      const known = facts?.[fact];
      if (!known || known.source === "seed") continue;
      const minutes = known.learnedAt.day * 1440 + known.learnedAt.minute;
      if (!first || minutes < first.minutes)
        first = { day: known.learnedAt.day, minutes, source: known.source };
    }
  }
  return first ? { day: first.day, source: first.source } : null;
}

/** Hallucinated claims out of all checked, and how many of those were caught as rumours. */
export function hallucinationRates(totals: RunTotals): {
  rate: number | null;
  caught: number | null;
} {
  const all = CLAIM_CATEGORIES.reduce((sum, k) => sum + totals.claims[k], 0);
  const hallucinated = totals.claims.hallucinated;
  return {
    rate: all === 0 ? null : hallucinated / all,
    caught: hallucinated === 0 ? null : totals.hallucinationsCaught / hallucinated,
  };
}
