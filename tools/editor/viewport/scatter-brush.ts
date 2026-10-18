// Painting scatter layers (spec 220m). While the brush is on, a ring shows its size on the ground; holding the left
// button dabs as the cursor moves (and keeps dabbing while held still) on a working copy of the layer, shown at once.
// Letting go makes the stroke one command: the layer as it is now (and, for Bake, the new items).
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Plane } from "@babylonjs/core/Maths/math.plane";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateLines } from "@babylonjs/core/Meshes/Builders/linesBuilder";
import type { LinesMesh } from "@babylonjs/core/Meshes/linesMesh";
import type { LayoutItem, LayoutScatter } from "@game/map/layout";
import {
  DEFAULT_SCATTER,
  eraseDab,
  paintDab,
  seededRandom,
  type ScatterSettings,
  type ScatterTool,
  type ScatterWorld,
} from "../state/scatter";
import type { Viewport } from "./viewport";

export interface ScatterBrushHost {
  /** The layer being painted, or null (the panel asks for one first). */
  readonly layer: () => LayoutScatter | null;
  /** The model indexes in the layer to paint with. */
  readonly painting: () => readonly number[];
  /** The ground's height and where copies may not go, for a stroke. */
  readonly world: (settings: ScatterSettings) => ScatterWorld;
  readonly taken: () => Set<string>;
  readonly bake: (
    layer: LayoutScatter,
    x: number,
    z: number,
    r: number,
    taken: Set<string>,
  ) => {
    layer: LayoutScatter;
    items: LayoutItem[];
  };
  readonly preview: (layer: LayoutScatter, items: readonly LayoutItem[]) => void;
  readonly commit: (label: string, layer: LayoutScatter, items: readonly LayoutItem[]) => void;
}

const LABELS: Readonly<Record<ScatterTool, string>> = {
  paint: "Scatter",
  erase: "Erase scatter",
  bake: "Bake scatter into items",
};

/** Time between dabs while the button is held still. */
const DAB_MS = 70;

export class ScatterBrush {
  active = false;
  settings: ScatterSettings = DEFAULT_SCATTER;
  private ring: LinesMesh | null = null;
  private stroke: {
    layer: LayoutScatter;
    items: LayoutItem[];
    world: ScatterWorld;
    taken: Set<string>;
    random: () => number;
    x: number;
    y: number;
    last: number;
  } | null = null;
  private seed = 1;
  private readonly viewport: Viewport;
  private readonly host: ScatterBrushHost;

  constructor(viewport: Viewport, host: ScatterBrushHost) {
    this.viewport = viewport;
    this.host = host;
    const canvas = viewport.engine.getRenderingCanvas()!;
    canvas.addEventListener("pointerdown", (e) => this.down(e), { capture: true });
    canvas.addEventListener("pointermove", (e) => this.move(e), { capture: true });
    canvas.addEventListener("pointerup", (e) => this.up(e), { capture: true });
    canvas.addEventListener("pointerleave", () => this.hideRing());
    viewport.scene.onBeforeRenderObservable.add(() => {
      const s = this.stroke;
      if (s && this.settings.tool === "paint" && performance.now() - s.last > DAB_MS)
        this.dabAt(s.x, s.y);
    });
  }

  setActive(on: boolean): void {
    this.active = on;
    if (!on) this.hideRing();
  }

  /** The point on the ground under a canvas point (the ground's mesh, or the y = 0 plane without ground). */
  private groundPoint(x: number, y: number): Vector3 | null {
    const scene = this.viewport.scene;
    const pick = scene.pick(x, y, (m) => m.name === "nav:ground");
    if (pick?.hit && pick.pickedPoint) return pick.pickedPoint;
    const ray = scene.createPickingRay(x, y, null, scene.activeCamera);
    const t = ray.intersectsPlane(Plane.FromPositionAndNormal(Vector3.Zero(), Vector3.Up()));
    return t === null ? null : ray.origin.add(ray.direction.scale(t));
  }

  private down(e: PointerEvent): void {
    if (!this.active || e.button !== 0 || e.altKey) return;
    e.stopImmediatePropagation();
    const layer = this.host.layer();
    if (!layer) return;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    this.seed += 1;
    this.stroke = {
      layer,
      items: [],
      world: this.host.world(this.settings),
      taken: this.host.taken(),
      random: seededRandom(Date.now() + this.seed * 7919),
      x: e.offsetX,
      y: e.offsetY,
      last: 0,
    };
    this.dabAt(e.offsetX, e.offsetY);
  }

  private move(e: PointerEvent): void {
    if (!this.active) return;
    if (this.stroke) {
      e.stopImmediatePropagation();
      this.stroke.x = e.offsetX;
      this.stroke.y = e.offsetY;
      this.dabAt(e.offsetX, e.offsetY);
    }
    this.showRing(e.offsetX, e.offsetY);
  }

  private dabAt(x: number, y: number): void {
    const s = this.stroke;
    if (!s) return;
    s.last = performance.now();
    const p = this.groundPoint(x, y);
    if (!p) return;
    const { tool, size } = this.settings;
    let next: LayoutScatter;
    if (tool === "paint")
      next = paintDab(s.layer, p.x, p.z, this.settings, s.world, s.random, this.host.painting());
    else if (tool === "erase") next = eraseDab(s.layer, p.x, p.z, size);
    else {
      const baked = this.host.bake(s.layer, p.x, p.z, size, s.taken);
      next = baked.layer;
      s.items.push(...baked.items);
    }
    if (next === s.layer) return;
    s.layer = next;
    this.host.preview(next, s.items);
  }

  private up(e: PointerEvent): void {
    const s = this.stroke;
    if (!s) return;
    e.stopImmediatePropagation();
    this.stroke = null;
    if (s.layer === this.host.layer()) return;
    this.host.commit(LABELS[this.settings.tool], s.layer, s.items);
  }

  private showRing(x: number, y: number): void {
    const p = this.groundPoint(x, y);
    this.ring?.dispose();
    this.ring = null;
    if (!p) return;
    const points: Vector3[] = [];
    for (let k = 0; k <= 48; k += 1) {
      const a = (k / 48) * Math.PI * 2;
      points.push(
        new Vector3(
          p.x + Math.cos(a) * this.settings.size,
          p.y + 0.1,
          p.z + Math.sin(a) * this.settings.size,
        ),
      );
    }
    this.ring = CreateLines("editor-scatter-brush", { points }, this.viewport.scene);
    this.ring.color =
      this.settings.tool === "paint"
        ? new Color3(0.55, 1, 0.45)
        : this.settings.tool === "erase"
          ? new Color3(1, 0.45, 0.4)
          : new Color3(1, 0.85, 0.3);
    this.ring.isPickable = false;
    this.ring.renderingGroupId = 1;
  }

  private hideRing(): void {
    this.ring?.dispose();
    this.ring = null;
  }
}
