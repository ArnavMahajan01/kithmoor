// The editor's panels (spec 220e): drag a divider to resize, toggle a panel to collapse it; sizes and toggles are
// remembered in this browser.
import { prefs } from "./prefs";

export type PanelName = "left" | "right" | "bottom";

const LIMITS: Readonly<
  Record<PanelName, { css: string; min: number; max: number; fallback: number }>
> = {
  left: { css: "--left-w", min: 160, max: 520, fallback: 260 },
  right: { css: "--right-w", min: 200, max: 560, fallback: 300 },
  bottom: { css: "--bottom-h", min: 90, max: 520, fallback: 250 },
};

export interface Panels {
  toggle(name: PanelName): void;
  isOpen(name: PanelName): boolean;
}

export function setupPanels(root: HTMLElement): Panels {
  for (const name of Object.keys(LIMITS) as PanelName[]) {
    const size = prefs.number(`panel-${name}`, LIMITS[name].fallback);
    root.style.setProperty(LIMITS[name].css, `${size}px`);
    if (!prefs.bool(`panel-${name}-open`, true)) root.classList.add(`${name}-closed`);
  }
  for (const divider of root.querySelectorAll<HTMLElement>("[data-resize]")) {
    const name = divider.dataset["resize"] as PanelName;
    const limit = LIMITS[name];
    divider.addEventListener("pointerdown", (down) => {
      down.preventDefault();
      divider.setPointerCapture(down.pointerId);
      const start =
        parseFloat(getComputedStyle(root).getPropertyValue(limit.css)) || limit.fallback;
      const move = (e: PointerEvent) => {
        const delta =
          name === "left"
            ? e.clientX - down.clientX
            : name === "right"
              ? down.clientX - e.clientX
              : down.clientY - e.clientY;
        const size = Math.round(Math.min(limit.max, Math.max(limit.min, start + delta)));
        root.style.setProperty(limit.css, `${size}px`);
        prefs.set(`panel-${name}`, String(size));
      };
      const up = () => {
        divider.removeEventListener("pointermove", move);
        divider.removeEventListener("pointerup", up);
        window.dispatchEvent(new Event("resize"));
      };
      divider.addEventListener("pointermove", move);
      divider.addEventListener("pointerup", up);
    });
  }
  return {
    toggle(name) {
      const closed = root.classList.toggle(`${name}-closed`);
      prefs.set(`panel-${name}-open`, String(!closed));
      window.dispatchEvent(new Event("resize"));
    },
    isOpen(name) {
      return !root.classList.contains(`${name}-closed`);
    },
  };
}
