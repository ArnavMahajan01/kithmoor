// The Ground tools (spec 220k): B switches the brush on; a panel over the view picks the tool (raise, lower, smooth,
// flatten, roughen, paint, erase), its size ([ and ] too) and strength, and the paint layer. A layout without ground
// can have flat ground added; File › New… makes a new layout with ground.
import { LAYER_COLOURS } from "@game/map/ground";
import type { EditorApp } from "../app";
import { changeCommand } from "../state/commands";
import type { BrushTool } from "../state/brush";
import { GroundBrush } from "../viewport/ground-brush";
import { dialog, fill, h, toast } from "./dom";
import { field, numberInput, slider, textInput } from "./fields";
import { button, type Toolbar } from "./toolbar";

const TOOLS: readonly { id: BrushTool; label: string; title: string }[] = [
  { id: "raise", label: "Raise", title: "Lift the ground" },
  { id: "lower", label: "Lower", title: "Sink the ground" },
  { id: "smooth", label: "Smooth", title: "Even out bumps" },
  { id: "flatten", label: "Flatten", title: "Flatten to a height (Shift+click picks it)" },
  { id: "noise", label: "Roughen", title: "Add small bumps" },
  { id: "paint", label: "Paint", title: "Paint a ground layer" },
  { id: "erase", label: "Erase", title: "Paint back to grass" },
];

export function setupGroundPanel(app: EditorApp, toolbar: Toolbar): GroundBrush {
  const brush = new GroundBrush(app.viewport, {
    layout: () => app.store.layout,
    ground: () => app.store.ground,
    commit: (label, region, before, after, items, scatter) => {
      app.store.run({
        ...changeCommand(app.store.layout, label, { items, scatter }),
        ground: { kind: "region", region, before, after },
      });
    },
    changed: () => draw(),
  });
  const panel = h("div", {
    style:
      "position:absolute;top:10px;left:10px;width:236px;background:rgba(27,33,43,0.94);border:1px solid var(--ed-line);border-radius:8px;padding:8px;display:none",
  });
  document.getElementById("centre")!.append(panel);

  const entry = {
    get active() {
      return brush.active;
    },
    setActive: (on: boolean) => {
      brush.setActive(on);
      draw();
      toolbar.update();
    },
    resize: (by: number) => {
      brush.settings = {
        ...brush.settings,
        size: Math.max(0.5, Math.min(30, brush.settings.size * by)),
      };
      draw();
    },
  };
  app.brushes.push(entry);
  const toggle = () => app.toggleBrush(entry);
  const resize = (by: number) => {
    for (const b of app.brushes) if (b.active) b.resize(by);
  };
  app.shortcuts.add({
    id: "ground",
    keys: ["B"],
    label: "Ground brush on or off",
    group: "Ground",
    run: toggle,
  });
  app.shortcuts.add({
    id: "brush-smaller",
    keys: ["["],
    label: "Smaller brush",
    group: "Brushes",
    run: () => resize(1 / 1.25),
  });
  app.shortcuts.add({
    id: "brush-bigger",
    keys: ["]"],
    label: "Bigger brush",
    group: "Brushes",
    run: () => resize(1.25),
  });

  async function addGround(): Promise<void> {
    const bounds = app.viewport.layoutScene?.village.bounds;
    const has = bounds && Number.isFinite(bounds.min.x);
    let w = has ? Math.ceil(bounds.max.x - bounds.min.x) : 80;
    let d = has ? Math.ceil(bounds.max.z - bounds.min.z) : 60;
    let cell = 0.5;
    const body = h(
      "div",
      { class: "fields" },
      field(
        "Width (E–W)",
        numberInput(w, (v) => (w = Math.max(4, v)), { step: 10 }),
      ),
      field(
        "Depth (N–S)",
        numberInput(d, (v) => (d = Math.max(4, v)), { step: 10 }),
      ),
      field(
        "Cell",
        numberInput(cell, (v) => (cell = Math.max(0.25, v)), {
          step: 0.25,
          title: "Metres between height points",
        }),
      ),
    );
    if (
      (await dialog("Add flat ground", body, [
        { label: "Cancel" },
        { label: "Add", primary: true },
      ])) !== "Add"
    )
      return;
    const cx = has ? (bounds.min.x + bounds.max.x) / 2 : 0;
    const cz = has ? (bounds.min.z + bounds.max.z) / 2 : 0;
    app.addGround([cx - w / 2, cz - d / 2], [w, d], cell);
    draw();
  }

  async function newLayout(): Promise<void> {
    let name = "sandbox";
    let w = 80;
    let d = 60;
    const body = h(
      "div",
      { class: "fields" },
      field(
        "Name",
        textInput(name, (v) => (name = v.toLowerCase().replace(/[^a-z0-9-]+/g, "-"))),
      ),
      field(
        "Width (E–W)",
        numberInput(w, (v) => (w = Math.max(4, v)), { step: 10 }),
      ),
      field(
        "Depth (N–S)",
        numberInput(d, (v) => (d = Math.max(4, v)), { step: 10 }),
      ),
    );
    if (
      (await dialog("New layout", body, [
        { label: "Cancel" },
        { label: "Create", primary: true },
      ])) !== "Create"
    )
      return;
    if ((await app.layoutFiles()).includes(`assets/maps/${name}.layout.json`))
      return toast(`${name} already exists`, "warn");
    await app.newLayout(name, [w, d], 0.5);
  }

  toolbar.addGroup(
    button("New…", "A new layout with flat ground", () => void newLayout()),
    button("Ground", "Shape and paint the ground (B)", toggle, { on: () => brush.active }),
  );

  function draw(): void {
    panel.style.display = brush.active ? "block" : "none";
    if (!brush.active) return;
    const g = app.store.layout.ground;
    if (!g) {
      fill(
        panel,
        h("div", { class: "section-title", text: "Ground" }),
        h("div", {
          class: "empty",
          style: "padding:4px 0",
          text: "This layout has no ground of its own yet.",
        }),
        h("button", {
          class: "btn primary",
          text: "Add flat ground…",
          on: { click: () => void addGround() },
        }),
      );
      return;
    }
    const s = brush.settings;
    fill(
      panel,
      h("div", { class: "section-title", text: "Ground brush" }),
      h(
        "div",
        { style: "display:flex;flex-wrap:wrap;gap:3px;margin:4px 0" },
        ...TOOLS.map((t) =>
          h("button", {
            class: `btn ${s.tool === t.id ? "on" : ""}`,
            text: t.label,
            title: t.title,
            on: {
              click: () => {
                brush.settings = { ...brush.settings, tool: t.id };
                draw();
              },
            },
          }),
        ),
      ),
      slider(
        "Size (m)",
        s.size,
        0.5,
        30,
        0.5,
        (v) => (brush.settings = { ...brush.settings, size: v }),
      ),
      slider(
        "Strength",
        s.strength,
        0.05,
        1,
        0.05,
        (v) => (brush.settings = { ...brush.settings, strength: v }),
      ),
      s.tool === "flatten"
        ? field(
            "Height",
            numberInput(s.target, (v) => (brush.settings = { ...brush.settings, target: v }), {
              step: 0.1,
            }),
          )
        : null,
      s.tool === "paint"
        ? h(
            "div",
            { style: "display:flex;flex-wrap:wrap;gap:3px;margin-top:4px" },
            ...g.layers.map((layer, i) =>
              h("button", {
                class: `btn ${s.layer === i ? "on" : ""}`,
                title: layer,
                style: `padding:2px 6px;border-left:10px solid ${LAYER_COLOURS[layer] ?? "#888"}`,
                text: layer,
                on: {
                  click: () => {
                    brush.settings = { ...brush.settings, layer: i };
                    draw();
                  },
                },
              }),
            ),
          )
        : null,
      h("div", {
        class: "empty",
        style: "padding:6px 0 0",
        text: "Hold the left button and drag. [ ] change the size. B turns the brush off.",
      }),
    );
  }
  app.onRefresh(() => draw());
  return brush;
}
