// @vitest-environment happy-dom
import { expect, it } from "vitest";
import { applyBubbleAccessibility } from "./bubble-accessibility";
it("updates the separate bubble layer and removes overrides when disabled", () => {
  const layer = document.createElement("div");
  applyBubbleAccessibility(layer, {
    textScale: 1.4,
    reducedMotion: true,
    highContrastBubbles: true,
    readingSpacing: true,
  });
  expect(layer.style.getPropertyValue("--ui-scale")).toBe("1.4");
  expect(layer.classList.contains("bubble-layer--high-contrast")).toBe(true);
  expect(layer.classList.contains("bubble-layer--still")).toBe(true);
  applyBubbleAccessibility(layer, {
    textScale: 0.9,
    reducedMotion: false,
    highContrastBubbles: false,
    readingSpacing: false,
  });
  expect(layer.style.getPropertyValue("--ui-scale")).toBe("0.9");
  expect(layer.className).toBe("");
});
