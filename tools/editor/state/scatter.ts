// The scatter brush's sums (spec 220m), kept free of the page so they can be tested. A layer holds many copies of a
// few models compactly (six numbers each: model index, x, y, z, yaw, scale). Painting fills the brush's disc towards a
// density, in clumps (a noise mask) and never closer than a spacing, keeping away from buildings, paths and water.
// Erasing takes copies out of the disc. Baking turns the copies in the disc into ordinary items, to fine-tune one tree;
// absorbing turns items back into copies.
import type { CatalogEntry } from "@game/map/catalog";
import { footprint } from "@game/map/catalog";
import { groundHeightAt, type GroundData, type GroundRegion } from "@game/map/ground";
import {
  SCATTER_STRIDE,
  type LayoutItem,
  type LayoutScatter,
  type MapLayout,
} from "@game/map/layout";
import { BANK, insidePolygon, polylineDistance } from "@game/map/terrain-features";
import { freshId } from "./clipboard";

export type ScatterTool = "paint" | "erase" | "bake";

export interface ScatterSettings {
  readonly tool: ScatterTool;
  /** The brush's radius, in metres. */
  readonly size: number;
  /** Copies per square metre the painting fills towards. */
  readonly density: number;
  /** Each copy's size is picked between these. */
  readonly scaleMin: number;
  readonly scaleMax: number;
  /** No two copies closer than this, in metres. */
  readonly spacing: number;
  /** How far from buildings, paths and water copies stay, in metres. */
  readonly keepAway: number;
  /** 0: spread evenly; 1: in tight patches with gaps between. */
  readonly clumping: number;
}

export const DEFAULT_SCATTER: ScatterSettings = {
  tool: "paint",
  size: 4,
  density: 0.6,
  scaleMin: 0.8,
  scaleMax: 1.2,
  spacing: 0.6,
  keepAway: 0.5,
  clumping: 0.6,
};

/** What the brush needs to know about the world: the ground's height and where copies may not go. */
export interface ScatterWorld {
  readonly heightAt: (x: number, z: number) => number;
  readonly blocked: (x: number, z: number) => boolean;
}

const round = (n: number, places: number) => {
  const f = 10 ** places;
  return Math.round(n * f) / f;
};

/** A stable pseudo-random number in [0, 1) for a lattice point. */
function hash(i: number, j: number, seed: number): number {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(seed, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 0x100000000;
}

/** Smooth value noise in [0, 1], with features about `scale` metres across. */
export function valueNoise(x: number, z: number, scale = 6, seed = 1): number {
  const fx = x / scale;
  const fz = z / scale;
  const i = Math.floor(fx);
  const j = Math.floor(fz);
  const s = (t: number) => t * t * (3 - 2 * t);
  const u = s(fx - i);
  const v = s(fz - j);
  const a = hash(i, j, seed) + (hash(i + 1, j, seed) - hash(i, j, seed)) * u;
  const b = hash(i, j + 1, seed) + (hash(i + 1, j + 1, seed) - hash(i, j + 1, seed)) * u;
  return a + (b - a) * v;
}

/** How likely a copy is at a point, 0–1: even with no clumping; patches with gaps at full clumping. */
export function clumpMask(x: number, z: number, clumping: number): number {
  const n = valueNoise(x, z, 6, 7) * 0.7 + valueNoise(x, z, 2.2, 11) * 0.3;
  const patch = Math.max(0, Math.min(1, (n - 0.42) / 0.2));
  return 1 - clumping + clumping * patch;
}

/** A small seeded random source (the same seed gives the same copies). */
export function seededRandom(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

/** Copies near a point, as a grid of cells `cell` metres across, for spacing checks. */
class Neighbours {
  private readonly cells = new Map<string, [number, number][]>();
  private readonly cell: number;

  constructor(cell: number) {
    this.cell = Math.max(0.1, cell);
  }

  add(x: number, z: number): void {
    const key = `${Math.floor(x / this.cell)},${Math.floor(z / this.cell)}`;
    const list = this.cells.get(key);
    if (list) list.push([x, z]);
    else this.cells.set(key, [[x, z]]);
  }

  /** Whether any copy is closer than `d` (d ≤ the cell size). */
  near(x: number, z: number, d: number): boolean {
    const ci = Math.floor(x / this.cell);
    const cj = Math.floor(z / this.cell);
    for (let i = ci - 1; i <= ci + 1; i += 1)
      for (let j = cj - 1; j <= cj + 1; j += 1)
        for (const [px, pz] of this.cells.get(`${i},${j}`) ?? [])
          if ((px - x) ** 2 + (pz - z) ** 2 < d * d) return true;
    return false;
  }
}

/** How many copies a layer has. */
export const copyCount = (layer: LayoutScatter) => layer.instances.length / SCATTER_STRIDE;

/**
 * One dab of painting: adds copies of the `use` models (indexes into the layer's models; all of them by default)
 * inside the disc until it nears the density (a third of what's missing per dab, so holding the brush fills it in
 * gradually). Returns the layer unchanged if nothing was added. Time O(N + K) for N copies in the layer and K tries.
 */
export function paintDab(
  layer: LayoutScatter,
  cx: number,
  cz: number,
  settings: ScatterSettings,
  world: ScatterWorld,
  random: () => number,
  use: readonly number[] = layer.models.map((_, i) => i),
): LayoutScatter {
  const r = settings.size;
  const a = layer.instances;
  const near = new Neighbours(Math.max(settings.spacing, 0.1));
  let inside = 0;
  for (let o = 0; o < a.length; o += SCATTER_STRIDE) {
    const x = a[o + 1]!;
    const z = a[o + 3]!;
    if (Math.abs(x - cx) > r + settings.spacing || Math.abs(z - cz) > r + settings.spacing)
      continue;
    near.add(x, z);
    if ((x - cx) ** 2 + (z - cz) ** 2 <= r * r) inside += 1;
  }
  const target = settings.density * Math.PI * r * r;
  const wanted = Math.ceil(Math.max(0, target - inside) / 3);
  if (wanted === 0 || use.length === 0) return layer;
  const added: number[] = [];
  for (let tries = 0; tries < wanted * 6 && added.length / SCATTER_STRIDE < wanted; tries += 1) {
    const angle = random() * Math.PI * 2;
    const dist = Math.sqrt(random()) * r;
    const x = round(cx + Math.cos(angle) * dist, 2);
    const z = round(cz + Math.sin(angle) * dist, 2);
    if (random() > clumpMask(x, z, settings.clumping)) continue;
    if (near.near(x, z, settings.spacing) || world.blocked(x, z)) continue;
    near.add(x, z);
    const scale = settings.scaleMin + random() * Math.max(0, settings.scaleMax - settings.scaleMin);
    added.push(
      use[Math.floor(random() * use.length)]!,
      x,
      round(world.heightAt(x, z), 3),
      z,
      Math.floor(random() * 360),
      round(scale, 2),
    );
  }
  return added.length === 0 ? layer : { ...layer, instances: [...a, ...added] };
}

/** Indexes (copy numbers) of the copies inside a disc. O(N). */
function copiesIn(layer: LayoutScatter, cx: number, cz: number, r: number): Set<number> {
  const found = new Set<number>();
  const a = layer.instances;
  for (let n = 0; n * SCATTER_STRIDE < a.length; n += 1) {
    const o = n * SCATTER_STRIDE;
    if ((a[o + 1]! - cx) ** 2 + (a[o + 3]! - cz) ** 2 <= r * r) found.add(n);
  }
  return found;
}

/** The layer without some copies. O(N). */
function without(layer: LayoutScatter, gone: ReadonlySet<number>): LayoutScatter {
  if (gone.size === 0) return layer;
  const kept: number[] = [];
  const a = layer.instances;
  for (let n = 0; n * SCATTER_STRIDE < a.length; n += 1)
    if (!gone.has(n)) kept.push(...a.slice(n * SCATTER_STRIDE, (n + 1) * SCATTER_STRIDE));
  return { ...layer, instances: kept };
}

/** One dab of erasing: every copy inside the disc goes. O(N). */
export function eraseDab(layer: LayoutScatter, cx: number, cz: number, r: number): LayoutScatter {
  return without(layer, copiesIn(layer, cx, cz, r));
}

/**
 * Bakes the copies inside a disc into ordinary items (ids `<model>-<n>`, standing on the ground, casting shadows unless
 * they are plants). Returns the layer without them and the new items. O(N).
 */
export function bake(
  layer: LayoutScatter,
  cx: number,
  cz: number,
  r: number,
  taken: Set<string>,
  catalog: ReadonlyMap<string, CatalogEntry>,
): { layer: LayoutScatter; items: LayoutItem[] } {
  const found = copiesIn(layer, cx, cz, r);
  const a = layer.instances;
  const items = [...found].map((n): LayoutItem => {
    const o = n * SCATTER_STRIDE;
    const model = layer.models[a[o]!]!;
    const s = a[o + 5]!;
    return {
      id: freshId(model, taken),
      model,
      position: [a[o + 1]!, a[o + 2]!, a[o + 3]!],
      yaw: a[o + 4]!,
      pitch: 0,
      roll: 0,
      scale: [s, s, s],
      hidden: false,
      locked: false,
      castShadow: catalog.get(model)?.category !== "plant",
      followGround: true,
    };
  });
  return { layer: without(layer, found), items };
}

/**
 * Absorbs items into a layer as copies (their model joins the layer if it isn't in it). Only items standing upright
 * with an even scale, shown and in no group (a building's pieces stay items) can be copies; the rest are left out and
 * returned. O(N + K).
 */
export function absorb(
  layer: LayoutScatter,
  items: readonly LayoutItem[],
): { layer: LayoutScatter; absorbed: string[]; skipped: string[] } {
  const models = [...layer.models];
  const added: number[] = [];
  const absorbed: string[] = [];
  const skipped: string[] = [];
  for (const item of items) {
    const [sx, sy, sz] = item.scale;
    if (
      item.pitch !== 0 ||
      item.roll !== 0 ||
      sx !== sy ||
      sy !== sz ||
      item.hidden ||
      item.group !== undefined
    ) {
      skipped.push(item.id);
      continue;
    }
    let m = models.indexOf(item.model);
    if (m < 0) m = models.push(item.model) - 1;
    added.push(m, item.position[0], item.position[1], item.position[2], item.yaw, sx);
    absorbed.push(item.id);
  }
  return {
    layer:
      absorbed.length === 0
        ? layer
        : { ...layer, models, instances: [...layer.instances, ...added] },
    absorbed,
    skipped,
  };
}

/**
 * Where copies may not go: off the ground, inside a building (or a building piece) or within `keepAway` of one, on a
 * path or within `keepAway` of it, or in or near water. Built once per stroke; each test is O(B + S) for B buildings
 * and S path and water segments.
 */
export function blockedBy(
  layout: MapLayout,
  catalog: ReadonlyMap<string, CatalogEntry>,
  keepAway: number,
): (x: number, z: number) => boolean {
  const g = layout.ground;
  const buildings = layout.items.flatMap((item) => {
    const entry = catalog.get(item.model);
    if (!entry || (entry.category !== "building" && entry.category !== "building-piece")) return [];
    const { width, depth } = footprint(entry);
    const [sx, , sz] = item.scale;
    // The footprint's middle, turned with the item (yaw turns clockwise seen from above).
    const yaw = (item.yaw * Math.PI) / 180;
    const mx = ((entry.bounds.min[0] + entry.bounds.max[0]) / 2) * sx;
    const mz = ((entry.bounds.min[2] + entry.bounds.max[2]) / 2) * sz;
    return [
      {
        x: item.position[0] + mx * Math.cos(yaw) + mz * Math.sin(yaw),
        z: item.position[2] - mx * Math.sin(yaw) + mz * Math.cos(yaw),
        cos: Math.cos(yaw),
        sin: Math.sin(yaw),
        hw: (width * Math.abs(sx)) / 2 + keepAway,
        hd: (depth * Math.abs(sz)) / 2 + keepAway,
      },
    ];
  });
  /** Whether a point is inside a building's footprint grown by `keepAway`: the point in the building's own frame. */
  const inBuilding = (x: number, z: number) =>
    buildings.some((b) => {
      const dx = x - b.x;
      const dz = z - b.z;
      return Math.abs(dx * b.cos - dz * b.sin) < b.hw && Math.abs(dx * b.sin + dz * b.cos) < b.hd;
    });
  return (x, z) => {
    if (g) {
      const x1 = g.origin[0] + g.cells[0] * g.cell;
      const z1 = g.origin[1] + g.cells[1] * g.cell;
      if (x < g.origin[0] || z < g.origin[1] || x > x1 || z > z1) return true;
    }
    if (inBuilding(x, z)) return true;
    for (const p of layout.paths)
      if (polylineDistance(x, z, p.points) < p.width / 2 + keepAway) return true;
    for (const w of layout.water) {
      if (w.kind === "pond") {
        if (
          insidePolygon(x, z, w.points) ||
          polylineDistance(x, z, [...w.points, w.points[0]!]) < keepAway
        )
          return true;
      } else if (polylineDistance(x, z, w.points) < (w.width ?? 4) / 2 + BANK * 0.5 + keepAway)
        return true;
    }
    return false;
  };
}

/** The ground's height for the brush (0 without ground). */
export function heightFor(
  layout: MapLayout,
  ground: GroundData | null,
): (x: number, z: number) => number {
  const g = layout.ground;
  return g && ground ? (x, z) => groundHeightAt(g, ground, x, z) : () => 0;
}

/**
 * Copies on ground that a brush stroke reshaped keep their height above it: the layers that changed, or none.
 * O(N) per layer.
 */
export function followGround(
  layers: readonly LayoutScatter[],
  layout: MapLayout,
  before: GroundData,
  after: GroundData,
  region: GroundRegion,
): LayoutScatter[] {
  const g = layout.ground;
  if (!g) return [];
  const x0 = g.origin[0] + region.i0 * g.cell;
  const x1 = g.origin[0] + region.i1 * g.cell;
  const z0 = g.origin[1] + region.j0 * g.cell;
  const z1 = g.origin[1] + region.j1 * g.cell;
  const changed: LayoutScatter[] = [];
  for (const layer of layers) {
    let next: number[] | null = null;
    const a = layer.instances;
    for (let o = 0; o < a.length; o += SCATTER_STRIDE) {
      const x = a[o + 1]!;
      const z = a[o + 3]!;
      if (x < x0 || x > x1 || z < z0 || z > z1) continue;
      const lift = a[o + 2]! - groundHeightAt(g, before, x, z);
      const y = round(groundHeightAt(g, after, x, z) + lift, 3);
      if (y === a[o + 2]) continue;
      next ??= [...a];
      next[o + 2] = y;
    }
    if (next) changed.push({ ...layer, instances: next });
  }
  return changed;
}
