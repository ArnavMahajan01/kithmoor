// The status bar (spec 220e): the open file, whether it is saved, and what is in it.
import type { EditorApp } from "../app";
import { fill, h } from "./dom";

export function setupStatus(host: HTMLElement, app: EditorApp): void {
  const hint = document.getElementById("viewport-hint");
  app.onRefresh(() => {
    const { layout, dirty, selection } = app.store;
    fill(
      host,
      h("span", { text: app.file }),
      h("span", { class: dirty ? "dirty" : "", text: dirty ? "● unsaved" : "saved" }),
      h("span", { text: `${layout.items.length} items` }),
      h("span", { text: `${layout.markers.length} markers` }),
      h("span", { text: `${app.catalog.size} models in the library` }),
      selection.length > 0 ? h("span", { text: `${selection.length} selected` }) : null,
    );
    if (hint)
      hint.textContent =
        app.viewport.controls.mode === "trackpad"
          ? "Scroll: orbit · Shift+scroll: pan · Pinch: zoom · Arrows: move · Home: frame all"
          : "Right-drag: orbit · Middle-drag: pan · Wheel: zoom · Arrows: move · Home: frame all";
  });
}
