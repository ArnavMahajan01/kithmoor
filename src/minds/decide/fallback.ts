import type { NpcId } from "@shared/ids";
import { MAX_PLAN_STEPS, setPlan } from "@sim/actions/plan-state";
import type { Action } from "@sim/actions/types";
import { WAIT_MINUTES } from "@sim/actions/wait";
import { MINUTES_PER_DAY, TIME_OF_DAY_STARTS, timeOfDay, type GameTime } from "@sim/clock";
import { appendEvent } from "@sim/event-log";
import { SLEEP_ACTIVITY } from "@sim/needs";
import { currentRoutine } from "@sim/routine";
import type { WorldState } from "@sim/world";
import { profileOf, type Cast } from "../cast";

// What a villager does when the model gave no usable answer (it timed out, or its reply was still invalid after the
// brain's one retry). The world keeps running: they potter about for a while, or, at home at night, go to sleep.

/** How long a villager potters about after a failed think. */
export const FALLBACK_WAIT_MINUTES = 20;

/** What they are doing when their routine does not say. */
export const DEFAULT_FALLBACK_ACTIVITY = "pottering about";

/** The thought recorded for a failed think, so the transcript shows it. */
export const FALLBACK_THOUGHT = "…";

const DAWN_MINUTE = TIME_OF_DAY_STARTS.find((entry) => entry.phase === "dawn")?.start ?? 5 * 60;

/** Minutes from `time` until the next dawn (05:00). Always at least 1. O(1). */
export function minutesUntilDawn(time: GameTime): number {
  return time.minute < DAWN_MINUTE
    ? DAWN_MINUTE - time.minute
    : MINUTES_PER_DAY - time.minute + DAWN_MINUTE;
}

/** Waits of at most the longest allowed wait, each labelled as sleeping, that add up to `minutes`. O(minutes / 240). */
function sleepPlan(minutes: number): Action[] {
  const steps: Action[] = [];
  for (let left = minutes; left > 0 && steps.length < MAX_PLAN_STEPS; left -= WAIT_MINUTES.max) {
    steps.push({
      type: "wait",
      minutes: Math.min(left, WAIT_MINUTES.max),
      activity: SLEEP_ACTIVITY,
    });
  }
  return steps;
}

/**
 * Covers a failed think. The villager's fallback count goes up, a `thought` event with the text "…" records the failed
 * think, and they get a plan: if they are at home at night, sleep until dawn; otherwise wait 20 minutes doing what their

 * routine says for this time of day (never "sleeping" away from home), or "pottering about". Throws if the villager is
 * not in the world or the cast. No retry beyond the brain's own. Time O(N + M) for N villagers and M kept events.
 */
export function applyFallback(world: WorldState, npcId: NpcId, cast: Cast): WorldState {
  const npc = world.npcs[npcId];
  if (!npc) throw new RangeError(`Unknown villager ${npcId}`);
  const profile = profileOf(cast, npcId);
  const phase = timeOfDay(world.time);

  const sleeping = phase === "night" && npc.location === profile.homeId;
  // A routine that says "sleeping" is for bed at home; anywhere else the villager just potters about.
  const habit = currentRoutine(profile, phase)?.activity;
  const activity =
    habit === undefined || habit === SLEEP_ACTIVITY ? DEFAULT_FALLBACK_ACTIVITY : habit;
  const plan: Action[] = sleeping
    ? sleepPlan(minutesUntilDawn(world.time))
    : [{ type: "wait", minutes: FALLBACK_WAIT_MINUTES, activity }];

  const counted: WorldState = {
    ...world,
    npcs: { ...world.npcs, [npcId]: { ...npc, fallbacks: npc.fallbacks + 1 } },
  };
  const thought = appendEvent(counted, {
    type: "thought",
    time: world.time,
    actorId: npcId,
    locationId: npc.location,
    text: FALLBACK_THOUGHT,
  });
  return setPlan(thought, npcId, plan);
}
