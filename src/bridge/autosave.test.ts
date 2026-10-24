import { expect, it } from "vitest";
import { crossedSaveDawn } from "./autosave";
it("detects dawn once, across a skipped minute or day boundary", () => {
  expect(crossedSaveDawn({ day: 2, minute: 359 }, { day: 2, minute: 360 })).toBe(true);
  expect(crossedSaveDawn({ day: 2, minute: 358 }, { day: 2, minute: 364 })).toBe(true);
  expect(crossedSaveDawn({ day: 2, minute: 360 }, { day: 2, minute: 361 })).toBe(false);
  expect(crossedSaveDawn({ day: 2, minute: 359 }, { day: 2, minute: 359 })).toBe(false);
  expect(crossedSaveDawn({ day: 1, minute: 1439 }, { day: 2, minute: 0 })).toBe(false);
  expect(crossedSaveDawn({ day: 1, minute: 1439 }, { day: 2, minute: 360 })).toBe(true);
});
