// The UI scale (spec 262c): one number, `--ui-scale`, that every size in the overlay is multiplied by (tokens.css).
// It follows the window (a phone-sized window gets smaller panels, a 4K one larger) and the player's text-scale
// setting. Frames are vector, so any value stays sharp.

export const UI_SCALE_MIN = 0.85;
export const UI_SCALE_MAX = 1.5;
/** The window the design is made for: scale 1 at 1280 × 720. */
const DESIGN_WIDTH = 1280;
const DESIGN_HEIGHT = 720;
/** The window alone never goes past this, so only the text-scale setting can reach the top of the range. */
const WINDOW_FACTOR_MAX = 1.25;

const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);

/** `--ui-scale` for a window of `width` × `height` pixels and a text scale of 0.9 to 1.4. O(1). */
export function uiScaleFor(width: number, height: number, textScale = 1): number {
  if (!(width > 0) || !(height > 0)) return 1;
  const windowFactor = clamp(
    Math.min(width / DESIGN_WIDTH, height / DESIGN_HEIGHT),
    0,
    WINDOW_FACTOR_MAX,
  );
  // Rounded to 3 decimals so the same window gives the same string, and the CSS variable does not churn.
  return Math.round(clamp(windowFactor * textScale, UI_SCALE_MIN, UI_SCALE_MAX) * 1000) / 1000;
}

/** Sets `--ui-scale` on an element. */
export function applyUiScale(element: HTMLElement, scale: number): void {
  element.style.setProperty("--ui-scale", String(scale));
}
