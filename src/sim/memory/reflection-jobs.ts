import type { NpcId } from "@shared/ids";
import { sortedKeys } from "@shared/records";
import { TIME_OF_DAY_STARTS, type GameTime } from "../clock";
import { isSleeping } from "../needs";
import type { NpcState } from "../npc-state";
import type { WorldState } from "../world";

// Villagers think over their day once a night. The sim only decides when that is due and keeps track of each
// villager's latest job; the thinking itself is model work done by the minds (minds/memory/reflection). Jobs are
// plain data in the world, so a saved game knows which reflections are still owed.

const phaseStart = (phase: string, fallback: number): number =>
  TIME_OF_DAY_STARTS.find((entry) => entry.phase === phase)?.start ?? fallback;

export const REFLECTION_SCHEDULE = {
  /** A villager still awake at this minute (23:00) reflects anyway. */
  lateMinute: 23 * 60,
  /** Going to sleep counts as bedtime from the evening (18:00) on, so a daytime nap doesn't use up the night. */
  bedtimeFromMinute: phaseStart("evening", 18 * 60),
  /** The reflection day runs from dawn (05:00) to dawn, so the small hours belong to the night before. */
  dayStartsAtMinute: phaseStart("dawn", 5 * 60),
} as const;

export type ReflectionStatus = "queued" | "done" | "failed";

export interface ReflectionJob {
  readonly npcId: NpcId;
  /** The day being reflected on. */
  readonly day: number;
  readonly status: ReflectionStatus;
  /** What the villager chose to think about (spec 133). Empty until the questions step has run. */
  readonly questions: readonly string[];
}

/** Each villager's latest job. Older ones are not kept: one job per villager per day is all that is ever needed. */
export type ReflectionJobs = Readonly<Partial<Record<NpcId, ReflectionJob>>>;

/** Which day a moment belongs to for reflection: before dawn it is still the night of the day before. O(1). */
export function reflectionDay(time: GameTime): number {
  return time.minute < REFLECTION_SCHEDULE.dayStartsAtMinute ? Math.max(1, time.day - 1) : time.day;
}

/** True if it is time for this villager to reflect: asleep at bedtime, or still up at 23:00 or later. O(1). */
export function isReflectionTime(npc: NpcState, time: GameTime): boolean {
  const { minute } = time;
  const night =
    minute >= REFLECTION_SCHEDULE.lateMinute || minute < REFLECTION_SCHEDULE.dayStartsAtMinute;
  const bedtime = minute >= REFLECTION_SCHEDULE.bedtimeFromMinute || night;
  return night || (bedtime && isSleeping(npc));
}

/**
 * Queues a reflection for every villager for whom it is time (`isReflectionTime`) and who has none for this
 * reflection day yet, replacing their older job. Run by the tick. Pure; returns the same world when nothing is due.
 * Time O(N log N) for N villagers.
 */
export function queueDueReflections(world: WorldState): WorldState {
  const day = reflectionDay(world.time);
  let jobs: Partial<Record<NpcId, ReflectionJob>> | null = null;
  for (const id of sortedKeys(world.npcs)) {
    const npc = world.npcs[id];
    if (
      !npc ||
      npc.offMap ||
      world.reflections[id]?.day === day ||
      !isReflectionTime(npc, world.time)
    )
      continue;
    jobs ??= { ...world.reflections };
    jobs[id] = { npcId: id, day, status: "queued", questions: [] };
  }
  return jobs === null ? world : { ...world, reflections: jobs };
}

/** Villagers with a reflection waiting to run, in id order. O(N log N). */
export function queuedReflections(world: Pick<WorldState, "reflections">): ReflectionJob[] {
  const jobs: ReflectionJob[] = [];
  for (const id of sortedKeys(world.reflections)) {
    const job = world.reflections[id];
    if (job?.status === "queued") jobs.push(job);
  }
  return jobs;
}

/** Returns a new world with the villager's job changed. Throws if they have no job (a bug in the caller). O(N). */
function updateJob(
  world: WorldState,
  npcId: NpcId,
  change: (job: ReflectionJob) => ReflectionJob,
): WorldState {
  const job = world.reflections[npcId];
  if (!job) throw new RangeError(`${npcId} has no reflection job`);
  return { ...world, reflections: { ...world.reflections, [npcId]: change(job) } };
}

/** Stores the questions the villager chose to think about on their job. O(N + Q). */
export function setReflectionQuestions(
  world: WorldState,
  npcId: NpcId,
  questions: readonly string[],
): WorldState {
  return updateJob(world, npcId, (job) => ({ ...job, questions: [...questions] }));
}

/** Marks the villager's job finished, well or not. A finished job is never run again. O(N). */
export function finishReflection(
  world: WorldState,
  npcId: NpcId,
  status: Exclude<ReflectionStatus, "queued">,
): WorldState {
  return updateJob(world, npcId, (job) => ({ ...job, status }));
}
