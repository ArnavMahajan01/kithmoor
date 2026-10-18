// Ground brushes (spec 220k): pure maths on a layout's ground data, changed in place, one dab at a time. Each dab
// returns the rectangle of grid points it changed, which a stroke grows and finally stores for undo.
import { gridDepth, gridWidth, type GroundData, type GroundRegion } from "@game/map/ground";
import type { LayoutGround } from "@game/map/layout";

export type ShapeTool = "raise" | "lower" | "smooth" | "flatten" | "noise";
export type BrushTool = ShapeTool | "paint" | "erase";

export interface BrushSettings {
  readonly tool: BrushTool;
  /** Radius in metres. */
  readonly size: number;
  /** 0–1: how much one dab does. */
  readonly strength: number;
  /** For paint: which layer (index into the ground's layers). */
  readonly layer: number;
  /** For flatten: the height to flatten to. */
  readonly target: number;
}

/** How much a dab acts at a distance from its middle: 1 there, easing to 0 at the edge. */
export function falloff(distance: number, radius: number): number {
  if (distance >= radius) return 0;
  const t = 1 - distance / radius;
  return t * t * (3 - 2 * t);
}

/** The grid points within a dab, clipped to the ground. */
export function dabRegion(
  g: LayoutGround,
  x: number,
  z: number,
  radius: number,
): GroundRegion | null {
  const i0 = Math.max(0, Math.floor((x - radius - g.origin[0]) / g.cell));
  const i1 = Math.min(g.cells[0], Math.ceil((x + radius - g.origin[0]) / g.cell));
  const j0 = Math.max(0, Math.floor((z - radius - g.origin[1]) / g.cell));
  const j1 = Math.min(g.cells[1], Math.ceil((z + radius - g.origin[1]) / g.cell));
  return i0 > i1 || j0 > j1 ? null : { i0, j0, i1, j1 };
}

export function unionRegion(a: GroundRegion | null, b: GroundRegion | null): GroundRegion | null {
  if (!a) return b;
  if (!b) return a;
  return {
    i0: Math.min(a.i0, b.i0),
    j0: Math.min(a.j0, b.j0),
    i1: Math.max(a.i1, b.i1),
    j1: Math.max(a.j1, b.j1),
  };
}

/** A stable noise value in [-1, 1] for a grid point. */
function noise(i: number, j: number): number {
  let h = (i * 2654435761 + j * 2246822519) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0;
  return ((h ^ (h >>> 16)) / 0xffffffff) * 2 - 1;
}

/** Most a single raise or lower dab moves the ground, in metres, at full strength. */
const MAX_LIFT = 0.25;

/**
 * Applies one dab at (x, z), changing `data` in place. Returns the rectangle it changed, or null if it was off the
 * ground. Time O(R²/cell²) for radius R.
 */
export function dab(
  g: LayoutGround,
  data: GroundData,
  x: number,
  z: number,
  s: BrushSettings,
): GroundRegion | null {
  const region = dabRegion(g, x, z, s.size);
  if (!region) return null;
  const w = gridWidth(g);
  const d = gridDepth(g);
  const layers = g.layers.length;
  const h = data.heights;
  // Smoothing reads the heights as they were before this dab, so the result doesn't depend on the loop order.
  const before = s.tool === "smooth" ? h.slice() : h;
  for (let j = region.j0; j <= region.j1; j += 1) {
    for (let i = region.i0; i <= region.i1; i += 1) {
      const px = g.origin[0] + i * g.cell;
      const pz = g.origin[1] + j * g.cell;
      const f = falloff(Math.hypot(px - x, pz - z), s.size) * s.strength;
      if (f <= 0) continue;
      const p = j * w + i;
      switch (s.tool) {
        case "raise":
          h[p] = h[p]! + f * MAX_LIFT;
          break;
        case "lower":
          h[p] = h[p]! - f * MAX_LIFT;
          break;
        case "flatten":
          h[p] = h[p]! + (s.target - h[p]!) * Math.min(1, f);
          break;
        case "noise":
          h[p] = h[p]! + noise(i, j) * f * MAX_LIFT * 0.5;
          break;
        case "smooth": {
          let sum = 0;
          let n = 0;
          for (const [di, dj] of [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
          ] as const) {
            const ni = i + di;
            const nj = j + dj;
            if (ni < 0 || nj < 0 || ni >= w || nj >= d) continue;
            sum += before[nj * w + ni]!;
            n += 1;
          }
          if (n) h[p] = before[p]! + (sum / n - before[p]!) * Math.min(1, f);
          break;
        }
        case "paint":
        case "erase": {
          const layer = s.tool === "erase" ? 0 : s.layer;
          paintPoint(data.paint, p * layers, layers, layer, f);
          break;
        }
      }
    }
  }
  return region;
}

/**
 * Moves one point's weights towards a layer by `amount` (0–1), keeping the weights adding up to 255. O(L).
 */
export function paintPoint(
  paint: Uint8Array,
  at: number,
  layers: number,
  layer: number,
  amount: number,
): void {
  const current = paint[at + layer]!;
  const target = Math.min(255, Math.round(current + (255 - current) * Math.min(1, amount)));
  let others = 0;
  for (let l = 0; l < layers; l += 1) if (l !== layer) others += paint[at + l]!;
  const room = 255 - target;
  let given = 0;
  for (let l = 0; l < layers; l += 1) {
    if (l === layer) continue;
    const v = others > 0 ? Math.floor((paint[at + l]! * room) / others) : 0;
    paint[at + l] = v;
    given += v;
  }
  // Rounding leftovers go to the painted layer, so the point always adds up to 255.
  paint[at + layer] = 255 - given;
}

/** A copy of a rectangle of the data, for undo. */
export function copyRegion(
  g: LayoutGround,
  data: GroundData,
  r: GroundRegion,
): { heights: Float32Array; paint: Uint8Array } {
  const w = gridWidth(g);
  const layers = g.layers.length;
  const cols = r.i1 - r.i0 + 1;
  const rows = r.j1 - r.j0 + 1;
  const heights = new Float32Array(cols * rows);
  const paint = new Uint8Array(cols * rows * layers);
  for (let j = 0; j < rows; j += 1) {
    const from = (r.j0 + j) * w + r.i0;
    heights.set(data.heights.subarray(from, from + cols), j * cols);
    paint.set(data.paint.subarray(from * layers, (from + cols) * layers), j * cols * layers);
  }
  return { heights, paint };
}

/** Writes a rectangle copy back into the data. */
export function pasteRegion(
  g: LayoutGround,
  data: GroundData,
  r: GroundRegion,
  copy: { heights: Float32Array; paint: Uint8Array },
): void {
  const w = gridWidth(g);
  const layers = g.layers.length;
  const cols = r.i1 - r.i0 + 1;
  const rows = r.j1 - r.j0 + 1;
  for (let j = 0; j < rows; j += 1) {
    const to = (r.j0 + j) * w + r.i0;
    data.heights.set(copy.heights.subarray(j * cols, (j + 1) * cols), to);
    data.paint.set(copy.paint.subarray(j * cols * layers, (j + 1) * cols * layers), to * layers);
  }
}
