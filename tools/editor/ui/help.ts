// Help reads the actual toolbar control titles and shortcut registry (220r); no duplicate action descriptions.
import type { EditorApp } from "../app";
import { dialog, h } from "./dom";
import { showKeys } from "./shortcuts";
import { button, type Toolbar } from "./toolbar";

export function setupHelp(app: EditorApp, toolbar: Toolbar): void {
  const open = () => {
    const shortcuts = app.shortcuts.all;
    const groups = [...new Set(shortcuts.map((s) => s.group))];
    const tools = [
      ...document.querySelectorAll<HTMLButtonElement | HTMLSelectElement>(
        "#toolbar button, #toolbar select",
      ),
    ];
    const body = h(
      "div",
      { style: "max-height:65vh;overflow:auto", dataset: { editorHelp: "1" } },
      h("p", {
        text: "Edit the village: choose a model in Library, drag it onto the ground, then W/E/R to arrange it. B shapes and paints ground; P draws paths; T scatters plants. Locations places game markers. Problems checks the layout. Prefabs saves reusable groups. Play tests your current unsaved work.",
      }),
      h("a", {
        text: "Open the editor handbook",
        attrs: {
          href: "/tools/guide-map/index.html#/guides/15b-map-editor/04-edit-the-village.md",
          target: "_blank",
          rel: "noopener",
        },
      }),
      ...groups.map((group) =>
        h(
          "section",
          {},
          h("h3", { text: group }),
          ...shortcuts
            .filter((s) => s.group === group)
            .map((s) =>
              h("div", {
                text: `${s.keys.map(showKeys).join(" / ")} — ${s.label}`,
                dataset: { shortcut: s.id },
              }),
            ),
        ),
      ),
      h("h3", { text: "Toolbar tools" }),
      ...tools.map((t) =>
        h("div", {
          text: `${t instanceof HTMLSelectElement ? t.title : t.textContent}: ${t.title}`,
          dataset: { tool: t.textContent ?? t.title },
        }),
      ),
      h("h3", { text: "Mouse, trackpad and drawing" }),
      h("p", {
        text: "Trackpad: scroll orbits, Shift+scroll pans, pinch zooms. Mouse: right-drag orbits, middle-drag pans, wheel zooms. Alt+drag orbits; Alt+Shift+drag pans. Arrow keys move; Page Up/Down change height. Hold right mouse and W/A/S/D/Q/E to fly.",
      }),
      h("p", {
        text: "Click selects; Shift or Cmd/Ctrl toggles selection. Drag empty ground for a selection box. Double-click enters a group. While drawing paths or water: click points, Backspace removes the last point, Enter or double-click finishes, Escape cancels. Hold left mouse to paint; [ and ] resize the active brush. On an asset being placed, the wheel turns it and R turns 90°. Shift-click a library card paints copies.",
      }),
      h("p", {
        text: "Marker boxes have four ground corner handles and a height handle. The inspector has facing dials for anchors and doors. All edits undo; saving is allowed with problems. Play uses an isolated draft, and Screenshot downloads a clean PNG.",
      }),
    );
    void dialog("Map editor help", body, [{ label: "Close", primary: true }]);
  };
  app.shortcuts.add({
    id: "help",
    keys: ["Shift+?", "?"],
    label: "Editor help",
    group: "Help",
    run: open,
  });
  toolbar.addGroup(button("Help ?", "Every editor tool and shortcut (?)", open));
}
