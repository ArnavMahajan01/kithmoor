// Drawing paths, rivers and ponds (spec 220l). Path / River / Pond start drawing: each click on the ground adds a
// point (they show at once), Backspace takes the last one off, Enter or a double-click finishes, Esc cancels. A
// selected path or water shows a handle on each point: drag one to move it. A click on the ground near a path or on
// water selects it (when no item was hit). The inspector edits the rest (style, width, linked locations, depth, …).
import { Ray } from "@babylonjs/core/Culling/ray";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateSphere } from "@babylonjs/core/Meshes/Builders/sphereBuilder";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import type { LayoutWater, MapLayout } from "@game/map/layout";
import { insidePolygon, polylineDistance } from "@game/map/terrain-features";
import type { EditorApp } from "../app";
import { freshId, takenIds } from "../state/clipboard";
import { toast } from "./dom";
import { button, type Toolbar } from "./toolbar";

type DrawKind = "path" | "river" | "pond";
type Point = [number, number];

const round = (n: number) => Math.round(n * 100) / 100;

export interface FeatureTools {
  /** The path or water under a canvas point, for selection when no item was hit. */
  pick(x: number, y: number): string | null;
  readonly drawing: boolean;
}

export function setupFeatureTools(app: EditorApp, toolbar: Toolbar): FeatureTools {
  const viewport = app.viewport;
  const canvas = viewport.engine.getRenderingCanvas()!;
  let draw: { kind: DrawKind; points: Point[] } | null = null;
  let handles: Mesh[] = [];
  let drag: { id: string; index: number; pointer: number } | null = null;
  const handleMaterial = new StandardMaterial("editor-handle", viewport.scene);
  handleMaterial.emissiveColor = new Color3(1, 0.8, 0.25);
  handleMaterial.disableLighting = true;

  const groundAt = (x: number, y: number): Point | null => {
    const pick = viewport.scene.pick(x, y, (m) => m.name.startsWith("nav:"));
    return pick?.hit && pick.pickedPoint
      ? [round(pick.pickedPoint.x), round(pick.pickedPoint.z)]
      : null;
  };
  /** The shown ground's height under a point (0 without ground). */
  const heightAt = (x: number, z: number) => {
    const hit = viewport.scene.pickWithRay(
      new Ray(new Vector3(x, 500, z), new Vector3(0, -1, 0), 1000),
      (m) => m.name.startsWith("nav:"),
    );
    return hit?.pickedPoint?.y ?? 0;
  };

  /** The layout with the shape being drawn added, for showing it as it grows. */
  function withDraft(layout: MapLayout): MapLayout {
    if (!draw || draw.points.length < 2) return layout;
    if (draw.kind === "path")
      return {
        ...layout,
        paths: [...layout.paths, { id: "__draft__", style: "dirt", width: 2, points: draw.points }],
      };
    const level = round(heightAt(draw.points[0]![0], draw.points[0]![1]) - 0.3);
    const water: LayoutWater =
      draw.kind === "river"
        ? { id: "__draft__", kind: "river", width: 5, depth: 0.8, level, points: draw.points }
        : { id: "__draft__", kind: "pond", depth: 0.8, level, points: draw.points };
    return { ...layout, water: [...layout.water, water] };
  }

  function start(kind: DrawKind): void {
    if (!app.store.layout.ground)
      return toast(
        "Paths and water need ground: turn on Ground (B) and add it first",
        "warn",
        6000,
      );
    draw = { kind, points: [] };
    canvas.style.cursor = "crosshair";
    const hint = document.getElementById("viewport-hint");
    if (hint)
      hint.textContent = `Drawing a ${kind}: click points · Backspace undoes a point · Enter or double-click finishes · Esc cancels`;
    toolbar.update();
  }

  function finish(): void {
    const d = draw;
    // The shape as drawn, read before drawing stops.
    const draft = withDraft(app.store.layout);
    draw = null;
    canvas.style.cursor = "";
    app.refresh();
    if (!d) return;
    const min = d.kind === "pond" ? 3 : 2;
    if (d.points.length < min) {
      viewport.previewFeatures(app.store.layout);
      return toast(`A ${d.kind} needs at least ${min} points`, "warn");
    }
    const id = freshId(d.kind === "path" ? "path" : d.kind, takenIds(app.store.layout));
    if (d.kind === "path") {
      const path = { ...draft.paths.at(-1)!, id };
      app.edit("Draw a path", { paths: [path] });
    } else {
      const water = { ...draft.water.at(-1)!, id };
      app.edit(d.kind === "river" ? "Draw a river" : "Draw a pond", { water: [water] });
    }
    app.select([id], "replace");
    toolbar.update();
  }

  function cancel(): void {
    draw = null;
    canvas.style.cursor = "";
    viewport.previewFeatures(app.store.layout);
    app.refresh();
    toolbar.update();
  }

  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0 || e.altKey) return;
      if (draw) {
        e.stopImmediatePropagation();
        const p = groundAt(e.offsetX, e.offsetY);
        if (!p) return;
        draw.points.push(p);
        viewport.previewFeatures(withDraft(app.store.layout));
        return;
      }
      // A handle on the selected path or water?
      const pick = viewport.scene.pick(e.offsetX, e.offsetY, (m) =>
        m.name.startsWith("editor-handle:"),
      );
      if (pick?.hit && pick.pickedMesh) {
        e.stopImmediatePropagation();
        const [, id = "", index = "0"] = pick.pickedMesh.name.split(":");
        drag = { id, index: Number(index), pointer: e.pointerId };
        canvas.setPointerCapture(e.pointerId);
      }
    },
    { capture: true },
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (!drag || e.pointerId !== drag.pointer) return;
      e.stopImmediatePropagation();
      const p = groundAt(e.offsetX, e.offsetY);
      if (!p) return;
      viewport.previewFeatures(moved(app.store.layout, drag.id, drag.index, p));
      showHandles(moved(app.store.layout, drag.id, drag.index, p));
    },
    { capture: true },
  );
  canvas.addEventListener(
    "pointerup",
    (e) => {
      if (!drag || e.pointerId !== drag.pointer) return;
      e.stopImmediatePropagation();
      const d = drag;
      drag = null;
      const p = groundAt(e.offsetX, e.offsetY);
      if (!p) return viewport.previewFeatures(app.store.layout);
      const next = moved(app.store.layout, d.id, d.index, p);
      const path = next.paths.find((x) => x.id === d.id);
      const water = next.water.find((x) => x.id === d.id);
      app.edit("Move a point", {
        ...(path ? { paths: [path] } : {}),
        ...(water ? { water: [water] } : {}),
      });
    },
    { capture: true },
  );
  canvas.addEventListener("dblclick", () => {
    if (draw) {
      // The double-click's second click added a point twice; drop the copy.
      const pts = draw.points;
      if (pts.length >= 2 && pts.at(-1)![0] === pts.at(-2)![0] && pts.at(-1)![1] === pts.at(-2)![1])
        pts.pop();
      finish();
    }
  });
  window.addEventListener(
    "keydown",
    (e) => {
      if (!draw) return;
      if (e.key === "Enter") finish();
      else if (e.key === "Escape") cancel();
      else if (e.key === "Backspace") {
        draw.points.pop();
        viewport.previewFeatures(withDraft(app.store.layout));
      } else return;
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    { capture: true },
  );

  /** The layout with one point of a path or water moved. */
  function moved(layout: MapLayout, id: string, index: number, p: Point): MapLayout {
    const move = (points: readonly Point[]) => points.map((q, i) => (i === index ? p : q));
    return {
      ...layout,
      paths: layout.paths.map((x) => (x.id === id ? { ...x, points: move(x.points) } : x)),
      water: layout.water.map((x) => (x.id === id ? { ...x, points: move(x.points) } : x)),
    };
  }

  function showHandles(layout: MapLayout): void {
    for (const h of handles) h.dispose();
    handles = [];
    const ids = new Set(app.store.selection);
    for (const feature of [...layout.paths, ...layout.water]) {
      if (!ids.has(feature.id)) continue;
      feature.points.forEach(([x, z], i) => {
        const ball = CreateSphere(
          `editor-handle:${feature.id}:${i}`,
          { diameter: 0.7, segments: 8 },
          viewport.scene,
        );
        ball.position.set(x, heightAt(x, z) + 0.35, z);
        ball.material = handleMaterial;
        ball.renderingGroupId = 1;
        handles.push(ball);
      });
    }
  }
  app.onRefresh(() => {
    if (!drag) showHandles(app.store.layout);
  });

  const s = app.shortcuts;
  s.add({
    id: "draw-path",
    keys: ["P"],
    label: "Draw a path",
    group: "Paths & water",
    run: () => start("path"),
  });
  toolbar.addGroup(
    button("Path", s.title("draw-path"), () => start("path"), { on: () => draw?.kind === "path" }),
    button("River", "Draw a river: click points along it", () => start("river"), {
      on: () => draw?.kind === "river",
    }),
    button("Pond", "Draw a pond: click its outline", () => start("pond"), {
      on: () => draw?.kind === "pond",
    }),
  );

  return {
    get drawing() {
      return draw !== null;
    },
    pick(x, y) {
      const p = groundAt(x, y);
      if (!p) return null;
      const layout = app.store.layout;
      for (const w of layout.water) {
        if (
          w.kind === "pond"
            ? insidePolygon(p[0], p[1], w.points)
            : polylineDistance(p[0], p[1], w.points) <= (w.width ?? 4) / 2
        )
          return w.id;
      }
      for (const path of layout.paths)
        if (polylineDistance(p[0], p[1], path.points) <= path.width / 2) return path.id;
      return null;
    },
  };
}
