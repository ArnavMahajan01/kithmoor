import { toTotalMinutes, type GameTime } from "./clock";
import { clampStat, type NpcState } from "./npc-state";

// Energy and hunger change as time passes, so villagers have reasons to act. All the rates are here.
// Nothing bad happens at 0 or 100 yet (no death, sickness, or penalties).

export const NEEDS = {
  /** Energy lost per awake hour. At 5, a villager who never sleeps is out of energy after 16 hours. */
  energyLossPerHour: 5,
  /** Hunger gained per hour, awake or asleep. */
  hungerGainPerHour: 6,
  /** Energy gained per hour while sleeping. */
  sleepRestorePerHour: 12,
} as const;

/** Waiting with this activity is sleeping. */
export const SLEEP_ACTIVITY = "sleeping";

/**
 * How many whole points a per-hour rate adds between two moments. Worked out from total minutes since the start
 * of the game, so ticking in pieces gives exactly the same total as ticking once: the pieces telescope.
 */
function points(perHour: number, from: number, to: number): number {
  return Math.floor((perHour * to) / 60) - Math.floor((perHour * from) / 60);
}

/** True while the villager is in the middle of a wait whose activity is sleeping. O(1). */
export function isSleeping(npc: NpcState): boolean {
  return (
    npc.pending === null &&
    npc.busyUntil !== null &&
    npc.activity.trim().toLowerCase() === SLEEP_ACTIVITY
  );
}

/**
 * The villager after time passes from one moment to a later one: hunger rises; energy falls while awake and is
 * restored while sleeping (until the wait ends), all kept within 0–100. Whole points only. O(1).
 */
export function applyNeeds(npc: NpcState, from: GameTime, to: GameTime): NpcState {
  const start = toTotalMinutes(from);
  const end = toTotalMinutes(to);
  if (end <= start) return npc;

  const sleepEnd =
    isSleeping(npc) && npc.busyUntil ? Math.min(end, toTotalMinutes(npc.busyUntil)) : start;
  const asleep = Math.max(start, sleepEnd);
  const restored = points(NEEDS.sleepRestorePerHour, start, asleep);
  const lost = points(NEEDS.energyLossPerHour, asleep, end);
  const hungrier = points(NEEDS.hungerGainPerHour, start, end);
  return {
    ...npc,
    energy: clampStat(npc.energy + restored - lost),
    hunger: clampStat(npc.hunger + hungrier),
  };
}
