import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Navmesh } from "./navmesh";

// Walking paths on the navmesh (spec 239). Recast gives the corners of the shortest way round the buildings
// (string-pulled, both ends included); this keeps a short list of them: corners closer together than `MIN_GAP` merge,
// and a corner the path barely turns at (within `STRAIGHT_DEGREES`) is dropped. A path is a list of corners plus each
// corner's distance along it, so a walker finds its place by distance in O(log C).

/** Corners closer than this (metres, on the ground) are one corner. */
export const MIN_GAP = 0.15;
/** A corner where the path turns less than this is dropped. */
export const STRAIGHT_DEGREES = 4;

export interface WalkPath {
  /** Corners on the ground, first = start, last = end. At least one. */
  readonly corners: readonly Vector3[];
  /** Distance along the ground (x/z) from the start to each corner, in metres; `along[0]` is 0. */
  readonly along: readonly number[];
  /** Total ground length in metres. */
  readonly length: number;
}

const flatDistance = (a: Vector3, b: Vector3) => Math.hypot(b.x - a.x, b.z - a.z);

/** Drops doubled and nearly straight corners, keeping both ends. Time O(C), space O(C). */
export function simplifyCorners(points: readonly Vector3[]): Vector3[] {
  const kept: Vector3[] = [];
  for (const point of points) {
    const last = kept.at(-1);
    if (last && flatDistance(last, point) < MIN_GAP) continue;
    kept.push(point);
  }
  const end = points.at(-1);
  if (end && kept.length > 1 && kept.at(-1) !== end) kept[kept.length - 1] = end;
  const cosLimit = Math.cos((STRAIGHT_DEGREES * Math.PI) / 180);
  const out: Vector3[] = kept.slice(0, 1);
  for (let i = 1; i < kept.length - 1; i += 1) {
    const before = out.at(-1)!;
    const corner = kept[i]!;
    const after = kept[i + 1]!;
    const ax = corner.x - before.x,
      az = corner.z - before.z,
      bx = after.x - corner.x,
      bz = after.z - corner.z;
    const cos = (ax * bx + az * bz) / (Math.hypot(ax, az) * Math.hypot(bx, bz) || 1);
    if (cos < cosLimit) out.push(corner);
  }
  if (kept.length > 1) out.push(kept.at(-1)!);
  return out;
}

/** A path through `corners` as given. Time O(C), space O(C). */
export function walkPath(corners: readonly Vector3[]): WalkPath {
  const along = [0];
  for (let i = 1; i < corners.length; i += 1)
    along.push(along[i - 1]! + flatDistance(corners[i - 1]!, corners[i]!));
  return { corners, along, length: along.at(-1) ?? 0 };
}

/**
 * The walking path from `from` to `to` round whatever blocks the way, or a straight line when the navmesh finds none
 * (both points off it, or not connected): the sim still moves the villager, so the model must go too. Recast's cost,
 * plus O(C) for C corners.
 */
export function findPath(navmesh: Pick<Navmesh, "path">, from: Vector3, to: Vector3): WalkPath {
  const corners = navmesh.path(from, to);
  return walkPath(simplifyCorners(corners.length >= 2 ? corners : [from.clone(), to.clone()]));
}

/**
 * The point `distance` metres along `path` (clamped to its ends), written to `out`, and the index of the leg it is on.
 * Height is interpolated between corners; callers put the point back on the navmesh. Time O(log C), no allocation.
 */
export function pointAlong(path: WalkPath, distance: number, out: Vector3): number {
  const { corners, along } = path;
  if (corners.length === 1 || distance <= 0) {
    out.copyFrom(corners[0]!);
    return 0;
  }
  if (distance >= path.length) {
    out.copyFrom(corners.at(-1)!);
    return corners.length - 2;
  }
  let low = 0;
  let high = along.length - 1;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (along[middle]! <= distance) low = middle;
    else high = middle;
  }
  const leg = along[high]! - along[low]!;
  Vector3.LerpToRef(
    corners[low]!,
    corners[high]!,
    leg > 0 ? (distance - along[low]!) / leg : 0,
    out,
  );
  return low;
}
