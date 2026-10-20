import type { ActivityIcon } from "@content/activities";

// The small icons shown above a villager during a long activity (spec 248), drawn by us as SVG in one style: 24-unit
// box, round 2-unit strokes in `currentColor` (the bubble's lantern gold), no fills but the flame. Which activity
// gets which icon is content (`src/content/activities.ts`); this is only how each one looks.

const svg = (body: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const ACTIVITY_ICON_SVG: Readonly<Record<ActivityIcon, string>> = {
  // A big Z and a small one: asleep.
  sleep: svg(`<path d="M4 9h7l-7 9h7"/><path d="M14 4h6l-6 7h6"/>`),
  fish: svg(
    `<path d="M3 12c3-5 10-6 15 0-5 6-12 5-15 0z"/><path d="M18 12l3-4v8z"/><circle cx="8" cy="11" r="0.6"/>`,
  ),
  drink: svg(
    `<path d="M5 7h10v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z"/><path d="M15 10h2a2 2 0 0 1 0 6h-2"/><path d="M7 4c0 1 1 1 1 2M11 4c0 1 1 1 1 2"/>`,
  ),
  bread: svg(`<path d="M3 15c0-5 4-8 9-8s9 3 9 8v2H3z"/><path d="M8 10l1 3M12 9v3M16 10l-1 3"/>`),
  candle: svg(
    `<path d="M9 10h6v10H9z"/><path d="M12 3c2 2 2 4 0 5-2-1-2-3 0-5z" fill="currentColor"/>`,
  ),
  hammer: svg(`<path d="M5 6h9l2 2-2 2H5z"/><path d="M10 10v10"/>`),
};

/** The icon element for an activity icon name. */
export function activityIconElement(icon: ActivityIcon): HTMLElement {
  const element = document.createElement("div");
  element.className = "bubble-icon";
  element.dataset["icon"] = icon;
  element.innerHTML = ACTIVITY_ICON_SVG[icon];
  return element;
}
