import { isDevBuild } from "@shared/env";
import type { NpcId } from "@shared/ids";
import { compareStrings, entriesOf } from "@shared/records";
import { completeAction } from "./actions/complete";
import { settleConversations } from "./conversation/settle";
import { applyInterruptions } from "./actions/interrupt";
import { advancePlans } from "./actions/plan";
import { isBusy, type ActorId } from "./actors";
import { advanceTime, compareTime, type GameTime } from "./clock";
import { eventsAfter } from "./event-log";
import { assertInvariants } from "./invariants";
import { queueDueReflections } from "./memory/reflection-jobs";
import { runDirector } from "./director/nudge";
import { recordProgress } from "./mystery/progress";
import { runTimeline } from "./mystery/timeline";
import { applyNeeds } from "./needs";
import type { NpcState } from "./npc-state";
import type { WorldState } from "./world";

// Advances time and reports which villagers are due to think. The scheduler never calls a model; whoever
// runs the game loop asks `dueThinkers` and decides what to do with the answer.

export interface TickOptions {
  /** Check the world invariants after the tick and throw on a violation. Defaults to on in dev and tests. */
  readonly checkInvariants?: boolean;
}

/** Actors whose action ends at or before `time`, in the order they finished (ties by id). Time O(A log A). */
function finishedActors(world: WorldState, time: GameTime): ActorId[] {
  const done: { id: ActorId; at: GameTime }[] = [];
  for (const actor of [...Object.values(world.npcs), world.player]) {
    if (actor.busyUntil !== null && compareTime(actor.busyUntil, time) <= 0) {
      done.push({ id: actor.id, at: actor.busyUntil });
    }
  }
  done.sort((a, b) => compareTime(a.at, b.at) || compareStrings(a.id, b.id));
  return done.map((entry) => entry.id);
}

/** Villagers after time passes: hunger rises and energy falls (or is restored while sleeping). O(N). */
function decayNeeds(world: WorldState, time: GameTime): WorldState["npcs"] {
  const npcs: Record<NpcId, NpcState> = {};
  for (const [id, npc] of entriesOf(world.npcs))
    npcs[id] = npc.offMap ? npc : applyNeeds(npc, world.time, time);
  return npcs;
}

/**
 * Moves the clock forward by `minutes`, in this order:
 * 1. villagers' needs change (hunger up, energy down or restored while sleeping);
 * 2. every action whose time is up finishes, in the order they finished. A finished walk puts the actor at
 *    their destination and adds an `arrived` event stamped with the minute the walk ended, so a tick that
 *    jumps several minutes still orders events correctly;
 * 3. villagers who should be interrupted by those arrivals are (see actions/interrupt.ts), and conversations that
 *    must end (someone left, it went quiet) do (see conversation/settle.ts);
 * 4. each villager with a plan who is now free starts their next step (see actions/plan.ts);
 * 5. the mystery's timeline events that are due happen (see mystery/timeline.ts), today's progress is recorded
 *    (mystery/progress.ts), and the director takes back yesterday's goals and nudges if the player is stuck
 *    (director/nudge.ts);
 * 6. a reflection is queued for each villager whose bedtime it is (see memory/reflection-jobs.ts).
 * Plan steps start at the tick that notices the previous step finished, so run the clock in small steps if
 * you need them to follow on at the exact minute. Deterministic: the same world and minutes always give the
 * same result.
 * Time O(A log A) plus the events added, the plan steps run, and the invariant check when it is on.
 */
export function tick(world: WorldState, minutes: number, options: TickOptions = {}): WorldState {
  const time = advanceTime(world.time, minutes);
  const marker = world.counters.evt ?? 0;
  let next: WorldState = { ...world, time, npcs: decayNeeds(world, time) };
  for (const id of finishedActors(world, time)) next = completeAction(next, id);
  next = applyInterruptions(next, eventsAfter(next, marker));
  next = settleConversations(next, eventsAfter(next, marker));
  next = advancePlans(next);
  next = runTimeline(next);
  next = recordProgress(next);
  next = runDirector(next);
  next = queueDueReflections(next);
  if (options.checkInvariants ?? isDevBuild()) assertInvariants(next);
  return next;
}

/**
 * Villagers whose think time has come, who are not busy, who have no plan still running (a villager
 * carrying out a plan does not think until it is over), who are not already waiting on a model call, and who are not
 * in a conversation (its turns speak for them), in id order so ties always break the same way. Nobody, once the run
 * has an outcome.
 * Time O(A + K log K) for A villagers and K due, space O(K).
 */
export function dueThinkers(world: WorldState): NpcId[] {
  // Once the run has an outcome (spec 183), nobody is asked to think again.
  if (world.outcome !== null) return [];
  const due: NpcId[] = [];
  for (const [id, npc] of entriesOf(world.npcs)) {
    if (npc.offMap) continue;
    const ready = compareTime(npc.nextThinkAt, world.time) <= 0 && !isBusy(npc, world.time);
    if (ready && npc.plan.length === 0 && !npc.thinking && npc.inConversation === null) {
      due.push(id);
    }
  }
  return due.sort(compareStrings);
}
