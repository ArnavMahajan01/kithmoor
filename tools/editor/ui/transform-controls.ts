// The transform tools in the toolbar (spec 220g): Select / Move / Turn / Scale (Q W E R), local or world axes, the
// pivot, snapping (grid and angle steps; hold Ctrl to flip it), stay on ground, drop to ground (End; Shift+End also
// tilts to the slope), align and distribute a row, face a point, jitter, and the measuring tape.
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateLines } from "@babylonjs/core/Meshes/Builders/linesBuilder";
import type { LinesMesh } from "@babylonjs/core/Meshes/linesMesh";
import { starterLocationEdges } from "@content/locations";
import { createRng } from "@shared/rng";
import type { EditorApp } from "../app";
import {
  align,
  distribute,
  faceTowards,
  jitter,
  minutesPerMetre,
  type Axis,
} from "../state/arrange";
import { TransformTool, type ToolMode, type TransformSettings } from "../viewport/transform-tool";
import { h, toast } from "./dom";
import { prefs } from "./prefs";
import { button, type Toolbar } from "./toolbar";

const namePart = (id: string) => id.slice(id.indexOf(":") + 1);
const EDGES = starterLocationEdges.map((e) => ({
  from: namePart(e.from),
  to: namePart(e.to),
  minutes: e.minutes,
}));

/** A one-shot "click a point on the ground" request, used by the tape and face-a-point. */
export interface PointRequest {
  readonly prompt: string;
  readonly done: (point: Vector3) => void;
}

export function setupTransform(app: EditorApp, toolbar: Toolbar): TransformTool {
  const settings: TransformSettings = {
    snap: prefs.bool("snap", true),
    grid: prefs.number("grid", 0.5),
    angle: prefs.number("angle", 15),
    local: prefs.bool("local", false),
    pivot: prefs.get("pivot", "centre") === "each" ? "each" : "centre",
    stayOnGround: prefs.bool("stay-on-ground", true),
  };
  const tool = new TransformTool(
    app.viewport,
    {
      layout: () => app.store.layout,
      selection: () => app.store.selection,
      selectOnly: (id) => app.select([id], "replace"),
      commit: (label, items, markers) => app.edit(label, { items, markers }),
      dragging: (on) => app.selectionView.show(on ? [] : app.store.selection),
      pickItem: (x, y) => app.selectionView.pickItem(x, y),
    },
    settings,
  );
  app.onRefresh(() => tool.attach());

  // --- clicking a point on the ground ------------------------------------------------------------------------------
  let request: PointRequest | null = null;
  const canvas = app.viewport.engine.getRenderingCanvas()!;
  const hint = document.getElementById("viewport-hint");
  const askPoint = (r: PointRequest) => {
    request = r;
    canvas.style.cursor = "crosshair";
    if (hint) hint.textContent = `${r.prompt} (Esc cancels)`;
  };
  const groundAt = (x: number, y: number): Vector3 | null => {
    const pick = app.viewport.scene.pick(
      x,
      y,
      (m) => m.name.startsWith("nav:") || m.name.startsWith("model:"),
    );
    return pick?.hit && pick.pickedPoint ? pick.pickedPoint : null;
  };
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (!request || e.button !== 0) return;
      e.stopImmediatePropagation();
      const point = groundAt(e.offsetX, e.offsetY);
      if (!point) return;
      const r = request;
      request = null;
      canvas.style.cursor = "";
      app.refresh();
      r.done(point);
    },
    { capture: true },
  );
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && request) {
      request = null;
      canvas.style.cursor = "";
      app.refresh();
    }
  });

  // --- actions -----------------------------------------------------------------------------------------------------
  const selectedItems = () => {
    const picked = new Set(app.store.selection);
    return app.store.layout.items.filter((i) => picked.has(i.id) && !i.locked);
  };
  const setMode = (mode: ToolMode) => {
    if (app.viewport.controls.flying) return;
    tool.setMode(mode);
    toolbar.update();
  };
  const arrange = (
    label: string,
    fn: (items: ReturnType<typeof selectedItems>) => ReturnType<typeof selectedItems>,
    min = 2,
  ) => {
    const items = selectedItems();
    if (items.length < min) return toast(`Select at least ${min} unlocked items first`, "warn");
    app.edit(label, { items: fn(items) });
  };
  const drop = (slope: boolean) => {
    const { items, markers } = tool.dropToGround(slope);
    if (items.length + markers.length === 0) return toast("Select something first", "warn");
    app.edit(slope ? "Drop to ground and tilt" : "Drop to ground", { items, markers });
  };
  let tape: LinesMesh | null = null;
  const measure = () =>
    askPoint({
      prompt: "Measuring: click the first point",
      done: (a) =>
        askPoint({
          prompt: "Measuring: click the second point",
          done: (b) => {
            tape?.dispose();
            const lift = new Vector3(0, 0.15, 0);
            tape = CreateLines(
              "editor-tape",
              { points: [a.add(lift), b.add(lift)] },
              app.viewport.scene,
            );
            tape.color = new Color3(1, 0.85, 0.3);
            tape.renderingGroupId = 1;
            const metres = Math.hypot(b.x - a.x, b.z - a.z);
            const rate = minutesPerMetre(app.store.layout.markers, EDGES);
            toast(
              `${metres.toFixed(1)} m on the ground` +
                (rate
                  ? ` ≈ ${(metres * rate).toFixed(1)} game minutes at this village's own scale (the sim's edges)`
                  : ""),
              "info",
              9000,
            );
          },
        }),
    });
  const facePoint = () => {
    if (selectedItems().length === 0) return toast("Select what should turn first", "warn");
    askPoint({
      prompt: "Click the point they should face",
      done: (p) => arrange("Face a point", (items) => faceTowards(items, [p.x, p.z]), 1),
    });
  };

  const s = app.shortcuts;
  s.add({
    id: "tool-select",
    keys: ["Q"],
    label: "Select only (no gizmo)",
    group: "Transform",
    run: () => setMode("select"),
  });
  s.add({
    id: "tool-move",
    keys: ["W"],
    label: "Move",
    group: "Transform",
    run: () => setMode("move"),
  });
  s.add({
    id: "tool-rotate",
    keys: ["E"],
    label: "Turn",
    group: "Transform",
    run: () => setMode("rotate"),
  });
  s.add({
    id: "tool-scale",
    keys: ["R"],
    label: "Scale",
    group: "Transform",
    run: () => setMode("scale"),
  });
  s.add({
    id: "drop",
    keys: ["End"],
    label: "Drop to the ground",
    group: "Transform",
    run: () => drop(false),
  });
  s.add({
    id: "drop-slope",
    keys: ["Shift+End"],
    label: "Drop to the ground and tilt to its slope",
    group: "Transform",
    run: () => drop(true),
  });
  s.add({
    id: "measure",
    keys: ["M"],
    label: "Measuring tape: click two points",
    group: "Transform",
    run: measure,
  });
  s.add({
    id: "toggle-snap",
    keys: ["Shift+S"],
    label: "Snapping on or off (hold Ctrl to flip it while dragging)",
    group: "Transform",
    run: () => toggle("snap"),
  });

  function toggle(key: "snap" | "local" | "stayOnGround"): void {
    settings[key] = !settings[key];
    prefs.set(key === "stayOnGround" ? "stay-on-ground" : key, String(settings[key]));
    tool.attach();
    toolbar.update();
  }

  toolbar.addGroup(
    button("Select", s.title("tool-select"), () => setMode("select"), {
      on: () => tool.mode === "select",
    }),
    button("Move", s.title("tool-move"), () => setMode("move"), { on: () => tool.mode === "move" }),
    button("Turn", s.title("tool-rotate"), () => setMode("rotate"), {
      on: () => tool.mode === "rotate",
    }),
    button("Scale", s.title("tool-scale"), () => setMode("scale"), {
      on: () => tool.mode === "scale",
    }),
  );
  const steps = (
    values: readonly number[],
    current: number,
    unit: string,
    title: string,
    save: (v: number) => void,
  ) => {
    const select = h(
      "select",
      { class: "btn", title },
      ...values.map((v) => h("option", { text: `${v}${unit}`, attrs: { value: String(v) } })),
    );
    select.value = String(current);
    select.addEventListener("change", () => {
      save(Number(select.value));
      tool.attach();
    });
    return select;
  };
  const group = toolbar.addGroup(
    button("Snap", s.title("toggle-snap"), () => toggle("snap"), { on: () => settings.snap }),
    button("Local", "Gizmo axes follow the item (else the world's)", () => toggle("local"), {
      on: () => settings.local,
    }),
    button(
      "Each",
      "Turn and scale each thing about its own middle (else about the selection's middle)",
      () => {
        settings.pivot = settings.pivot === "each" ? "centre" : "each";
        prefs.set("pivot", settings.pivot);
        toolbar.update();
      },
      { on: () => settings.pivot === "each" },
    ),
    button(
      "On ground",
      "Keep things at their height above the ground while moving",
      () => toggle("stayOnGround"),
      {
        on: () => settings.stayOnGround,
      },
    ),
  );
  group.append(
    steps([0.25, 0.5, 1, 2], settings.grid, " m", "Grid step", (v) => {
      settings.grid = v;
      prefs.set("grid", String(v));
    }),
    steps([5, 15, 45, 90], settings.angle, "°", "Angle step", (v) => {
      settings.angle = v;
      prefs.set("angle", String(v));
    }),
  );
  const alignAxis = (axis: Axis) =>
    arrange(`Line up ${axis === "x" ? "north–south" : "east–west"}`, (items) => align(items, axis));
  const spread = (axis: Axis) => arrange("Space evenly", (items) => distribute(items, axis), 3);
  let jitterSeed = 1;
  toolbar.addGroup(
    button("Drop", s.title("drop"), () => drop(false)),
    button("Line up N–S", "Same east–west position for all (a north–south row)", () =>
      alignAxis("x"),
    ),
    button("Line up E–W", "Same north–south position for all (an east–west row)", () =>
      alignAxis("z"),
    ),
    button("Space E–W", "Even spacing east–west between the first and last", () => spread("x")),
    button("Space N–S", "Even spacing north–south between the first and last", () => spread("z")),
    button("Face…", "Turn every selected item to face a point you click", facePoint),
    button("Jitter", "Random turn and size, for natural trees and rocks", () =>
      arrange("Jitter", (items) => jitter(items, createRng(jitterSeed++)), 1),
    ),
    button("Tape", s.title("measure"), measure),
  );
  return tool;
}
