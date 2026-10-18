// Selecting in the viewport (spec 220f): a left click picks an item (Shift or ⌘ adds or removes it), a left drag that
// starts on empty ground draws a box and selects every item whose middle is inside it, and what is selected is drawn
// as gold boxes. Thin instances can't be highlighted one by one, so the boxes are lines built from each model's
// bounds and the item's matrix. Locked and editor-hidden items can't be picked here (the outliner still selects them).
import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Matrix, Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateLineSystem } from "@babylonjs/core/Meshes/Builders/linesBuilder";
import type { LinesMesh } from "@babylonjs/core/Meshes/linesMesh";
import type { CatalogEntry } from "@game/map/catalog";
import type { LayoutItem, LayoutMarker, MapLayout } from "@game/map/layout";
import { itemMatrix } from "@game/map/layout-scene";
import type { Viewport } from "./viewport";

export type SelectMode = "replace" | "toggle" | "add";

export interface SelectionHost {
  readonly layout: () => MapLayout;
  readonly catalog: () => ReadonlyMap<string, CatalogEntry>;
  readonly hidden: () => ReadonlySet<string>;
  readonly select: (ids: readonly string[], mode: SelectMode) => void;
  /** Whether a left press at this point should start something else (a gizmo drag, a tool); then selection waits. */
  readonly busy?: (e: PointerEvent) => boolean;
  /** A double-click on an item: go inside its group and select just it. */
  readonly enter?: (id: string) => void;
  /** What else is under a point when no item was hit (a path, water: 220l). */
  readonly pickOther?: (x: number, y: number) => string | null;
}

const GOLD = new Color4(0.95, 0.72, 0.25, 1);
const MARKER = new Color4(0.45, 0.85, 1, 1);
/** A press that moves less than this many pixels is a click. */
const DRAG_PIXELS = 4;

/** The 8 corners of a box. */
function corners(min: readonly number[], max: readonly number[]): Vector3[] {
  const out: Vector3[] = [];
  for (const x of [min[0]!, max[0]!])
    for (const y of [min[1]!, max[1]!])
      for (const z of [min[2]!, max[2]!]) out.push(new Vector3(x, y, z));
  return out;
}

/** The 12 edges of a box from its 8 corners (ordered as `corners` makes them). */
function edges(c: readonly Vector3[]): Vector3[][] {
  const pairs = [
    [0, 1],
    [2, 3],
    [4, 5],
    [6, 7],
    [0, 2],
    [1, 3],
    [4, 6],
    [5, 7],
    [0, 4],
    [1, 5],
    [2, 6],
    [3, 7],
  ];
  return pairs.map(([a, b]) => [c[a!]!, c[b!]!]);
}

/** An item's box in the world. */
export function itemBox(item: LayoutItem, entry: CatalogEntry | undefined): Vector3[] {
  const min = entry?.bounds.min ?? [-0.5, 0, -0.5];
  const max = entry?.bounds.max ?? [0.5, 1, 0.5];
  const m = itemMatrix(item);
  return corners(min, max).map((p) => Vector3.TransformCoordinates(p, m));
}

/** A marker's box in the world: zones and blockers by their size, points as a small post. */
export function markerBox(marker: LayoutMarker): Vector3[] {
  const [x, y, z] = marker.position;
  if (marker.kind === "zone" || marker.kind === "block") {
    const [w, h, d] = marker.size;
    const m = Matrix.RotationY((marker.yaw * Math.PI) / 180).multiply(Matrix.Translation(x, y, z));
    return corners([-w / 2, 0, -d / 2], [w / 2, h, d / 2]).map((p) =>
      Vector3.TransformCoordinates(p, m),
    );
  }
  return corners([x - 0.25, y, z - 0.25], [x + 0.25, y + 1.8, z + 0.25]);
}

export class SelectionView {
  private lines: LinesMesh | null = null;
  private readonly rect: HTMLDivElement;
  private press: { x: number; y: number; id: number; box: boolean; mode: SelectMode } | null = null;
  private readonly viewport: Viewport;
  private readonly host: SelectionHost;

  constructor(viewport: Viewport, host: SelectionHost) {
    this.viewport = viewport;
    this.host = host;
    const canvas = viewport.engine.getRenderingCanvas()!;
    this.rect = document.createElement("div");
    this.rect.setAttribute(
      "style",
      "position:absolute;border:1px solid #f2b840;background:rgba(242,184,64,0.12);pointer-events:none;display:none",
    );
    canvas.parentElement!.append(this.rect);
    canvas.addEventListener("pointerdown", (e) => this.down(e));
    canvas.addEventListener("pointermove", (e) => this.move(e));
    canvas.addEventListener("pointerup", (e) => this.up(e));
    canvas.addEventListener("dblclick", (e) => {
      const id = this.pickItem(e.offsetX, e.offsetY);
      if (id) this.host.enter?.(id);
    });
  }

  private down(e: PointerEvent): void {
    if (e.button !== 0 || e.altKey || this.host.busy?.(e)) return;
    const mode: SelectMode = e.shiftKey || e.metaKey || e.ctrlKey ? "toggle" : "replace";
    this.press = { x: e.offsetX, y: e.offsetY, id: e.pointerId, box: false, mode };
  }

  private move(e: PointerEvent): void {
    const p = this.press;
    if (!p || e.pointerId !== p.id) return;
    if (!p.box && Math.hypot(e.offsetX - p.x, e.offsetY - p.y) > DRAG_PIXELS) {
      // A drag that starts on an item is left for moving (220g); one on empty ground draws a box.
      if (this.pickItem(p.x, p.y)) {
        this.press = null;
        return;
      }
      p.box = true;
    }
    if (!p.box) return;
    const x = Math.min(p.x, e.offsetX);
    const y = Math.min(p.y, e.offsetY);
    this.rect.setAttribute(
      "style",
      `position:absolute;border:1px solid #f2b840;background:rgba(242,184,64,0.12);pointer-events:none;` +
        `left:${x}px;top:${y}px;width:${Math.abs(e.offsetX - p.x)}px;height:${Math.abs(e.offsetY - p.y)}px`,
    );
  }

  private up(e: PointerEvent): void {
    const p = this.press;
    if (!p || e.pointerId !== p.id) return;
    this.press = null;
    this.rect.style.display = "none";
    if (p.box) {
      const ids = this.inBox(p.x, p.y, e.offsetX, e.offsetY);
      this.host.select(ids, p.mode === "toggle" ? "add" : "replace");
      return;
    }
    const id =
      this.pickItem(e.offsetX, e.offsetY) ?? this.host.pickOther?.(e.offsetX, e.offsetY) ?? null;
    if (id) this.host.select([id], p.mode);
    else if (p.mode === "replace") this.host.select([], "replace");
  }

  /** The unlocked, shown item under a canvas point, or null. */
  pickItem(x: number, y: number): string | null {
    const built = this.viewport.layoutScene;
    if (!built) return null;
    const layout = this.host.layout();
    const locked = new Set(layout.items.filter((i) => i.locked).map((i) => i.id));
    const hidden = this.host.hidden();
    const pick = this.viewport.scene.pick(x, y, (mesh) => mesh.isPickable && mesh.isVisible);
    const id = pick ? built.itemAt(pick) : null;
    return id && !locked.has(id) && !hidden.has(id) ? id : null;
  }

  /** Items whose middle shows inside the rectangle between two canvas points. Time O(N). */
  private inBox(x0: number, y0: number, x1: number, y1: number): string[] {
    const scene = this.viewport.scene;
    const camera = scene.activeCamera;
    if (!camera) return [];
    const engine = this.viewport.engine;
    const canvas = engine.getRenderingCanvas()!;
    const w = engine.getRenderWidth();
    const h = engine.getRenderHeight();
    const toCss = canvas.clientWidth / w;
    const view = camera.viewport.toGlobal(w, h);
    const transform = scene.getTransformMatrix();
    const [left, right] = [Math.min(x0, x1), Math.max(x0, x1)];
    const [top, bottom] = [Math.min(y0, y1), Math.max(y0, y1)];
    const catalog = this.host.catalog();
    const hidden = this.host.hidden();
    const ids: string[] = [];
    for (const item of this.host.layout().items) {
      if (item.locked || hidden.has(item.id)) continue;
      const box = itemBox(item, catalog.get(item.model));
      const middle = Vector3.Center(box[0]!, box[7]!);
      const p = Vector3.Project(middle, Matrix.IdentityReadOnly, transform, view);
      if (p.z < 0 || p.z > 1) continue;
      const sx = p.x * toCss;
      const sy = p.y * toCss;
      if (sx >= left && sx <= right && sy >= top && sy <= bottom) ids.push(item.id);
    }
    return ids;
  }

  /** Draws the selection's boxes. Time O(S) for S selected. */
  show(selection: readonly string[]): void {
    this.lines?.dispose();
    this.lines = null;
    if (selection.length === 0) return;
    const layout = this.host.layout();
    const catalog = this.host.catalog();
    const items = new Map(layout.items.map((i) => [i.id, i]));
    const markers = new Map(layout.markers.map((m) => [m.id, m]));
    const lines: Vector3[][] = [];
    const colors: Color4[][] = [];
    for (const id of selection) {
      const item = items.get(id);
      const marker = markers.get(id);
      const box = item ? itemBox(item, catalog.get(item.model)) : marker ? markerBox(marker) : null;
      if (!box) continue;
      for (const edge of edges(box)) {
        lines.push(edge);
        colors.push(item ? [GOLD, GOLD] : [MARKER, MARKER]);
      }
    }
    if (lines.length === 0) return;
    this.lines = CreateLineSystem("editor-selection", { lines, colors }, this.viewport.scene);
    this.lines.isPickable = false;
    this.lines.renderingGroupId = 1;
  }

  /** The selection's bounds, to frame it. */
  bounds(selection: readonly string[]): { min: Vector3; max: Vector3 } | null {
    const layout = this.host.layout();
    const catalog = this.host.catalog();
    const items = new Map(layout.items.map((i) => [i.id, i]));
    const markers = new Map(layout.markers.map((m) => [m.id, m]));
    const min = new Vector3(Infinity, Infinity, Infinity);
    const max = new Vector3(-Infinity, -Infinity, -Infinity);
    for (const id of selection) {
      const item = items.get(id);
      const marker = markers.get(id);
      const box = item ? itemBox(item, catalog.get(item.model)) : marker ? markerBox(marker) : [];
      for (const p of box) {
        min.minimizeInPlace(p);
        max.maximizeInPlace(p);
      }
    }
    return Number.isFinite(min.x) ? { min, max } : null;
  }
}
