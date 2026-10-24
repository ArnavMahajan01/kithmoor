import { describe, expect, it } from "vitest";
import { absoluteMinutes, createGameClock } from "./game-clock";

const state = (minute: number, speed = 1, paused = false) => ({
  time: { day: 1, minute },
  speed,
  paused,
});

describe("render-side game clock (241, 251)", () => {
  it("counts minutes from day 1", () => {
    expect(absoluteMinutes({ day: 1, minute: 360 })).toBe(360);
    expect(absoluteMinutes({ day: 2, minute: 5 })).toBe(1445);
  });

  it("runs on between snapshots at the snapshot's speed, from when the minute changed", () => {
    const clock = createGameClock();
    expect(clock.minutes(0)).toBe(0);
    clock.observe(state(600), 1000);
    expect(clock.minutes(1250)).toBeCloseTo(600.25);
    // The same whole minute again a quarter second later doesn't pull the clock back.
    clock.observe(state(600), 1250);
    expect(clock.minutes(1500)).toBeCloseTo(600.5);
    clock.observe(state(601), 2000);
    expect(clock.minutes(2100)).toBeCloseTo(601.1);
  });

  it("holds still while paused and never goes backwards", () => {
    const clock = createGameClock();
    clock.observe(state(600), 0);
    expect(clock.minutes(400)).toBeCloseTo(600.4);
    clock.observe(state(600, 1, true), 500);
    expect(clock.rate).toBe(0);
    const held = clock.minutes(600);
    expect(clock.minutes(5000)).toBe(held);
    clock.observe(state(600, 1, false), 6000);
    expect(clock.minutes(6100)).toBe(held); // catching up to where it showed
    expect(clock.minutes(6450)).toBeCloseTo(600.45);
  });

  it("follows a speed change, and waits for a stalled worker", () => {
    const clock = createGameClock();
    clock.observe(state(600, 10), 0);
    expect(clock.rate).toBe(10);
    expect(clock.minutes(200)).toBeCloseTo(602);
    // No snapshot for two seconds: it runs at most half a second past the last.
    expect(clock.minutes(2000)).toBeCloseTo(605);
  });
});

it("rewinds only for an explicit loaded world (320)", () => {
  const clock = createGameClock();
  clock.observe(state(900), 0);
  expect(clock.minutes(500)).toBeGreaterThan(900);
  clock.observe(state(360, 1, true), 1000);
  expect(clock.minutes(1000)).toBeGreaterThan(900);
  clock.reset(state(360, 1, true), 1100);
  expect(clock.minutes(2000)).toBe(360);
  expect(clock.rate).toBe(0);
});
