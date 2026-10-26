import { expect, it } from "vitest";
import { crossedDawn } from "./day-card";
it("marks ordinary dawn and skipped dawn once, but never midnight, repeated time or load rewind", () => {
  expect(crossedDawn({ day: 4, minute: 299 }, { day: 4, minute: 300 })).toBe(true);
  expect(crossedDawn({ day: 4, minute: 298 }, { day: 4, minute: 304 })).toBe(true);
  expect(crossedDawn({ day: 3, minute: 1439 }, { day: 4, minute: 0 })).toBe(false);
  expect(crossedDawn({ day: 4, minute: 300 }, { day: 4, minute: 301 })).toBe(false);
  expect(crossedDawn({ day: 4, minute: 300 }, { day: 4, minute: 300 })).toBe(false);
  expect(crossedDawn({ day: 4, minute: 500 }, { day: 3, minute: 500 })).toBe(false);
  expect(crossedDawn({ day: 3, minute: 1000 }, { day: 5, minute: 500 })).toBe(true);
});
