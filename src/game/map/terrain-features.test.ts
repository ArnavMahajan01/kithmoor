import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Scene } from "@babylonjs/core/scene";
import { describe, expect, it } from "vitest";
import { flatGround, GROUND_LAYERS, groundHeightAt, gridWidth, pointCount } from "./ground";
import type { LayoutGround, LayoutPath, LayoutWater } from "./layout";
import {
  buildCobbles,
  buildWater,
  effectiveGround,
  insidePolygon,
  polylineDistance,
  waterBlocks,
} from "./terrain-features";

const G: LayoutGround = {
  origin: [-20, -20],
  cells: [80, 80],
  cell: 0.5,
  heights: "t.ground/heights.f32",
  paint: "t.ground/paint.u8",
  layers: [...GROUND_LAYERS],
};
const RIVER: LayoutWater = {
  id: "river",
  kind: "river",
  width: 6,
  depth: 0.8,
  level: -0.25,
  points: [
    [-20, -10],
    [20, -10],
  ],
};
const POND: LayoutWater = {
  id: "pond",
  kind: "pond",
  depth: 0.6,
  level: -0.2,
  points: [
    [5, 5],
    [12, 5],
    [12, 12],
    [5, 12],
  ],
};
const PATH: LayoutPath = {
  id: "lane",
  style: "cobbles",
  width: 2,
  points: [
    [-15, 10],
    [-5, 10],
  ],
};

/** The weight of a named layer at a point, 0–255. */
function weight(data: { paint: Uint8Array }, x: number, z: number, layer: string): number {
  const i = Math.round((x - G.origin[0]) / G.cell);
  const j = Math.round((z - G.origin[1]) / G.cell);
  return data.paint[(j * gridWidth(G) + i) * G.layers.length + G.layers.indexOf(layer)]!;
}

describe("paths and water (spec 220l)", () => {
  it("measures distance to a line and tells inside from outside", () => {
    const line: [number, number][] = [
      [0, 0],
      [10, 0],
    ];
    expect(polylineDistance(5, 3, line)).toBeCloseTo(3);
    expect(polylineDistance(13, 4, line)).toBeCloseTo(5);
    expect(insidePolygon(8, 8, POND.points)).toBe(true);
    expect(insidePolygon(4, 8, POND.points)).toBe(false);
  });

  it("carves rivers and ponds into a copy of the ground and presses paths in", () => {
    const base = flatGround(G);
    const ground = effectiveGround(G, base, [PATH], [RIVER, POND]);
    // The ground a person painted is untouched.
    expect(base.heights.every((h) => h === 0)).toBe(true);
    // The river's bed reaches its depth below the water, with sand there and mud on the bank.
    expect(groundHeightAt(G, ground, 0, -10)).toBeCloseTo(RIVER.level - RIVER.depth);
    expect(weight(ground, 0, -10, "sand")).toBe(255);
    expect(weight(ground, 0, -6.5, "mud")).toBeGreaterThan(50);
    expect(groundHeightAt(G, ground, 0, 0)).toBe(0);
    // The pond's middle is its bed.
    expect(groundHeightAt(G, ground, 8.5, 8.5)).toBeCloseTo(POND.level - POND.depth);
    // The path is a little lower and painted stone mixed with dirt (cobbles sit in it).
    expect(groundHeightAt(G, ground, -10, 10)).toBeCloseTo(-0.04);
    expect(weight(ground, -10, 10, "stone")).toBeGreaterThan(50);
    expect(weight(ground, -10, 10, "grass")).toBe(0);
    // Every point's weights still add up to 255.
    for (let p = 0; p < pointCount(G); p += 1) {
      let sum = 0;
      for (let l = 0; l < G.layers.length; l += 1) sum += ground.paint[p * G.layers.length + l]!;
      expect(sum).toBe(255);
    }
    expect(effectiveGround(G, base, [], [])).toBe(base);
  });

  it("blocks the water off along each river segment and over each pond", () => {
    const bent: LayoutWater = {
      ...RIVER,
      points: [
        [0, 0],
        [0, 10],
        [10, 10],
      ],
    };
    const blocks = waterBlocks([bent, POND]);
    expect(blocks.map((b) => b.id)).toEqual([
      "block-water-river-1",
      "block-water-river-2",
      "block-water-pond",
    ]);
    expect(blocks[0]).toMatchObject({ position: [0, -1.05, 5], size: [6, 2.8, 10.5], yaw: 0 });
    expect(blocks[1]).toMatchObject({ position: [5, -1.05, 10], yaw: 90 });
    expect(blocks[2]).toMatchObject({ position: [8.5, -0.8, 8.5], size: [7, 2.6, 7] });
  });

  it("makes a water surface per river and pond and stones along a cobbled path", () => {
    const scene = new Scene(new NullEngine());
    const meshes = buildWater(scene, [RIVER, POND]);
    expect(meshes.map((m) => m.name)).toEqual(["water:river", "water:pond"]);
    expect(meshes[1]!.getTotalVertices()).toBe(5);
    // Arc-length UVs keep flow continuous even on a river running east-west or bending north.
    const bentWater = buildWater(scene, [
      {
        ...RIVER,
        points: [
          [0, 0],
          [3, 0],
          [3, 4],
        ],
      },
    ])[0]!;
    expect(Array.from(bentWater.getVerticesData("uv")!)).toEqual([
      0, 0, 1, 0, 0, 3, 1, 3, 0, 7, 1, 7,
    ]);
    const stones = buildCobbles(scene, G, flatGround(G), [PATH])!;
    expect(stones.thinInstanceCount).toBeGreaterThan(40);
    expect(buildCobbles(scene, G, flatGround(G), [{ ...PATH, style: "dirt" }])).toBeNull();
    scene.dispose();
  });
});
