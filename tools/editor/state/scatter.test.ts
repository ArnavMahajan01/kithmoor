import { describe, expect, it } from "vitest";
import type { CatalogEntry } from "@game/map/catalog";
import { flatGround, GROUND_LAYERS } from "@game/map/ground";
import { emptyLayout, SCATTER_STRIDE, type LayoutItem, type LayoutScatter } from "@game/map/layout";
import {
  absorb,
  bake,
  blockedBy,
  clumpMask,
  copyCount,
  DEFAULT_SCATTER,
  eraseDab,
  followGround,
  paintDab,
  seededRandom,
  type ScatterWorld,
} from "./scatter";

const LAYER: LayoutScatter = {
  id: "meadow",
  name: "Meadow",
  models: ["grass", "flower"],
  instances: [],
};
const FLAT: ScatterWorld = { heightAt: () => 0, blocked: () => false };

function entry(key: string, category: CatalogEntry["category"], half: number): CatalogEntry {
  return {
    key,
    name: key,
    file: `${key}.glb`,
    category,
    tags: [],
    bounds: { min: [-half, 0, -half], max: [half, 1, half] },
    triangles: 10,
    walkable: false,
    source: { kind: "script", script: "x" },
    licence: "CC0 1.0",
    credit: "x",
  };
}
const CATALOG = new Map([
  ["house", entry("house", "building", 3)],
  ["grass", entry("grass", "plant", 0.2)],
  ["oak", entry("oak", "tree", 1)],
]);

function item(id: string, model: string, x: number, z: number): LayoutItem {
  return {
    id,
    model,
    position: [x, 0, z],
    yaw: 0,
    pitch: 0,
    roll: 0,
    scale: [1, 1, 1],
    hidden: false,
    locked: false,
    castShadow: true,
    followGround: true,
  };
}

/** Every pair of copies at least `d` apart. */
function spacedApart(layer: LayoutScatter, d: number): boolean {
  const a = layer.instances;
  for (let i = 0; i < a.length; i += SCATTER_STRIDE)
    for (let j = i + SCATTER_STRIDE; j < a.length; j += SCATTER_STRIDE)
      if (Math.hypot(a[i + 1]! - a[j + 1]!, a[i + 3]! - a[j + 3]!) < d - 1e-9) return false;
  return true;
}

describe("scatter brush (spec 220m)", () => {
  it("fills the disc towards the density over a few dabs, never closer than the spacing", () => {
    const random = seededRandom(3);
    const settings = { ...DEFAULT_SCATTER, clumping: 0, density: 1, spacing: 0.5 };
    let layer = LAYER;
    for (let n = 0; n < 12; n += 1) layer = paintDab(layer, 0, 0, settings, FLAT, random);
    const target = Math.PI * 16;
    expect(copyCount(layer)).toBeGreaterThan(target * 0.8);
    expect(copyCount(layer)).toBeLessThanOrEqual(Math.ceil(target) + 1);
    expect(spacedApart(layer, 0.5)).toBe(true);
    const a = layer.instances;
    for (let o = 0; o < a.length; o += SCATTER_STRIDE) {
      expect(Math.hypot(a[o + 1]!, a[o + 3]!)).toBeLessThanOrEqual(4.01);
      expect([0, 1]).toContain(a[o]);
      expect(a[o + 5]).toBeGreaterThanOrEqual(0.8);
      expect(a[o + 5]).toBeLessThanOrEqual(1.2);
    }
    // Full: another dab adds nothing and keeps the same layer.
    const full = paintDab(layer, 0, 0, { ...settings, density: 0.1 }, FLAT, random);
    expect(full).toBe(layer);
  });

  it("paints in patches when clumping, evenly when not", () => {
    let low = 0;
    let high = 0;
    for (let x = 0; x < 60; x += 0.5)
      for (let z = 0; z < 60; z += 0.5) {
        const m = clumpMask(x, z, 1);
        if (m < 0.05) low += 1;
        if (m > 0.95) high += 1;
      }
    // Both gaps and full patches, each a real share of the ground.
    expect(low).toBeGreaterThan(1000);
    expect(high).toBeGreaterThan(1000);
    expect(clumpMask(3, 7, 0)).toBe(1);
  });

  it("keeps away from buildings, paths and water, and off the ground's edge", () => {
    const layout = {
      ...emptyLayout("t"),
      items: [item("home", "house", 0, 0)],
      paths: [
        {
          id: "lane",
          style: "dirt" as const,
          width: 2,
          points: [
            [10, -10],
            [10, 10],
          ] as [number, number][],
        },
      ],
      water: [
        {
          id: "pond",
          kind: "pond" as const,
          depth: 0.5,
          level: 0,
          points: [
            [-20, -2],
            [-16, -2],
            [-16, 2],
            [-20, 2],
          ] as [number, number][],
        },
      ],
    };
    const blocked = blockedBy(layout, CATALOG, 1);
    expect(blocked(0, 0)).toBe(true);
    expect(blocked(3.8, 0)).toBe(true);
    expect(blocked(4.2, 0)).toBe(false);
    expect(blocked(10, 0)).toBe(true);
    expect(blocked(11.9, 0)).toBe(true);
    expect(blocked(12.1, 0)).toBe(false);
    expect(blocked(-18, 0)).toBe(true);
    expect(blocked(-15.2, 0)).toBe(true);
    expect(blocked(-14.5, 0)).toBe(false);
    // A turned building is tested in its own frame: its corner reaches further along the diagonal.
    const turned = blockedBy(
      { ...layout, items: [{ ...item("home", "house", 0, 0), yaw: 45 }] },
      CATALOG,
      0,
    );
    expect(turned(3.5, 3.5)).toBe(false);
    expect(turned(4, 0)).toBe(true);
    const world = { heightAt: () => 0, blocked };
    const painted = paintDab(
      LAYER,
      0,
      0,
      { ...DEFAULT_SCATTER, size: 8, density: 2, clumping: 0 },
      world,
      seededRandom(1),
    );
    const a = painted.instances;
    expect(copyCount(painted)).toBeGreaterThan(20);
    for (let o = 0; o < a.length; o += SCATTER_STRIDE)
      expect(blocked(a[o + 1]!, a[o + 3]!)).toBe(false);
  });

  it("erases the disc, bakes copies into items and absorbs items back", () => {
    const layer: LayoutScatter = {
      ...LAYER,
      models: ["grass", "oak"],
      instances: [0, 0, 0, 0, 10, 1, 1, 1, 0.2, 1, 90, 1.5, 0, 9, 0, 9, 0, 1],
    };
    expect(copyCount(eraseDab(layer, 0, 0, 2))).toBe(1);
    expect(eraseDab(layer, 50, 50, 2)).toBe(layer);

    const taken = new Set(["oak-1"]);
    const baked = bake(layer, 0, 0, 2, taken, CATALOG);
    expect(copyCount(baked.layer)).toBe(1);
    expect(baked.items.map((i) => [i.id, i.model, i.castShadow])).toEqual([
      ["grass-1", "grass", false],
      ["oak-2", "oak", true],
    ]);
    expect(baked.items[1]).toMatchObject({
      position: [1, 0.2, 1],
      yaw: 90,
      scale: [1.5, 1.5, 1.5],
    });

    const back = absorb(baked.layer, [
      ...baked.items,
      { ...item("tilted", "oak", 3, 3), pitch: 10 },
      { ...item("wall", "oak", 3, 3), group: "home" },
      item("rock", "rock", 4, 4),
    ]);
    expect(back.absorbed).toEqual(["grass-1", "oak-2", "rock"]);
    expect(back.skipped).toEqual(["tilted", "wall"]);
    expect(back.layer.models).toEqual(["grass", "oak", "rock"]);
    expect(copyCount(back.layer)).toBe(4);
  });

  it("keeps copies at their height above ground a brush reshaped", () => {
    const g = {
      origin: [-10, -10] as [number, number],
      cells: [40, 40] as [number, number],
      cell: 0.5,
      heights: "h",
      paint: "p",
      layers: [...GROUND_LAYERS],
    };
    const before = flatGround(g);
    const after = flatGround(g);
    after.heights.fill(1);
    const layer: LayoutScatter = {
      ...LAYER,
      instances: [0, 0, 0.1, 0, 0, 1, 0, 9.9, 0, -9.9, 0, 1],
    };
    const region = { i0: 10, j0: 10, i1: 30, j1: 30 };
    const [moved] = followGround(
      [layer],
      { ...emptyLayout("t"), ground: g },
      before,
      after,
      region,
    );
    expect(moved!.instances[2]).toBeCloseTo(1.1);
    expect(moved!.instances[8]).toBe(0);
    expect(
      followGround([layer], { ...emptyLayout("t"), ground: g }, before, before, region),
    ).toEqual([]);
  });
});
