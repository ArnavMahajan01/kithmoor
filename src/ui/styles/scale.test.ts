import { describe, expect, it } from "vitest";
import { UI_SCALE_MAX, UI_SCALE_MIN, uiScaleFor } from "./scale";

describe("uiScaleFor", () => {
  it("is 1 at the design window and the default text scale", () => {
    expect(uiScaleFor(1280, 720)).toBe(1);
  });

  it("follows the smaller side of the window", () => {
    expect(uiScaleFor(1920, 720)).toBe(1);
    expect(uiScaleFor(1600, 900)).toBe(1.25);
  });

  it("stays between 0.85 and 1.5", () => {
    expect(uiScaleFor(320, 200)).toBe(UI_SCALE_MIN);
    expect(uiScaleFor(7680, 4320)).toBeLessThanOrEqual(UI_SCALE_MAX);
    expect(uiScaleFor(7680, 4320, 1.4)).toBe(UI_SCALE_MAX);
  });

  it("multiplies by the text scale", () => {
    expect(uiScaleFor(1280, 720, 1.2)).toBe(1.2);
    expect(uiScaleFor(1280, 720, 0.9)).toBe(0.9);
  });

  it("is 1 for a window with no size (before layout)", () => {
    expect(uiScaleFor(0, 0)).toBe(1);
    expect(uiScaleFor(Number.NaN, 720)).toBe(1);
  });
});
