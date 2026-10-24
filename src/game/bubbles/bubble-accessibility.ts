import type { AccessibilityPreferences } from "@bridge/accessibility-preferences";
/** O(1). Bubble DOM is a sibling of the overlay, so preferences must cross the game/UI port explicitly. */
export function applyBubbleAccessibility(
  element: HTMLElement,
  preferences: AccessibilityPreferences,
): void {
  element.classList.toggle("bubble-layer--high-contrast", preferences.highContrastBubbles);
  element.classList.toggle("bubble-layer--reading-spacing", preferences.readingSpacing);
  element.classList.toggle("bubble-layer--still", preferences.reducedMotion);
  const scale = String(preferences.textScale);
  if (element.style.getPropertyValue("--ui-scale") !== scale)
    element.style.setProperty("--ui-scale", scale);
}
