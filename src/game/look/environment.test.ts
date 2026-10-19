import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { Scene } from "@babylonjs/core/scene";
import { describe, expect, it } from "vitest";
import { GRAPHICS_PRESETS } from "../graphics-settings";
import { addVillage } from "../map/load-village";
import { AssetContainer } from "@babylonjs/core/assetContainer";
import { addEnvironment } from "./environment";
import { meadowMatrices } from "./meadow";

describe("wind and water (227)", () => {
  it("keeps shared building materials rigid, makes no grass on Low, restores materials and removes observers", () => {
    const engine = new NullEngine();
    const scene = new Scene(engine);
    const container = new AssetContainer(scene);
    const tree = CreateBox("model:tree-oak-1:0", {}, scene),
      house = CreateBox("model:cottage:0", {}, scene);
    const material = new PBRMaterial("wood", scene);
    tree.material = material;
    house.material = material;
    const river = CreateBox("water:test", {}, scene);
    const waterMaterial = new PBRMaterial("water", scene);
    river.material = waterMaterial;
    container.meshes.push(river);
    container.materials.push(waterMaterial);
    container.meshes.push(tree, house);
    container.materials.push(material);
    const village = addVillage(container);
    const effects = addEnvironment(scene, village, {
      settings: GRAPHICS_PRESETS.low,
      navmesh: null,
      paths: [],
      reducedMotion: () => false,
    });
    expect(effects.grass).toBeNull();
    expect(river.getVerticesData("waterEdge")?.length).toBe(river.getTotalVertices() * 2);
    expect(river.material?.pluginManager?.getPlugin("village-water")).toBeDefined();
    expect(tree.material).not.toBe(material);
    expect(house.material).toBe(material);
    expect(tree.material?.pluginManager?.getPlugin("village-wind")).toBeDefined();
    effects.dispose();
    expect(tree.material).toBe(material);
    expect(scene.onBeforeRenderObservable.hasObservers()).toBe(false);
    scene.dispose();
    engine.dispose();
  });
  it("places a repeatable meadow only on walkable open ground and keeps paths clear", () => {
    const bounds = { min: new Vector3(-10, 0, -10), max: new Vector3(10, 0, 10) };
    const nav = { closestPoint: (p: Vector3) => (p.x > 0 ? p : null) };
    const paths = [
      {
        id: "path",
        style: "dirt" as const,
        width: 2,
        points: [
          [0, 0],
          [10, 0],
        ] as [number, number][],
      },
    ];
    const first = meadowMatrices(bounds, nav, paths, 100);
    expect(first).toEqual(meadowMatrices(bounds, nav, paths, 100));
    expect(first.length).toBe(1600);
    const overBridge = meadowMatrices(bounds, { closestPoint: (p) => p }, [], 20, undefined, [
      {
        id: "river",
        kind: "river",
        width: 3,
        depth: 1,
        level: 0,
        points: [
          [-10, 0],
          [10, 0],
        ],
      },
    ]);
    for (let i = 0; i < overBridge.length; i += 16)
      expect(Math.abs(overBridge[i + 14]!)).toBeGreaterThanOrEqual(1.75);
    for (let i = 0; i < first.length; i += 16) {
      expect(first[i + 12]).toBeGreaterThan(0);
      expect(Math.abs(first[i + 14]!)).toBeGreaterThanOrEqual(1.4);
    }
  });
});

describe("editable environments", () => {
  it("reuses terrain textures across river rebuilds and releases replaced water materials", async () => {
    const { createLayoutScene } = await import("../map/layout-scene");
    const { flatGround } = await import("../map/ground");
    const engine = new NullEngine();
    const scene = new Scene(engine);
    const descriptor = {
      origin: [-5, -5] as [number, number],
      cells: [10, 10] as [number, number],
      cell: 1,
      layers: ["grass", "dirt", "mud", "sand"],
      heights: "test/heights.f32",
      paint: "test/paint.u8",
    };
    const data = flatGround(descriptor);
    const river = {
      id: "river",
      kind: "river" as const,
      width: 2,
      depth: 0.5,
      level: -0.2,
      points: [
        [-5, 0],
        [5, 0],
      ] as [number, number][],
    };
    const built = createLayoutScene(
      scene,
      {
        version: 1,
        name: "editing",
        items: [],
        groups: [],
        markers: [],
        paths: [],
        water: [river],
        scatter: [],
        ground: descriptor,
      },
      { catalog: new Map(), models: () => undefined, ground: data },
    );
    const original = built.groundMesh!.material;
    const options = { paths: [], water: [river], ground: { descriptor, data }, navmesh: null };
    const environment = addEnvironment(scene, built.village, {
      ...options,
      settings: { ...GRAPHICS_PRESETS.medium, landscape: false },
      reducedMotion: () => false,
    });
    const material = built.groundMesh!.material!;
    const textures = material.getActiveTextures();
    expect(textures).toHaveLength(6);
    const materialCount = scene.materials.length;
    const meshCount = scene.meshes.length;
    for (let i = 0; i < 4; i += 1) {
      environment.suspendMaterials();
      const next = { ...river, width: 2 + i * 0.1 };
      built.setFeatures([], [next]);
      environment.refresh(built.village, { ...options, water: [next] });
      expect(built.groundMesh!.material).toBe(material);
      expect(material.getActiveTextures()).toEqual(textures);
      expect(scene.materials).toHaveLength(materialCount);
      expect(scene.meshes).toHaveLength(meshCount);
      expect(
        scene.getMeshByName("water:river")!.material?.pluginManager?.getPlugin("village-water"),
      ).toBeDefined();
    }
    environment.dispose();
    expect(built.groundMesh!.material).toBe(original);
    expect(scene.onBeforeRenderObservable.hasObservers()).toBe(false);
    built.village.remove();
    expect(scene.materials).toHaveLength(0);
    scene.dispose();
    engine.dispose();
  });
});
