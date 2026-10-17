import type { ILoadingScreen } from "@babylonjs/core/Loading/loadingScreen";
import "./loading-bar.css";

// The loading bar (spec 213): an HTML element over the canvas, filled from the asset loader's progress. It also
// stands in for Babylon's default loading screen (`engine.loadingScreen`), so nothing else ever shows Babylon's logo.

export interface LoadingBar extends ILoadingScreen {
  /** 0 to 1. */
  setProgress(fraction: number): void;
  /** Shows what went wrong in place of the bar. */
  showError(message: string): void;
  /** Removes the element. */
  dispose(): void;
}

export function createLoadingBar(host: HTMLElement): LoadingBar {
  const root = document.createElement("div");
  root.className = "loading";
  root.hidden = true;
  root.setAttribute("role", "progressbar");
  root.setAttribute("aria-valuemin", "0");
  root.setAttribute("aria-valuemax", "100");
  const label = document.createElement("p");
  label.className = "loading__label";
  const track = document.createElement("div");
  track.className = "loading__track";
  const fill = document.createElement("div");
  fill.className = "loading__fill";
  track.append(fill);
  root.append(label, track);
  host.append(root);

  const bar: LoadingBar = {
    loadingUIBackgroundColor: "",
    get loadingUIText() {
      return label.textContent;
    },
    set loadingUIText(text: string) {
      label.textContent = text;
    },
    displayLoadingUI() {
      root.hidden = false;
    },
    hideLoadingUI() {
      root.hidden = true;
    },
    setProgress(fraction) {
      const percent = Math.round(Math.min(1, Math.max(0, fraction)) * 100);
      fill.style.width = `${percent}%`;
      root.setAttribute("aria-valuenow", String(percent));
    },
    showError(message) {
      root.classList.add("loading--error");
      label.textContent = message;
    },
    dispose() {
      root.remove();
    },
  };
  bar.loadingUIText = "Loading the village…";
  bar.setProgress(0);
  return bar;
}
