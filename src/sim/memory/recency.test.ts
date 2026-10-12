import { describe, expect, it } from "vitest";
import { MEMORY_CONFIG } from "./config";
import { recencyScore } from "./recency";

const now = { day: 3, minute: 600 };

describe("recencyScore", () => {
  it("a memory from now scores 1.0", () => {
    expect(recencyScore({ time: now }, now)).toBe(1);
  });

  it("decays by 0.995 per game hour by default, fractions of an hour included", () => {
    expect(MEMORY_CONFIG.recencyDecayPerHour).toBe(0.995);
    expect(recencyScore({ time: { day: 3, minute: 540 } }, now)).toBeCloseTo(0.995);
    expect(recencyScore({ time: { day: 3, minute: 570 } }, now)).toBeCloseTo(Math.sqrt(0.995));
    expect(recencyScore({ time: { day: 2, minute: 600 } }, now)).toBeCloseTo(0.995 ** 24);
  });

  it("goes down as memories get older", () => {
    const older = recencyScore({ time: { day: 1, minute: 0 } }, now);
    const newer = recencyScore({ time: { day: 2, minute: 0 } }, now);
    expect(older).toBeLessThan(newer);
    expect(older).toBeGreaterThan(0);
  });

  it("treats a memory stamped after now as now", () => {
    expect(recencyScore({ time: { day: 4, minute: 0 } }, now)).toBe(1);
  });

  it("takes another decay, and rejects one outside (0, 1]", () => {
    expect(recencyScore({ time: { day: 3, minute: 540 } }, now, 0.5)).toBe(0.5);
    expect(recencyScore({ time: { day: 1, minute: 0 } }, now, 1)).toBe(1);
    expect(() => recencyScore({ time: now }, now, 0)).toThrow(RangeError);
    expect(() => recencyScore({ time: now }, now, 1.1)).toThrow(RangeError);
  });
});
