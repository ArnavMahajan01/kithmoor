import type { GameTime } from "@sim/clock";

// The game time on the render side (specs 241 and 251). Snapshots arrive four times a second and the sim's minute is
// a whole number, so between them the clock runs on at the snapshot's speed (game minutes per real second) from the
// moment the minute last changed. It never goes backwards (a late snapshot holds it), never runs more than about half a
// second of real time past the last snapshot (a stalled worker freezes it), and holds still while the sim is paused.
// Walks read this clock, so their pace follows pause and speed changes with no per-villager speed setting.

const MINUTES_PER_DAY = 1440;

/** Minutes since day 1 began. */
export function absoluteMinutes(time: GameTime): number {
  return (time.day - 1) * MINUTES_PER_DAY + time.minute;
}

export interface ClockState {
  readonly time: GameTime;
  /** Game minutes per real second. */
  readonly speed: number;
  readonly paused: boolean;
}

export interface GameClock {
  /** A deliberate save load may rewind, unlike ordinary late snapshots. */
  reset(state: ClockState, nowMs: number): void;
  /** A snapshot's time and loop settings, received at real time `nowMs`. */
  observe(state: ClockState, nowMs: number): void;
  /** Game minutes since day 1 began, now, with fractions. 0 before the first snapshot. */
  minutes(nowMs: number): number;
  /** Game minutes per real second, 0 while paused. */
  readonly rate: number;
  readonly started: boolean;
}

/** Real seconds the clock may run past the last snapshot before it waits for the next. */
const AHEAD_SECONDS = 0.5;

/** O(1) per call, no allocation. */
export function createGameClock(): GameClock {
  let base = 0; // the snapshot's minute when it last changed
  let baseMs = 0; // when that was, in real milliseconds
  let lastSnapshotMs = 0;
  let speed = 1;
  let paused = true;
  let started = false;
  let shown = 0; // the latest time handed out, so it never goes back
  return {
    reset(state, nowMs) {
      base = absoluteMinutes(state.time);
      shown = base;
      baseMs = nowMs;
      lastSnapshotMs = nowMs;
      speed = state.speed;
      paused = state.paused;
      started = true;
    },
    observe(state, nowMs) {
      const minute = absoluteMinutes(state.time);
      if (!started || minute !== base || state.paused !== paused || state.speed !== speed) {
        // A pause, resume or speed change restarts the run-on from where the clock shows now.
        base = minute;
        baseMs = nowMs;
      }
      speed = state.speed;
      paused = state.paused;
      lastSnapshotMs = nowMs;
      started = true;
    },
    minutes(nowMs) {
      if (!started) return 0;
      const runUntil = Math.min(nowMs, lastSnapshotMs + AHEAD_SECONDS * 1000);
      const running = paused ? 0 : Math.max(0, runUntil - baseMs) / 1000;
      // While running, the true time is somewhere in [base, base + 1): don't run past the next whole minute by more
      // than the speed allows in the run-on window.
      const estimate = base + Math.min(running * speed, 1 + speed * AHEAD_SECONDS);
      shown = Math.max(shown, estimate);
      return shown;
    },
    get rate() {
      return paused ? 0 : speed;
    },
    get started() {
      return started;
    },
  };
}
