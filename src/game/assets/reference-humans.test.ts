import { readFileSync } from "node:fs";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Scene } from "@babylonjs/core/scene";
import { describe, expect, it } from "vitest";
import { loadGlbFile } from "../map/test-village";

const CHARACTERS = ["cloaked-traveler", "woodcutter", "tunic-traveler", "vest-villager"];
const FOLDER = "assets/art/characters/reference-humans";

interface GlbDocument {
  buffers: { uri?: string }[];
  images: { uri?: string; bufferView?: number }[];
  animations: { name?: string }[];
  skins: unknown[];
}

describe("reference-based human exports", () => {
  for (const key of CHARACTERS) {
    it(`${key}: is self-contained, human-sized, skinned and compatible with the game clips`, async () => {
      const bytes = readFileSync(`${FOLDER}/${key}.glb`);
      const length = bytes.readUInt32LE(12);
      const doc = JSON.parse(bytes.subarray(20, 20 + length).toString("utf8")) as GlbDocument;
      expect(doc.buffers.every((buffer) => buffer.uri === undefined)).toBe(true);
      expect(doc.images.length).toBeGreaterThan(5);
      expect(
        doc.images.every((image) => image.uri === undefined && image.bufferView !== undefined),
      ).toBe(true);
      expect(doc.animations.map((animation) => animation.name).sort()).toEqual([
        "idle",
        "interact-right",
        "sit",
        "walk",
      ]);
      const engine = new NullEngine();
      const scene = new Scene(engine);
      const container = await loadGlbFile(scene, `${FOLDER}/${key}.glb`);
      expect(container.skeletons).toHaveLength(doc.skins.length);
      expect(container.skeletons.length).toBeGreaterThan(0);
      expect(container.skeletons[0]!.bones.length).toBeGreaterThanOrEqual(50);
      container.addAllToScene();
      const root = container.meshes.find((mesh) => mesh.name === "__root__")!;
      const bounds = root.getHierarchyBoundingVectors(true);
      expect(bounds.max.y - bounds.min.y).toBeGreaterThan(1.5);
      expect(bounds.max.y - bounds.min.y).toBeLessThan(1.75);
      expect(Math.abs(bounds.min.y)).toBeLessThan(0.05);
      const eyes = container.meshes.find((mesh) => mesh.name.includes("eye-sclera"));
      expect(eyes).toBeDefined();
      expect(eyes!.getBoundingInfo().boundingBox.centerWorld.z).toBeGreaterThan(0.07);
      for (const mesh of container.meshes.filter((mesh) => mesh.getTotalVertices() > 0)) {
        expect(mesh.skeleton, mesh.name).not.toBeNull();
        expect(mesh.getVerticesData("position")!.every(Number.isFinite)).toBe(true);
      }
      container.dispose();
      expect(scene.meshes).toHaveLength(0);
      scene.dispose();
      engine.dispose();
    }, 15000);
  }
});
