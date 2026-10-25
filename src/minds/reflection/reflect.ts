import { isHeavyWorkWindow } from "../performance/night-work";
import { inspectNpcOutput } from "@safety/npc-output";
import type { FilterObserver } from "@safety/types";
import type { ZodType } from "zod";
import type { Brain } from "@brain/types";
import { PLAYER, type ActorId } from "@sim/actors";
import type { NpcId } from "@shared/ids";
import { createLogger, type Logger } from "@shared/logger";
import { compareStrings } from "@shared/records";
import { clipText } from "@sim/actions/common";
import { compareTime } from "@sim/clock";
import { setGoals, setOpinionOfPlayer } from "@sim/goals";
import {
  finishReflection,
  queuedReflections,
  reflectionDay,
  setReflectionQuestions,
  type ReflectionJob,
} from "@sim/memory/reflection-jobs";
import { addMemory, memoriesOf } from "@sim/memory/store";
import type { MemoryRecord } from "@sim/memory/types";
import { adjustRelationship, relationshipOf } from "@sim/relationships";
import type { WorldState } from "@sim/world";
import { runClaimChecksOn } from "../claims/extract";
import { profileOf, type Cast } from "../cast";
import { buildNameBook } from "../decide/map-plan";
import { scoreMemories } from "../memory/retrieve";
import type { MemoryVectors } from "../memory/vectors";
import { runImportanceScoringOn } from "../memory/importance";
import { onPrivateWorld, type WorldRef } from "../world-ref";
import {
  buildInsightsPrompt,
  buildPlanDayPrompt,
  buildQuestionsPrompt,
  PLAN_DAY_PROMPT_VERSION,
  REFLECT_INSIGHTS_PROMPT_VERSION,
  REFLECT_QUESTIONS_PROMPT_VERSION,
  type QuestionWithMemories,
  type ReflectionPrompt,
} from "../prompts/reflection";
import { resolveActor, resolveObject } from "../resolve-names";
import {
  DayPlanSchema,
  INSIGHT_MAX_CHARS,
  ReflectionInsightsSchema,
  ReflectionQuestionsSchema,
  type DayPlan,
  type Insight,
  type RelationshipNudge,
} from "./schema";

// A villager's nightly reflection, after the Generative Agents paper, in three model calls at `background` priority:
// 1. questions: from the day's most important memories, up to 3 questions worth thinking over;
// 2. insights: each question with the memories that fit it best; up to 3 beliefs, stored as `reflection` memories, and
//    maybe small nudges to how they feel about people;
// 3. plan-day: from who they are and what they concluded, tomorrow's goals (pinned goals always kept) and a line on
//    the newcomer.
// The calls only read the world; `applyReflection` writes what came back, so results can be applied in villager id
// order whatever order the calls finish in. A failed step ends the reflection; what earlier steps produced is kept.

export const REFLECTION_PURPOSES = {
  questions: "reflect-questions",
  insights: "reflect-insights",
  planDay: "plan-day",
} as const;

export const REFLECTION_CONFIG = {
  /** How many of the day's memories the questions step sees. */
  dayMemories: 30,
  /** How many memories are recalled for each question. */
  memoriesPerQuestion: 5,
  /** How many earlier reflections plan-day sees besides tonight's. */
  earlierReflections: 3,
  /** Importance of a new reflection memory, before the model scores it. */
  insightImportance: 7,
  /** The most a single reflection can change trust or affection for one person, either way. */
  maxNudge: 2,
  maxTokens: { questions: 200, insights: 450, planDay: 300 },
} as const;

/** What a reflection produced. A step that failed or never ran is null. */
export interface ReflectionOutcome {
  readonly deferred?: boolean | undefined;
  readonly npcId: NpcId;
  readonly day: number;
  readonly questions: readonly string[] | null;
  readonly insights: readonly Insight[] | null;
  readonly relationshipChanges: readonly RelationshipNudge[];
  readonly plan: DayPlan | null;
  /** The step that failed, if one did. */
  readonly failedAt: keyof typeof REFLECTION_PURPOSES | null;
}

export interface ReflectionOptions {
  /** Background runner only: perform heavy work during the explicit player-sleep transition. */
  readonly sleepTransition?: boolean | undefined;
  /** Runtime-only partial stages, keyed by NPC/day. Clear on world replacement. */
  readonly continuations?: Map<NpcId, ReflectionOutcome> | undefined;
  readonly mildLanguage?: boolean | undefined;
  readonly onFilterHit?: FilterObserver | undefined;
  readonly cast: Cast;
  /** Memory vectors, so each question recalls the memories that fit it. Without them: recency and importance alone. */
  readonly vectors?: MemoryVectors | undefined;
  readonly signal?: AbortSignal | undefined;
  /** Where failures and ignored changes are reported. Defaults to a `reflection` logger. */
  readonly logger?: Logger | undefined;
}

/** The day's memories that matter most (importance, then newest), at most `dayMemories`, oldest first. O(K log K). */
export function dayMemories(world: WorldState, npcId: NpcId, day: number): MemoryRecord[] {
  return memoriesOf(world, npcId)
    .filter((memory) => reflectionDay(memory.time) === day && memory.kind !== "reflection")
    .sort(
      (a, b) =>
        b.importance - a.importance || compareTime(b.time, a.time) || compareStrings(b.id, a.id),
    )
    .slice(0, REFLECTION_CONFIG.dayMemories)
    .sort((a, b) => compareTime(a.time, b.time) || compareStrings(a.id, b.id));
}

/** For each question, the memories that fit it best (by its embedding when there are vectors). */
async function memoriesForQuestions(
  world: WorldState,
  npcId: NpcId,
  questions: readonly string[],
  options: ReflectionOptions,
): Promise<QuestionWithMemories[]> {
  const { vectors } = options;
  const memories = memoriesOf(world, npcId);
  if (vectors) await vectors.ensure(memories, options.signal);
  const out: QuestionWithMemories[] = [];
  for (const question of questions) {
    const embedded = vectors ? await vectors.embedQuery(question, options.signal) : null;
    const scored = scoreMemories(
      memories,
      { now: world.time, vector: embedded?.ok ? embedded.value : null },
      { vectorOf: vectors ? (id) => vectors.get(id) : undefined },
    );
    const best = scored.slice(0, REFLECTION_CONFIG.memoriesPerQuestion).map(({ memory }) => memory);
    out.push({ question, memories: best.sort((a, b) => compareTime(a.time, b.time)) });
  }
  return out;
}

/**
 * Runs one villager's reflection (the three steps) and returns what came back. Does not change the world. Never throws
 * because of a model failure. Time O(K log K) per step for K memories, plus up to three model calls and embeddings.
 */
export async function reflect(
  world: WorldState,
  job: ReflectionJob,
  brain: Brain,
  options: ReflectionOptions,
): Promise<ReflectionOutcome> {
  const { npcId, day } = job;
  const cached = options.continuations?.get(npcId);
  const previous = cached?.day === day ? cached : undefined;
  const profile = profileOf(options.cast, npcId);
  const npc = world.npcs[npcId];
  if (!npc) throw new RangeError(`Unknown villager ${npcId}`);
  const logger = options.logger ?? createLogger("reflection");
  const outcome = {
    npcId,
    day,
    questions: null,
    insights: null,
    relationshipChanges: [],
    plan: null,
    failedAt: null,
  } satisfies ReflectionOutcome;
  const call = <T>(
    step: keyof typeof REFLECTION_PURPOSES,
    version: string,
    built: ReflectionPrompt,
    schema: ZodType<T>,
  ) =>
    brain.think({
      purpose: REFLECTION_PURPOSES[step],
      promptVersion: version,
      system: built.system,
      messages: built.messages,
      schema,
      priority: "background",
      signal: options.signal,
      maxTokens: REFLECTION_CONFIG.maxTokens[step],
    });
  const failed = (
    step: keyof typeof REFLECTION_PURPOSES,
    kind: string,
    partial: Partial<ReflectionOutcome>,
  ) => {
    if (kind !== "deferred")
      logger.warn(`${npcId}: reflection step ${REFLECTION_PURPOSES[step]} failed (${kind})`);
    return {
      ...outcome,
      ...partial,
      failedAt: step,
      ...(kind === "deferred" ? { deferred: true } : {}),
    };
  };

  // 1. Questions, only if the day left any memories.
  let questions: readonly string[] = previous?.questions ?? [];
  const today = dayMemories(world, npcId, day);
  if (today.length > 0 && previous?.questions == null) {
    const asked = await call(
      "questions",
      REFLECT_QUESTIONS_PROMPT_VERSION,
      buildQuestionsPrompt({
        profile,
        memories: today,
        now: world.time,
        mildLanguage: options.mildLanguage,
      }),
      ReflectionQuestionsSchema,
    );
    if (!asked.ok) return failed("questions", asked.error.kind, {});
    if (!inspectNpcOutput(asked.value.value, profile, options).allowed)
      return failed("questions", "content", {});
    questions = asked.value.value.questions;
  }

  // 2. Insights, only if there was something to ask.
  let insights: readonly Insight[] = previous?.insights ?? [];
  let relationshipChanges: readonly RelationshipNudge[] = previous?.relationshipChanges ?? [];
  if (questions.length > 0 && previous?.insights == null) {
    const answered = await call(
      "insights",
      REFLECT_INSIGHTS_PROMPT_VERSION,
      buildInsightsPrompt({
        mildLanguage: options.mildLanguage,
        profile,
        questions: await memoriesForQuestions(world, npcId, questions, options),
        now: world.time,
      }),
      ReflectionInsightsSchema,
    );
    if (!answered.ok) return failed("insights", answered.error.kind, { questions });
    if (!inspectNpcOutput(answered.value.value, profile, options).allowed)
      return failed("insights", "content", { questions });
    insights = answered.value.value.insights;
    relationshipChanges = answered.value.value.relationshipChanges ?? [];
  }

  // 3. Tomorrow's goals and a line on the newcomer.
  const earlier = memoriesOf(world, npcId)
    .filter((memory) => memory.kind === "reflection")
    .slice(-REFLECTION_CONFIG.earlierReflections);
  const tonight = insights.map((insight) => ({ time: world.time, text: insight.text }));
  const planned = await call(
    "planDay",
    PLAN_DAY_PROMPT_VERSION,
    buildPlanDayPrompt({
      mildLanguage: options.mildLanguage,
      profile,
      goals: npc.goals,
      pinnedGoals: npc.pinnedGoals,
      reflections: [...earlier, ...tonight],
      opinionOfPlayer: npc.opinionOfPlayer,
      now: world.time,
    }),
    DayPlanSchema,
  );
  if (!planned.ok) {
    return failed("planDay", planned.error.kind, { questions, insights, relationshipChanges });
  }
  if (!inspectNpcOutput(planned.value.value, profile, options).allowed)
    return failed("planDay", "content", { questions, insights, relationshipChanges });
  return { ...outcome, questions, insights, relationshipChanges, plan: planned.value.value };
}

/** What a villager makes of the player when reflection could not say: their note on the player. O(1). */
export function fallbackOpinion(world: WorldState, npcId: NpcId): string {
  const note = relationshipOf(world, npcId, PLAYER).note;
  return note === "" ? "I don't know what to make of the newcomer yet." : note;
}

const clampNudge = (value: number) =>
  Math.max(-REFLECTION_CONFIG.maxNudge, Math.min(REFLECTION_CONFIG.maxNudge, value));

/**
 * Writes a reflection's results into the world: the questions on the job; each insight as a `reflection` memory
 * (importance 7, about the people and things it names that can be found); relationship nudges for people that can be
 * found, added up per person and kept within ±2 each; tomorrow's goals (pinned goals kept); and the line on the
 * newcomer, or, if there is none yet, the villager's note on them. Then the job is finished: done, or failed if a step
 * failed. Names that can't be resolved are reported to `onIgnored` and skipped. Pure.
 * Time O(I (K + N) + R) for I insights, K memories, N villagers and R nudges.
 */
export function applyReflection(
  world: WorldState,
  outcome: ReflectionOutcome,
  cast: Cast,
  onIgnored: (message: string) => void = () => undefined,
): WorldState {
  if (outcome.deferred) return world;
  const { npcId } = outcome;
  const book = buildNameBook(world, cast);
  const actors = book.actors.filter((candidate) => candidate.id !== npcId);
  let next = world;

  if (outcome.questions) next = setReflectionQuestions(next, npcId, outcome.questions);

  for (const insight of outcome.insights ?? []) {
    const subjects = new Set<string>();
    for (const name of insight.about) {
      const id = resolveActor(name, actors) ?? resolveObject(name, book.objects);
      if (id) subjects.add(id);
    }
    next = addMemory(next, {
      npcId,
      time: next.time,
      kind: "reflection",
      text: clipText(insight.text, INSIGHT_MAX_CHARS),
      importance: REFLECTION_CONFIG.insightImportance,
      subjects: [...subjects].sort(compareStrings),
      sourceEventIds: [],
    });
  }

  const nudges = new Map<ActorId, { trust: number; affection: number; note?: string }>();
  for (const change of outcome.relationshipChanges) {
    const target = resolveActor(change.person, actors);
    if (target === null) {
      onIgnored(`${npcId}: no one called "${change.person}" to feel differently about`);
      continue;
    }
    const sum = nudges.get(target) ?? { trust: 0, affection: 0 };
    nudges.set(target, {
      trust: sum.trust + (change.trust ?? 0),
      affection: sum.affection + (change.affection ?? 0),
      ...(change.note !== undefined && change.note !== ""
        ? { note: change.note }
        : sum.note !== undefined
          ? { note: sum.note }
          : {}),
    });
  }
  for (const target of [...nudges.keys()].sort(compareStrings)) {
    const nudge = nudges.get(target);
    if (!nudge) continue;
    next = adjustRelationship(next, npcId, target, {
      trust: clampNudge(nudge.trust),
      affection: clampNudge(nudge.affection),
      note: nudge.note,
    });
  }

  if (outcome.plan) {
    next = setGoals(next, npcId, outcome.plan.goals);
    next = setOpinionOfPlayer(next, npcId, outcome.plan.opinionOfPlayer);
  }
  if (next.npcs[npcId]?.opinionOfPlayer === "") {
    next = setOpinionOfPlayer(next, npcId, fallbackOpinion(next, npcId));
  }
  return finishReflection(next, npcId, outcome.failedAt === null ? "done" : "failed");
}

/**
 * Runs every queued reflection, one villager at a time in id order, applying each before the next starts. Never
 * throws because of a model failure. Time O(J) reflections for J queued jobs.
 */
export async function runReflections(
  world: WorldState,
  brain: Brain,
  options: ReflectionOptions,
): Promise<WorldState> {
  return onPrivateWorld(world, (ref) => runReflectionsOn(ref, brain, options));
}

/**
 * `runReflections` on the live world (spec 201): each reflection is asked from the world as it was and applied to the
 * world as it is when it finishes. Jobs queued meanwhile wait for the next run. Same cost.
 */
export async function runReflectionsOn(
  ref: WorldRef,
  brain: Brain,
  options: ReflectionOptions,
): Promise<void> {
  const logger = options.logger ?? createLogger("reflection");
  for (const job of queuedReflections(ref.get())) {
    const outcome = await reflect(ref.get(), job, brain, { ...options, logger });
    const key = job.npcId;
    if (outcome.deferred) {
      options.continuations?.set(key, outcome);
      continue;
    }
    options.continuations?.delete(key);
    ref.set(applyReflection(ref.get(), outcome, options.cast, (message) => logger.warn(message)));
  }
}

/**
 * The minds' background work, for whoever runs the game loop to call when it has time (it never has to wait for it
 * before a decision): checking new speech for claims (`runClaimChecks`), every queued reflection, then one batch of
 * importance scoring per villager, then vectors of memories that were pruned are forgotten. Never throws because of a
 * model failure.
 */
export async function runBackgroundWork(
  world: WorldState,
  brain: Brain,
  options: ReflectionOptions,
): Promise<WorldState> {
  return onPrivateWorld(world, (ref) => runBackgroundWorkOn(ref, brain, options));
}

/** `runBackgroundWork` on the live world (spec 201), each part through the same handle. */
export async function runBackgroundWorkOn(
  ref: WorldRef,
  brain: Brain,
  options: ReflectionOptions,
): Promise<void> {
  await runClaimChecksOn(ref, brain, {
    cast: options.cast,
    signal: options.signal,
    logger: options.logger,
  });
  if (isHeavyWorkWindow(ref.get().time, options.sleepTransition)) {
    await runReflectionsOn(ref, brain, options);
    await runImportanceScoringOn(ref, brain, {
      cast: options.cast,
      signal: options.signal,
      logger: options.logger,
    });
  }
  if (options.vectors) {
    const scored = ref.get();
    const live = new Set<string>();
    for (const id of Object.keys(scored.memories) as NpcId[]) {
      for (const memory of memoriesOf(scored, id)) live.add(memory.id);
    }
    options.vectors.keepOnly(live);
  }
}
