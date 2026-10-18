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
