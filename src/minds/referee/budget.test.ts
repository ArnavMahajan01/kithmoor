import { describe, expect, it } from "vitest";
import { advanceTime, MINUTES_PER_DAY } from "@sim/clock";
import { recordRefereeCall } from "@sim/referee-calls";
import { elda, mara, world } from "../test-support";
import {
  DEFAULT_MAX_REFEREE_CALLS_PER_NPC_PER_DAY,
  DEFAULT_REFEREE_CONFIG,
  refereeCallsLeft,
  resolveRefereeConfig,
} from "./budget";

describe("referee budget", () => {
  it("defaults to six calls per villager per day", () => {
    expect(DEFAULT_MAX_REFEREE_CALLS_PER_NPC_PER_DAY).toBe(6);
    expect(DEFAULT_REFEREE_CONFIG).toEqual({ maxRefereeCallsPerNpcPerDay: 6 });
    expect(resolveRefereeConfig()).toEqual(DEFAULT_REFEREE_CONFIG);
  });

  it("takes settings on top of the default, and refuses nonsense", () => {
    expect(resolveRefereeConfig({ maxRefereeCallsPerNpcPerDay: 2 })).toEqual({
      maxRefereeCallsPerNpcPerDay: 2,
    });
    expect(
      resolveRefereeConfig({ maxRefereeCallsPerNpcPerDay: 0 }).maxRefereeCallsPerNpcPerDay,
    ).toBe(0);
    for (const bad of [-1, 1.5, Number.NaN]) {
      expect(() => resolveRefereeConfig({ maxRefereeCallsPerNpcPerDay: bad })).toThrow(RangeError);
    }
  });

  it("counts down as a villager's calls are used, separately for each villager", () => {
    const config = resolveRefereeConfig({ maxRefereeCallsPerNpcPerDay: 2 });
    let w = world();
    expect(refereeCallsLeft(w, mara, config)).toBe(2);
    w = recordRefereeCall(w, mara);
    expect(refereeCallsLeft(w, mara, config)).toBe(1);
    expect(refereeCallsLeft(w, elda, config)).toBe(2);
    w = recordRefereeCall(recordRefereeCall(w, mara), mara);
    expect(refereeCallsLeft(w, mara, config)).toBe(0);
  });

  it("resets at the start of each day", () => {
    const config = resolveRefereeConfig({ maxRefereeCallsPerNpcPerDay: 1 });
    let w = recordRefereeCall(world(), mara);
    expect(refereeCallsLeft(w, mara, config)).toBe(0);

    // Just before midnight it is still the same day; at midnight the budget is whole again.
    w = { ...w, time: { day: 1, minute: MINUTES_PER_DAY - 1 } };
    expect(refereeCallsLeft(w, mara, config)).toBe(0);
    w = { ...w, time: advanceTime(w.time, 1) };
    expect(w.time.day).toBe(2);
    expect(refereeCallsLeft(w, mara, config)).toBe(1);
  });

  it("is zero when the limit is zero", () => {
    expect(
      refereeCallsLeft(world(), mara, resolveRefereeConfig({ maxRefereeCallsPerNpcPerDay: 0 })),
    ).toBe(0);
  });
});
