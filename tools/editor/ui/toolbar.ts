// The editor's toolbar (spec 220e onward): file, view and panel controls. Later specs add their tool groups through
// `addGroup`; every button shows its shortcut in its tooltip.
import type { GraphicsPreset } from "@game/graphics-settings";
import type { EditorApp } from "../app";
import type { NavigationMode } from "../viewport/camera-controls";
import { dialog, fill, h } from "./dom";
import { prefs } from "./prefs";

export interface ToolButton {
  readonly el: HTMLButtonElement;
  /** Re-reads its state (on, disabled) after a change. */
  update(): void;
}

export function button(
  label: string,
  title: string,
  onClick: () => void,
  state: { on?: () => boolean; disabled?: () => boolean; extraClass?: () => string } = {},
): ToolButton {
  const el = h("button", { class: "btn", text: label, title, on: { click: onClick } });
  const update = () => {
    el.classList.toggle("on", state.on?.() ?? false);
    el.disabled = state.disabled?.() ?? false;
    const extra = state.extraClass?.();
    el.className = `btn${state.on?.() ? " on" : ""}${extra ? ` ${extra}` : ""}`;
  };
  update();
  return { el, update };
}

export class Toolbar {
  private readonly buttons: ToolButton[] = [];
  private readonly host: HTMLElement;
  private readonly app: EditorApp;

  constructor(host: HTMLElement, app: EditorApp) {
    this.host = host;
    this.app = app;
    fill(host, h("span", { class: "title", text: "Map editor" }));
    const s = app.shortcuts;
    s.add({
      id: "save",
      keys: ["Mod+S"],
      label: "Save",
      group: "File",
      whileTyping: true,
      run: () => void app.save(),
    });
    s.add({
      id: "frame-all",
      keys: ["Home"],
      label: "Frame the whole map",
      group: "View",
      run: () => app.viewport.frameAll(),
    });
    s.add({
      id: "game-view",
      keys: ["V"],
      label: "Look through the game's camera",
      group: "View",
      run: () => this.toggleGameView(),
    });

    this.addGroup(
      button("Open…", "Open another layout file", () => void this.openDialog()),
      button("Save", s.title("save"), () => void app.save(), {
        disabled: () => !app.store.dirty,
        extraClass: () => (app.store.dirty ? "dirty primary" : ""),
      }),
    );
    this.addGroup(
      button("Frame all", s.title("frame-all"), () => app.viewport.frameAll()),
      button("Game camera", s.title("game-view"), () => this.toggleGameView(), {
        on: () => app.viewport.gameView,
      }),
      button(
        "Tilt-shift",
        "The game's miniature blur (tuned for the game camera)",
        () => {
          const on = !prefs.bool("tilt-shift", false);
          prefs.set("tilt-shift", String(on));
          app.viewport.setTiltShift(on);
          this.update();
        },
        { on: () => prefs.bool("tilt-shift", false) },
      ),
    );
    app.viewport.setTiltShift(prefs.bool("tilt-shift", false));

    const preset = h(
      "select",
      { class: "btn", title: "Graphics preset (the game's Low / Medium / High)" },
      ...(["low", "medium", "high"] as const).map((p) =>
        h("option", { text: p[0]!.toUpperCase() + p.slice(1), attrs: { value: p } }),
      ),
    );
    preset.value = prefs.get("preset", "medium");
    preset.addEventListener("change", () => app.setPreset(preset.value as GraphicsPreset));
    const nav = h(
      "select",
      {
        class: "btn",
        title:
          "Trackpad: scroll orbits, Shift+scroll pans, pinch zooms. Mouse: wheel zooms, right-drag orbits.",
      },
      h("option", { text: "Trackpad", attrs: { value: "trackpad" } }),
      h("option", { text: "Mouse", attrs: { value: "mouse" } }),
    );
    nav.value = app.viewport.controls.mode;
    nav.addEventListener("change", () => app.setNavigation(nav.value as NavigationMode));
    this.host.append(h("div", { class: "group" }, preset, nav));

    this.addGroup(
      button("◧ Outliner", "Show or hide the outliner", () => this.togglePanel("left"), {
        on: () => app.panels.isOpen("left"),
      }),
      button("Inspector ◨", "Show or hide the inspector", () => this.togglePanel("right"), {
        on: () => app.panels.isOpen("right"),
      }),
      button("⬓ Library", "Show or hide the asset browser", () => this.togglePanel("bottom"), {
        on: () => app.panels.isOpen("bottom"),
      }),
    );
    app.onRefresh(() => this.update());
  }

  addGroup(...buttons: ToolButton[]): HTMLElement {
    const group = h("div", { class: "group" }, ...buttons.map((b) => b.el));
    this.buttons.push(...buttons);
    this.host.append(group);
    return group;
  }

  update(): void {
    for (const b of this.buttons) b.update();
  }

  private toggleGameView(): void {
    this.app.viewport.setGameView(!this.app.viewport.gameView);
    this.update();
  }

  private togglePanel(name: "left" | "right" | "bottom"): void {
    this.app.panels.toggle(name);
    this.update();
  }

  private async openDialog(): Promise<void> {
    const files = await this.app.layoutFiles();
    const list = h(
      "select",
      { class: "search", attrs: { size: String(Math.min(8, Math.max(2, files.length))) } },
      ...files.map((f) => h("option", { text: f, attrs: { value: f } })),
    );
    list.value = this.app.file;
    const choice = await dialog("Open a layout", list, [
      { label: "Cancel" },
      { label: "Open", primary: true },
    ]);
    if (choice === "Open" && list.value) await this.app.open(list.value);
  }
}
