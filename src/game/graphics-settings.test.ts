import { describe, expect, it } from "vitest";
import {
  clampRenderScale,
  DEFAULT_GRAPHICS_PRESET,
  GRAPHICS_PRESETS,
  graphicsFromQuery,
  graphicsSettings,
} from "./graphics-settings";

describe("graphics settings (spec 210)", () => {
  it("has a low, medium and high value for every setting, cheapest first", () => {
    const { low, medium, high } = GRAPHICS_PRESETS;
    expect(low.renderScale).toBeLessThan(high.renderScale);
    expect(low.grassDensity).toBeLessThan(medium.grassDensity);
    expect(medium.grassDensity).toBeLessThan(high.grassDensity);
    expect(low.shadows).toBe("off");
    expect(low.postProcessing).toBe(false);
    expect([low.ambientOcclusion, medium.ambientOcclusion, high.ambientOcclusion]).toEqual([
      false,
      false,
      true,
    ]);
    expect(graphicsSettings()).toBe(GRAPHICS_PRESETS[DEFAULT_GRAPHICS_PRESET]);
  });

  it("keeps the render scale between 0.25 and 1", () => {
    expect(clampRenderScale(0.5)).toBe(0.5);
    expect(clampRenderScale(0.1)).toBe(0.25);
    expect(clampRenderScale(3)).toBe(1);
    expect(clampRenderScale(Number.NaN)).toBe(1);
  });

  it("reads a preset and a render scale from the page's query string", () => {
    expect(graphicsFromQuery("?graphics=low")).toBe(GRAPHICS_PRESETS.low);
    expect(graphicsFromQuery("?scale=0.5").renderScale).toBe(0.5);
    expect(graphicsFromQuery("?graphics=high&scale=0.1")).toEqual({
      ...GRAPHICS_PRESETS.high,
      renderScale: 0.25,
    });
    expect(graphicsFromQuery("?graphics=ultra")).toBe(GRAPHICS_PRESETS[DEFAULT_GRAPHICS_PRESET]);
  });
});

it("takes the player's preset while retaining explicit development overrides", async () => {
  const { graphicsForPreferences } = await import("./graphics-settings");
  expect(graphicsForPreferences("low")).toEqual(GRAPHICS_PRESETS.low);
  expect(graphicsForPreferences("high")).toEqual(GRAPHICS_PRESETS.high);
  expect(graphicsForPreferences("high", "?graphics=medium&scale=0.5")).toEqual({
    ...GRAPHICS_PRESETS.medium,
    renderScale: 0.5,
  });
});
