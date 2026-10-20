import type { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Navmesh } from "./navmesh";
import { findPath, type WalkPath } from "./paths";
import type { Spot } from "./spawn-points";

// Don't ask the navmesh the same question twice (spec 240). Walks between anchors (and doors) repeat all day, so
// their paths are kept by `(from, to)` spot names: the first walk asks Recast, later ones reuse the answer. A villager
// starting away from any spot (put down mid-walk, or a snapshot that disagrees) paths from the closest walkable point
// to where they stand; that one-off path is not kept. The navmesh never changes after load, so nothing goes stale.

export interface PathCache {
  /** The path between two spots, from the cache when it has been asked before. O(1) when cached. */
  between(from: Spot, to: Spot): WalkPath;
  /** A path from any point (moved onto the navmesh first) to a spot. Never cached. */
  fromPoint(from: Vector3, to: Spot): WalkPath;
  /** How many paths were asked of the navmesh, and how many walks the cache answered (for tests and the perf panel). */
  readonly stats: { readonly computed: number; readonly reused: number; readonly size: number };
  clear(): void;
}

/** How far around a point to look for walkable ground when starting off the navmesh, in metres. */
const START_RANGE = 3;

/** Space O(P) for P distinct spot pairs walked (at most anchors² for the village, in practice a few dozen). */
export function createPathCache(navmesh: Pick<Navmesh, "path" | "closestPoint">): PathCache {
  const paths = new Map<string, WalkPath>();
  let computed = 0;
  let reused = 0;
  return {
    between(from, to) {
      const key = `${from.name}>${to.name}`;
      const known = paths.get(key);
      if (known) {
        reused += 1;
        return known;
      }
      computed += 1;
      const path = findPath(navmesh, from.position, to.position);
      paths.set(key, path);
      return path;
    },
    fromPoint(from, to) {
      computed += 1;
      const start = navmesh.closestPoint(from, START_RANGE) ?? from;
      return findPath(navmesh, start, to.position);
    },
    get stats() {
      return { computed, reused, size: paths.size };
    },
    clear() {
      paths.clear();
    },
  };
}
