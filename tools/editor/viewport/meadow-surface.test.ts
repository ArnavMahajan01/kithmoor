import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { AssetContainer } from "@babylonjs/core/assetContainer";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { Scene } from "@babylonjs/core/scene";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { describe, expect, it } from "vitest";
import { addVillage } from "@game/map/load-village";
import { editorMeadowSurface } from "./meadow-surface";

describe("editor meadow footprints", () => {
  it("keeps grass out of rotated blockers regardless of height, without excluding their whole bounding rectangle", () => {
    const engine = new NullEngine();
    const scene = new Scene(engine);
    const container = new AssetContainer(scene);
    const block = CreateBox("block:house", { width: 4, depth: 1, height: 3 }, scene);
    block.position.set(2, 10, -2);
    block.rotation.y = Math.PI / 4;
    container.meshes.push(block);
    const sampler = editorMeadowSurface(addVillage(container));
    const inside = Vector3.TransformCoordinates(new Vector3(1.5, 0, 0), block.getWorldMatrix());
    inside.y = 0;
    expect(sampler.closestPoint(inside)).toBeNull();
    const outside = Vector3.TransformCoordinates(new Vector3(0, 0, 1), block.getWorldMatrix());
    outside.y = 0;
    expect(sampler.closestPoint(outside)).toBe(outside);
    const far = new Vector3(-20, 0, -20);
    expect(sampler.closestPoint(far)).toBe(far);
    scene.dispose();
    engine.dispose();
  });
});
