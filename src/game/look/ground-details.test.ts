import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Scene } from "@babylonjs/core/scene";
import { describe, expect, it } from "vitest";
import { flatGround } from "../map/ground";
import type { LayoutGround, LayoutPath } from "../map/layout";
import { addGroundDetails } from "./ground-details";
import { addLandscape } from "./landscape";
import { addMeadow } from "./meadow";

const descriptor: LayoutGround = {
  origin: [-5, -5],
  cells: [10, 10],
  cell: 1,
  layers: ["grass"],
  heights: "test/heights.f32",
  paint: "test/paint.u8",
};
const path: LayoutPath = {
  id: "road",
  style: "dirt",
  width: 2,
  points: [
    [-4, 0],
    [4, 0],
  ],
};

describe("environment geometry", () => {
  it("keeps the distant ring outside playable ground and releases its material", () => {
    const engine = new NullEngine();
    const scene = new Scene(engine);
    const mesh = addLandscape(scene, { min: new Vector3(-5, 0, -5), max: new Vector3(5, 0, 5) });
    const positions = mesh.getVerticesData("position")!,
      indices = mesh.getIndices()!;
    for (let k = 0; k < indices.length; k += 3) {
      const centre = [0, 0];
      for (let c = 0; c < 3; c += 1) {
        centre[0]! += positions[indices[k + c]! * 3]! / 3;
        centre[1]! += positions[indices[k + c]! * 3 + 2]! / 3;
      }
      expect(Math.abs(centre[0]!) >= 5 || Math.abs(centre[1]!) >= 5).toBe(true);
    }
    expect(mesh.isPickable).toBe(false);
    mesh.dispose(false, true);
    expect(scene.materials).toHaveLength(0);
    scene.dispose();
    engine.dispose();
  });

  it("makes repeatable shared grit, and curved grass with valid geometry and no pick targets", () => {
    const engine = new NullEngine();
    const scene = new Scene(engine);
    const ground = { descriptor, data: flatGround(descriptor) };
    const first = addGroundDetails(scene, ground, [path], [], 1)!;
    const second = addGroundDetails(scene, ground, [path], [], 1)!;
    expect(first.thinInstanceGetWorldMatrices().map((m) => m.asArray())).toEqual(
      second.thinInstanceGetWorldMatrices().map((m) => m.asArray()),
    );
    expect(first.thinInstanceCount).toBeGreaterThan(10);
    expect(first.isPickable).toBe(false);
    expect(addGroundDetails(scene, ground, [path], [], 0)).toBeNull();
    const meadow = addMeadow(
      scene,
      new Float32Array(first.thinInstanceGetWorldMatrices()[0]!.asArray()),
      () => 0,
    )!;
    expect(meadow.getTotalIndices() / 3).toBe(45);
    expect(meadow.getVerticesData("color")!.length).toBe(meadow.getTotalVertices() * 4);
    expect(meadow.getVerticesData("position")!.every(Number.isFinite)).toBe(true);
    expect(meadow.isPickable).toBe(false);
    scene.dispose();
    engine.dispose();
  });
});
