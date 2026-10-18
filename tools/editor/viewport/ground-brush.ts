// Shaping and painting the ground (spec 220k). While the brush is on, a ring shows its size on the ground; holding the
// left button dabs as the cursor moves (and keeps dabbing while held still), changing the store's ground data in place
// and showing it at once. Letting go makes the stroke one command: the rectangle it changed, as it was and as it is,
// plus every item and scattered copy standing on that ground that follows it (kept at its height above the ground). Shift+click with
// Flatten picks the height to flatten to.
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateLines } from "@babylonjs/core/Meshes/Builders/linesBuilder";
import type { LinesMesh } from "@babylonjs/core/Meshes/linesMesh";
import { groundHeightAt, type GroundData, type GroundRegion } from "@game/map/ground";
import type { LayoutItem, LayoutScatter, MapLayout } from "@game/map/layout";
import { copyRegion, dab, unionRegion, type BrushSettings, type BrushTool } from "../state/brush";
import { followGround } from "../state/scatter";
import type { Viewport } from "./viewport";

export interface GroundBrushHost {
  readonly layout: () => MapLayout;
  readonly ground: () => GroundData | null;
  readonly commit: (
    label: string,
    region: GroundRegion,
    before: { heights: Float32Array; paint: Uint8Array },
    after: { heights: Float32Array; paint: Uint8Array },
    items: readonly LayoutItem[],
    scatter: readonly LayoutScatter[],
  ) => void;
  readonly changed: () => void;
}

const LABELS: Readonly<Record<BrushTool, string>> = {
  raise: "Raise ground",
  lower: "Lower ground",
  smooth: "Smooth ground",
  flatten: "Flatten ground",
  noise: "Roughen ground",
  paint: "Paint ground",
  erase: "Erase paint",
};

/** Time between dabs while the button is held still. */
const DAB_MS = 60;

export class GroundBrush {
  active = false;
  settings: BrushSettings = { tool: "raise", size: 3, strength: 0.5, layer: 4, target: 0 };
  private ring: LinesMesh | null = null;
  private stroke: {
    start: GroundData;
    region: GroundRegion | null;
    x: number;
    y: number;
    last: number;
  } | null = null;
  private readonly viewport: Viewport;
  private readonly host: GroundBrushHost;

  constructor(viewport: Viewport, host: GroundBrushHost) {
    this.viewport = viewport;
    this.host = host;
    const canvas = viewport.engine.getRenderingCanvas()!;
    canvas.addEventListener("pointerdown", (e) => this.down(e), { capture: true });
    canvas.addEventListener("pointermove", (e) => this.move(e), { capture: true });
    canvas.addEventListener("pointerup", (e) => this.up(e), { capture: true });
    canvas.addEventListener("pointerleave", () => this.hideRing());
    viewport.scene.onBeforeRenderObservable.add(() => {
      const s = this.stroke;
      if (s && performance.now() - s.last > DAB_MS) this.dabAt(s.x, s.y);
    });
  }

  setActive(on: boolean): void {
    this.active = on;
    if (!on) this.hideRing();
  }

  /** The point on the ground under a canvas point, or null. */
  private groundPoint(x: number, y: number): Vector3 | null {
    const pick = this.viewport.scene.pick(x, y, (m) => m.name === "nav:ground");
    return pick?.hit && pick.pickedPoint ? pick.pickedPoint : null;
  }

  private down(e: PointerEvent): void {
    if (!this.active || e.button !== 0 || e.altKey) return;
    e.stopImmediatePropagation();
    const data = this.host.ground();
    const g = this.host.layout().ground;
    const p = this.groundPoint(e.offsetX, e.offsetY);
    if (!data || !g || !p) return;
    if (this.settings.tool === "flatten" && e.shiftKey) {
      this.settings = {
        ...this.settings,
        target: Math.round(groundHeightAt(g, data, p.x, p.z) * 100) / 100,
      };
      this.host.changed();
      return;
    }
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    this.stroke = {
      start: { heights: data.heights.slice(), paint: data.paint.slice() },
      region: null,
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
    const data = this.host.ground();
    const layout = this.host.layout();
    const g = layout.ground;
    if (!s || !data || !g) return;
    s.last = performance.now();
    const p = this.groundPoint(x, y);
    if (!p) return;
    const region = dab(g, data, p.x, p.z, this.settings);
    if (!region) return;
    s.region = unionRegion(s.region, region);
    this.viewport.previewGround(layout, data, region);
  }

  private up(e: PointerEvent): void {
    const s = this.stroke;
    if (!s) return;
    e.stopImmediatePropagation();
    this.stroke = null;
    const data = this.host.ground();
    const layout = this.host.layout();
    const g = layout.ground;
    if (!data || !g || !s.region) return;
    const r = s.region;
    // Items on the changed ground keep their height above it.
    const x0 = g.origin[0] + r.i0 * g.cell;
    const x1 = g.origin[0] + r.i1 * g.cell;
    const z0 = g.origin[1] + r.j0 * g.cell;
    const z1 = g.origin[1] + r.j1 * g.cell;
    const items = layout.items
      .filter(
        (i) =>
          i.followGround &&
          i.position[0] >= x0 &&
          i.position[0] <= x1 &&
          i.position[2] >= z0 &&
          i.position[2] <= z1,
      )
      .flatMap((i) => {
        const [x, y, z] = i.position;
        const lift = y - groundHeightAt(g, s.start, x, z);
        const now = Math.round((groundHeightAt(g, data, x, z) + lift) * 1000) / 1000;
        return now === y ? [] : [{ ...i, position: [x, now, z] as [number, number, number] }];
      });
    this.host.commit(
      LABELS[this.settings.tool],
      r,
      copyRegion(g, s.start, r),
      copyRegion(g, data, r),
      items,
      // Scattered copies keep their height above the ground too (220m).
      followGround(layout.scatter, layout, s.start, data, r),
    );
  }

  private showRing(x: number, y: number): void {
    const data = this.host.ground();
    const g = this.host.layout().ground;
    const p = this.groundPoint(x, y);
    this.ring?.dispose();
    this.ring = null;
    if (!p || !data || !g) return;
    const points: Vector3[] = [];
    for (let k = 0; k <= 48; k += 1) {
      const a = (k / 48) * Math.PI * 2;
      const px = p.x + Math.cos(a) * this.settings.size;
      const pz = p.z + Math.sin(a) * this.settings.size;
      points.push(new Vector3(px, groundHeightAt(g, data, px, pz) + 0.08, pz));
    }
    this.ring = CreateLines("editor-brush", { points }, this.viewport.scene);
    this.ring.color =
      this.settings.tool === "paint" || this.settings.tool === "erase"
        ? new Color3(0.4, 0.9, 1)
        : new Color3(1, 0.85, 0.3);
    this.ring.isPickable = false;
    this.ring.renderingGroupId = 1;
  }

  private hideRing(): void {
    this.ring?.dispose();
    this.ring = null;
  }
}
