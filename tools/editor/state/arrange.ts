// Snapping and arranging (spec 220g): pure maths on layout items, tested directly. Positions are x east, y up,
// z north; yaw is a compass bearing (clockwise from above), and at yaw 0 a model's front faces south.
import type { Rng } from "@shared/rng";
import type { LayoutItem, LayoutMarker } from "@game/map/layout";

/** The value rounded to the nearest step (a step of 0 or less leaves it as it is). */
export function snap(value: number, step: number): number {
  if (step <= 0) return value;
  const r = Math.round(value / step) * step;
  return Math.round(r * 1e6) / 1e6 || 0;
}

/** A compass angle wrapped into [0, 360). */
export function wrapDegrees(deg: number): number {
  const w = ((deg % 360) + 360) % 360;
  return (Math.round(w * 1e6) / 1e6) % 360;
}

export type Axis = "x" | "z";
const index = (axis: Axis) => (axis === "x" ? 0 : 2);

/**
 * Lines items up on one axis: every item gets the same east-west (x) or north-south (z) position, the selection's
 * middle there. Time O(N).
 */
export function align(items: readonly LayoutItem[], axis: Axis): LayoutItem[] {
  if (items.length === 0) return [];
  const k = index(axis);
  const values = items.map((i) => i.position[k]);
  const middle = (Math.min(...values) + Math.max(...values)) / 2;
  return items.map((i) => {
    const position = [...i.position] as [number, number, number];
    position[k] = middle;
    return { ...i, position };
  });
}

/**
 * Spaces items evenly along an axis between the first and the last (by their position on it); the ends stay.
 * Time O(N log N).
 */
export function distribute(items: readonly LayoutItem[], axis: Axis): LayoutItem[] {
  if (items.length < 3) return [...items];
  const k = index(axis);
  const sorted = [...items].sort(
    (a, b) => a.position[k] - b.position[k] || a.id.localeCompare(b.id),
  );
  const first = sorted[0]!.position[k];
  const last = sorted.at(-1)!.position[k];
  return sorted.map((item, n) => {
    const position = [...item.position] as [number, number, number];
    position[k] = Math.round((first + ((last - first) * n) / (sorted.length - 1)) * 1000) / 1000;
    return { ...item, position };
  });
}

/** The yaw that turns a model's front (south at yaw 0) to look from `from` towards `to` (x, z). */
export function yawTowards(from: readonly [number, number], to: readonly [number, number]): number {
  const dx = to[0] - from[0];
  const dz = to[1] - from[1];
  if (dx === 0 && dz === 0) return 0;
  // At yaw θ the front points along (-sin θ, -cos θ) (east, north).
  return wrapDegrees((Math.atan2(-dx, -dz) * 180) / Math.PI);
}

/** Every item turned to face a point (x, z), e.g. houses facing the square. Time O(N). */
export function faceTowards(
  items: readonly LayoutItem[],
  point: readonly [number, number],
): LayoutItem[] {
  return items.map((i) => ({ ...i, yaw: yawTowards([i.position[0], i.position[2]], point) }));
}

/**
 * Random turn and size, for natural-looking trees and rocks: yaw anywhere (or within ± `yawRange`), scale between
 * `minScale` and `maxScale` (uniform). The Rng is seeded, so the same press gives the same result. Time O(N).
 */
export function jitter(
  items: readonly LayoutItem[],
  rng: Rng,
  options: { yawRange?: number; minScale?: number; maxScale?: number } = {},
): LayoutItem[] {
  const range = options.yawRange ?? 180;
  const lo = options.minScale ?? 0.85;
  const hi = options.maxScale ?? 1.15;
  return items.map((i) => {
    const yaw = wrapDegrees(range >= 180 ? rng.next() * 360 : i.yaw + (rng.next() * 2 - 1) * range);
    const s = Math.round((lo + rng.next() * (hi - lo)) * 1000) / 1000;
    return { ...i, yaw, scale: [s, s, s] };
  });
}

/**
 * Game minutes per metre, from the village itself: for each content edge between two locations, its minutes over the
 * straight distance between their zones' middles; the median of those. Null without at least one measurable edge.
 * Time O(E log E + Z).
 */
export function minutesPerMetre(
  markers: readonly LayoutMarker[],
  edges: readonly { from: string; to: string; minutes: number }[],
): number | null {
  const centres = new Map<string, [number, number]>();
  for (const m of markers)
    if (m.kind === "zone") centres.set(m.location, [m.position[0], m.position[2]]);
  const ratios: number[] = [];
  for (const e of edges) {
    const a = centres.get(e.from);
    const b = centres.get(e.to);
    if (!a || !b) continue;
    const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (d > 0) ratios.push(e.minutes / d);
  }
  if (ratios.length === 0) return null;
  ratios.sort((x, y) => x - y);
  const mid = Math.floor(ratios.length / 2);
  return ratios.length % 2 ? ratios[mid]! : (ratios[mid - 1]! + ratios[mid]!) / 2;
}
