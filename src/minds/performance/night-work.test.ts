import { expect, it } from "vitest";
import { isHeavyWorkWindow } from "./night-work";
it("uses the midnight-inclusive, five-exclusive interval and an explicit sleep override", () => {
  for (const minute of [0, 1, 299]) expect(isHeavyWorkWindow({ day: 2, minute })).toBe(true);
  for (const minute of [300, 720, 1380, 1439])
    expect(isHeavyWorkWindow({ day: 2, minute })).toBe(false);
  expect(isHeavyWorkWindow({ day: 2, minute: 1380 }, true)).toBe(true);
});
