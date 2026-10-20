import { describe, expect, it } from "vitest";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { createPathCache } from "./path-cache";
import type { Spot } from "./spawn-points";

const spot = (name: string, x: number, z: number): Spot => ({
  name,
  position: new Vector3(x, 0, z),
  facing: null,
});

function ground() {
  const asked: [number, number][] = [];
  return {
    asked,
    path: (a: Vector3, b: Vector3) => {
      asked.push([a.x, a.z]);
      return [a.clone(), new Vector3(a.x, 0, b.z), b.clone()];
    },
    // Walkable ground ends at x = 10.
    closestPoint: (p: Vector3) => new Vector3(Math.min(p.x, 10), 0, p.z),
  };
}

describe("path cache (240)", () => {
  it("reuses the path of a repeated walk between the same anchors", () => {
    const navmesh = ground();
    const cache = createPathCache(navmesh);
    const well = spot("anchor:well:1", 0, 0);
    const chapel = spot("anchor:chapel:1", 5, 20);
    const first = cache.between(well, chapel);
    const again = cache.between(well, chapel);
    expect(again).toBe(first);
    expect(navmesh.asked).toHaveLength(1);
    expect(cache.stats).toEqual({ computed: 1, reused: 1, size: 1 });
    // The way back is its own question.
    cache.between(chapel, well);
    expect(cache.stats).toEqual({ computed: 2, reused: 1, size: 2 });
  });

  it("paths from the closest walkable point when starting away from an anchor, without caching it", () => {
    const navmesh = ground();
    const cache = createPathCache(navmesh);
    const chapel = spot("anchor:chapel:1", 5, 20);
    const path = cache.fromPoint(new Vector3(14, 0, 3), chapel);
    expect(navmesh.asked[0]).toEqual([10, 3]);
    expect(path.corners[0]!.x).toBe(10);
    cache.fromPoint(new Vector3(14, 0, 3), chapel);
    expect(navmesh.asked).toHaveLength(2);
    expect(cache.stats.size).toBe(0);
  });
});
