import { describe, expect, it } from "vitest";
import { compareTime, formatTime, fromTotalMinutes, toTotalMinutes, type GameTime } from "./clock";

describe("formatTime", () => {
  it("formats day and zero-padded hours and minutes", () => {
    expect(formatTime({ day: 1, minute: 460 })).toBe("Day 1, 07:40");
    expect(formatTime({ day: 3, minute: 0 })).toBe("Day 3, 00:00");
    expect(formatTime({ day: 12, minute: 1439 })).toBe("Day 12, 23:59");
  });

  it("rejects out-of-range times", () => {
    expect(() => formatTime({ day: 0, minute: 0 })).toThrow(RangeError);
    expect(() => formatTime({ day: 1, minute: 1440 })).toThrow(RangeError);
    expect(() => formatTime({ day: 1, minute: -1 })).toThrow(RangeError);
    expect(() => formatTime({ day: 1, minute: 1.5 })).toThrow(RangeError);
  });
});

describe("total minutes", () => {
  it("counts from Day 1 00:00 = 0", () => {
    expect(toTotalMinutes({ day: 1, minute: 0 })).toBe(0);
    expect(toTotalMinutes({ day: 1, minute: 1439 })).toBe(1439);
    expect(toTotalMinutes({ day: 2, minute: 0 })).toBe(1440);
    expect(toTotalMinutes({ day: 3, minute: 460 })).toBe(2 * 1440 + 460);
  });

  it("rolls over into the next day", () => {
    expect(fromTotalMinutes(1439)).toEqual({ day: 1, minute: 1439 });
    expect(fromTotalMinutes(1440)).toEqual({ day: 2, minute: 0 });
    expect(fromTotalMinutes(1500)).toEqual({ day: 2, minute: 60 });
    expect(fromTotalMinutes(3 * 1440 + 5)).toEqual({ day: 4, minute: 5 });
  });

  it("round-trips", () => {
    for (const total of [0, 1, 59, 1439, 1440, 1441, 10_000, 99_999]) {
      expect(toTotalMinutes(fromTotalMinutes(total))).toBe(total);
    }
  });

  it("rejects negative or fractional totals", () => {
    expect(() => fromTotalMinutes(-1)).toThrow(RangeError);
    expect(() => fromTotalMinutes(2.5)).toThrow(RangeError);
  });
});

describe("compareTime", () => {
  const early: GameTime = { day: 1, minute: 1439 };
  const late: GameTime = { day: 2, minute: 0 };

  it("orders across days", () => {
    expect(compareTime(early, late)).toBeLessThan(0);
    expect(compareTime(late, early)).toBeGreaterThan(0);
    expect(compareTime(late, { day: 2, minute: 0 })).toBe(0);
  });

  it("sorts times", () => {
    const times: GameTime[] = [late, { day: 1, minute: 5 }, early];
    expect([...times].sort(compareTime)).toEqual([{ day: 1, minute: 5 }, early, late]);
  });
});
