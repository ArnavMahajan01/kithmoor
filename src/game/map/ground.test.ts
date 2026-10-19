import "@babylonjs/core/Materials/standardMaterial";
import { VertexBuffer } from "@babylonjs/core/Buffers/buffer";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Scene } from "@babylonjs/core/scene";
import { describe, expect, it } from "vitest";
import {
  buildGroundMesh,
  decodeGround,
  encodeHeights,
  flatGround,
  GROUND_LAYERS,
  groundHeightAt,
  pointCount,
  steepCells,
  updateGroundMesh,
} from "./ground";
import type { LayoutGround } from "./layout";

const GROUND: LayoutGround = {
  origin: [-5, -4],
  cells: [10, 8],
  cell: 1,
  heights: "test.ground/heights.f32",
  paint: "test.ground/paint.u8",
  layers: [...GROUND_LAYERS],
};

describe("ground (spec 220k)", () => {
  it("starts flat and all grass, and round-trips through its files", () => {
    const data = flatGround(GROUND);
    expect(data.heights).toHaveLength(11 * 9);
    expect(data.paint[0]).toBe(255);
    expect(data.paint[1]).toBe(0);
    data.heights[5] = 1.25;
    const back = decodeGround(
      GROUND,
      encodeHeights(data.heights),
      new Uint8Array(data.paint).buffer,
    );
    expect(back.ok && back.value.heights[5]).toBe(1.25);
    expect(decodeGround(GROUND, new ArrayBuffer(8), new Uint8Array(data.paint).buffer).ok).toBe(
      false,
    );
  });

  it("samples heights between grid points", () => {
    const data = flatGround(GROUND);
    // Grid point (i=5, j=4) is at x = 0, z = 0.
    data.heights[4 * 11 + 5] = 2;
    expect(groundHeightAt(GROUND, data, 0, 0)).toBe(2);
    expect(groundHeightAt(GROUND, data, 0.5, 0)).toBeCloseTo(1);
    expect(groundHeightAt(GROUND, data, 100, 100)).toBe(0);
  });

  it("builds a mesh named nav:ground, facing up, coloured by its paint, and updates it", () => {
    const scene = new Scene(new NullEngine());
    const data = flatGround(GROUND);
    const dirt = GROUND.layers.indexOf("dirt");
    data.paint[0] = 0;
    data.paint[dirt] = 255;
    const mesh = buildGroundMesh(scene, GROUND, data);
    expect(mesh.name).toBe("nav:ground");
    expect(mesh.getTotalVertices()).toBe(pointCount(GROUND));
    const normals = mesh.getVerticesData(VertexBuffer.NormalKind)!;
    expect(normals[1]).toBeCloseTo(1);
    const colours = mesh.getVerticesData(VertexBuffer.ColorKind)!;
    // Point 0 is dirt (red-brown), point 1 grass (green).
    expect(colours[0]!).toBeGreaterThan(colours[1]!);
    expect(colours[5]!).toBeGreaterThan(colours[4]!);
    expect(Array.from(mesh.getVerticesData("terrainBlend")!.slice(0, 6))).toEqual([
      0, 1, 0, 1, 0, 0,
    ]);
    data.heights[0] = 3;
    data.paint[dirt] = 0;
    data.paint[GROUND.layers.indexOf("stone")] = 255;
    updateGroundMesh(mesh, GROUND, data, { i0: 0, j0: 0, i1: 1, j1: 1 });
    expect(mesh.getVerticesData(VertexBuffer.PositionKind)![1]).toBe(3);
    expect(Array.from(mesh.getVerticesData("terrainBlend")!.slice(0, 3))).toEqual([0, 0, 1]);
    scene.dispose();
  });

  it("marks cells too steep to walk", () => {
    const data = flatGround(GROUND);
    data.heights[0] = 0.5; // 0.5 m over 1 m: about 27°, walkable
    data.heights[11 * 9 - 1] = 3; // 3 m over 1 m: too steep
    const steep = steepCells(GROUND, data);
    expect(steep[0]).toBe(0);
    expect(steep[10 * 8 - 1]).toBe(1);
    expect(steep.reduce((a, b) => a + b, 0)).toBe(1);
  });
});
