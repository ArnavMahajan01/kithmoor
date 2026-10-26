import { beforeEach, afterEach, describe, it, expect } from "vitest";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Scene } from "@babylonjs/core/scene";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { InstancedMesh } from "@babylonjs/core/Meshes/instancedMesh";
import { createAssetStore } from "../assets/asset-store";
import { loadGlbFile } from "../map/test-village";
import { createObjectModels } from "./object-model";
import { objectPlacements } from "./object-placement";
import { ALL_OBJECTS, starterObjects, LANTERN, BASKET, BREAD } from "@content/objects";
import { TAVERN } from "@content/locations";
import type { ObjectPoints } from "../map/object-points";

describe("object models and placement", () => {
  let engine: NullEngine, scene: Scene;
  beforeEach(() => {
    engine = new NullEngine();
    scene = new Scene(engine);
  });
  afterEach(() => {
    scene.dispose();
    engine.dispose();
  });
  it("loads all fifteen real models, including their named effect children", async () => {
    const assets = createAssetStore();
    for (const object of starterObjects) {
      const model = await loadGlbFile(scene, `assets/art/objects/${object.modelKey}.glb`);
      assets.setModel(object.modelKey!, model);
      expect(model.meshes.some((mesh) => mesh.getTotalVertices() > 0)).toBe(true);
      expect(model.getNodes().some((node) => node.name === "breakable")).toBe(true);
      if (object.looks?.open)
        expect(model.getNodes().some((node) => node.name === "lid")).toBe(true);
    }
    const before = scene.meshes.length;
    const pool = createObjectModels(scene, assets);
    const content = starterObjects.find((object) => object.id === LANTERN)!;
    const one = pool.create(content, {})!,
      two = pool.create(content, {})!;
    expect(one.meshes.every((m) => m instanceof InstancedMesh)).toBe(true);
    expect(one.meshes[0]!.material).toBe(two.meshes[0]!.material);
    expect(one.root.isEnabled()).toBe(true);
    one.dispose();
    expect(two.root.isDisposed()).toBe(false);
    two.dispose();
    pool.dispose();
    expect(scene.meshes.length).toBe(before);
    assets.dispose();
  });
  it("loads each new trade prop with visible geometry and bounded display size", async () => {
    for (const object of ALL_OBJECTS.slice(15)) {
      const model = await loadGlbFile(scene, `assets/art/objects/${object.modelKey}.glb`);
      const meshes = model.meshes.filter((mesh) => mesh.getTotalVertices() > 0);
      expect(meshes.length, object.id).toBeGreaterThan(0);
      expect(
        model.getNodes().some((node) => node.name === "body"),
        object.id,
      ).toBe(true);
      for (const mesh of meshes) {
        mesh.computeWorldMatrix(true);
        const size = mesh.getBoundingInfo().boundingBox.extendSizeWorld.scale(2);
        expect(Math.max(size.x, size.y, size.z), object.id).toBeLessThan(3);
      }
      model.dispose();
    }
  });
  it("places contents beside their visible parent and omits missing parents or slots", () => {
    const points: ObjectPoints = {
      points: new Map(),
      slots: new Map([
        [TAVERN, [{ name: "slot:tavern:1", position: new Vector3(1, 0, 3), facing: null }]],
      ]),
      problems: [],
    };
    const objects = [
      { id: BREAD, placement: { inside: BASKET }, properties: {} },
      { id: BASKET, placement: { at: TAVERN }, properties: {} },
    ];
    expect(objectPlacements(objects, points).get(BREAD)?.position.y).toBe(0.18);
    expect(objectPlacements(objects.slice(0, 1), points).size).toBe(0);
    expect(
      objectPlacements(
        [...objects, { id: LANTERN, placement: { at: TAVERN }, properties: {} }],
        points,
      ).has(LANTERN),
    ).toBe(false);
  });
});

it("reconciles world snapshots and removes owned resources on disappearance and exit", async () => {
  const { createObjects } = await import("./objects");
  const { GRAPHICS_PRESETS } = await import("../graphics-settings");
  const { buildRenderSnapshot } = await import("@bridge/render-snapshot");
  const { startingWorld } = await import("@bridge/starting-world");
  const engine = new NullEngine(),
    scene = new Scene(engine),
    assets = createAssetStore();
  const data = starterObjects.find((o) => o.id === LANTERN)!;
  assets.setModel(
    data.modelKey!,
    await loadGlbFile(scene, `assets/art/objects/${data.modelKey}.glb`),
  );
  const baseline = {
    meshes: scene.meshes.length,
    materials: scene.materials.length,
    textures: scene.textures.length,
  };
  const system = createObjects({
    scene,
    assets,
    interaction: null,
    shadows: null,
    settings: GRAPHICS_PRESETS.medium,
    reducedMotion: () => false,
    points: {
      points: new Map([[LANTERN, { name: "lantern", position: new Vector3(2, 0, 3), facing: 90 }]]),
      slots: new Map(),
      problems: [],
    },
  });
  const snapshot = buildRenderSnapshot(startingWorld(1, null), { speed: 1, paused: false });
  snapshot.objects = [
    { id: LANTERN, placement: { at: TAVERN }, properties: { lit: true, wet: true } },
  ];
  system.snapshot(snapshot);
  const root = system.models.get(LANTERN)!.root;
  system.snapshot(snapshot);
  expect(system.models.get(LANTERN)!.root).toBe(root);
  expect(root.position.asArray()).toEqual([2, 0, 3]);
  expect(scene.lights).toHaveLength(1);
  system.snapshot({ ...snapshot, objects: [] });
  expect(system.models.size).toBe(0);
  expect(root.isDisposed()).toBe(true);
  expect(scene.lights).toHaveLength(0);
  expect(scene.particleSystems).toHaveLength(0);
  system.dispose();
  expect(scene.meshes.length).toBe(baseline.meshes);
  expect(scene.materials.length).toBe(baseline.materials);
  expect(scene.textures.length).toBe(baseline.textures);
  assets.dispose();
  scene.dispose();
  engine.dispose();
});
