import "@babylonjs/core/Materials/standardMaterial";
import type { AssetContainer } from "@babylonjs/core/assetContainer";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Ray } from "@babylonjs/core/Culling/ray";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { Scene } from "@babylonjs/core/scene";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { LayoutItem, LayoutScatter } from "./layout";
import { createLayoutScene, itemMatrix, scatterMatrices } from "./layout-scene";
import type { LayoutVillageData } from "./layout-village";
import { addVillage, type VillageScene } from "./load-village";
import {
  loadLayoutModels,
  loadVillageContainer,
  readGroundFiles,
  readLayoutVillageFiles,
} from "./test-village";

let engine: NullEngine;
let scene: Scene;
let data: LayoutVillageData;
let models: Map<string, AssetContainer>;

beforeAll(async () => {
  engine = new NullEngine();
  scene = new Scene(engine);
  data = readLayoutVillageFiles();
  models = await loadLayoutModels(scene, data);
});

afterAll(() => {
  scene.dispose();
  engine.dispose();
});

function build(pickable = false) {
  const ground = readGroundFiles(data);
  return createLayoutScene(scene, data.layout, {
    catalog: data.catalog,
    models: (key) => models.get(key),
    pickable,
    ...(ground ? { ground } : {}),
  });
}

/** Every marker as name -> where it is on the ground, in metres east and north of the origin. */
function groundPlan(village: VillageScene): Map<string, [number, number]> {
  const east = Vector3.Cross(Vector3.Up(), village.north).normalize();
  const plan = new Map<string, [number, number]>();
  for (const list of Object.values(village.markers)) {
    for (const m of list) {
      if (m.kind === "nav") continue;
      m.node.computeWorldMatrix(true);
      const p = m.node.getAbsolutePosition();
      plan.set(m.name, [Vector3.Dot(p, east), Vector3.Dot(p, village.north)]);
    }
  }
  return plan;
}

describe("layout village (spec 220d)", () => {
  it("has the same markers in the same places as the .glb village", async () => {
    const glbScene = new Scene(engine);
    const glb = addVillage(await loadVillageContainer(glbScene));
    const layoutScene = build();
    const fromGlb = groundPlan(glb);
    const fromLayout = groundPlan(layoutScene.village);
    // The river keeps feet out with blocks of its own now (220l); every other marker is where it was.
    const water = [...fromLayout.keys()].filter((n) => n.startsWith("block:water-"));
    expect(water.length).toBeGreaterThan(0);
    expect([...fromLayout.keys()].filter((n) => !water.includes(n)).sort()).toEqual(
      [...fromGlb.keys()].sort(),
    );
    for (const [name, [x, z]] of fromGlb) {
      const [lx, lz] = fromLayout.get(name)!;
      expect(Math.abs(lx - x) + Math.abs(lz - z), name).toBeLessThan(0.02);
    }
    // The land's separate ground, plaza and path meshes are now the layout's one ground (220k, 220l).
    expect(layoutScene.village.markers.nav.map((m) => m.name)).toEqual(["nav:ground"]);
    expect(layoutScene.problems).toEqual([]);
    layoutScene.village.remove();
    glbScene.dispose();
  });

  it("draws each model once, with one thin instance per placed copy", () => {
    const layoutScene = build();
    const oaks = data.layout.items.filter((i) => i.model === "tree-oak-1").length;
    const oakMeshes = scene.meshes.filter(
      (m): m is Mesh => m instanceof Mesh && m.name.startsWith("model:tree-oak-1:"),
    );
    expect(oaks).toBeGreaterThan(10);
    expect(oakMeshes.length).toBeGreaterThan(0);
    for (const mesh of oakMeshes) expect(mesh.thinInstanceCount).toBe(oaks);
    expect(layoutScene.village.casters.length).toBeLessThan(layoutScene.village.scenery.length + 1);
    layoutScene.village.remove();
  });

  it("puts a model's front (Blender's south) facing south at yaw 0, and turns clockwise with yaw", () => {
    // A point 1 m south of a model's origin at yaw 0 ends up 1 m west after a 90° turn.
    const m = itemMatrix({ position: [10, 0, 5], yaw: 90, pitch: 0, roll: 0, scale: [1, 1, 1] });
    const south = Vector3.TransformCoordinates(new Vector3(0, 0, -1), m);
    expect(south.x).toBeCloseTo(9);
    expect(south.z).toBeCloseTo(5);
    // The art kit homes' doors (on their south side) end up next to the village's door markers.
    const layoutScene = build();
    const door = layoutScene.village.markers.door.find((d) => d.name === "door:cottage-tom")!;
    const home = data.layout.items.find((i) => i.id === "cottage-tom-home")!;
    const tomDoor = data.catalog.get("cottage-tom")!.door!;
    const at = Vector3.TransformCoordinates(new Vector3(...tomDoor), itemMatrix(home));
    expect(Vector3.Distance(at, door.node.getAbsolutePosition())).toBeCloseTo(0.6, 1);
    layoutScene.village.remove();
  });

  it("moves, re-models and removes single items, and picks them", () => {
    const layoutScene = build(true);
    const item = data.layout.items.find((i) => i.model === "barrel")!;
    const moved: LayoutItem = { ...item, position: [60, 0, 60] };
    layoutScene.setItem(moved);
    layoutScene.refreshBounds();
    // The scripted barrel has real gaps between lid planks; aim off the central seam.
    const pick = scene.pickWithRay(
      new Ray(new Vector3(60.05, 20, 60.05), new Vector3(0, -1, 0), 50),
    );
    expect(pick && layoutScene.itemAt(pick)).toBe(item.id);

    layoutScene.setItem({ ...moved, model: "cart" });
    const barrels = scene.meshes.find((m): m is Mesh => m.name.startsWith("model:barrel:"))!;
    const barrelCount = data.layout.items.filter((i) => i.model === "barrel").length;
    expect(barrels.thinInstanceCount).toBe(barrelCount - 1);
    layoutScene.removeItem(item.id);
    const buckets = scene.meshes.find((m): m is Mesh => m.name.startsWith("model:cart:"))!;
    expect(buckets.thinInstanceCount).toBe(
      data.layout.items.filter((i) => i.model === "cart").length,
    );
    layoutScene.village.remove();
  });

  it("makes a walkable model (a bridge deck) part of the ground the navmesh reads", () => {
    const key = data.layout.items.find((i) => i.model.startsWith("kenney-"))!.model;
    const catalog = new Map(data.catalog);
    catalog.set(key, { ...catalog.get(key)!, walkable: true });
    const layoutScene = createLayoutScene(scene, data.layout, {
      catalog,
      models: (k) => models.get(k),
    });
    const walkable = layoutScene.village.markers.nav.filter((m) =>
      m.name.startsWith(`nav:walkable-${key}`),
    );
    expect(walkable.length).toBeGreaterThan(0);
    expect(scene.meshes.some((m) => m.name.startsWith(`model:${key}:`))).toBe(false);
    layoutScene.village.remove();
  });

  it("draws scatter layers as thin instances, thinning grass for lower presets", () => {
    const grass: LayoutScatter = {
      id: "meadow",
      name: "Meadow grass",
      models: ["grass-clump-1", "flowers-1"],
      instances: Array.from({ length: 200 }, (_, n) => [n % 2, n * 0.1, 0, 5, n * 7, 1]).flat(),
    };
    const rocks: LayoutScatter = {
      id: "rocks",
      name: "Rocks",
      models: ["rock-1"],
      instances: [0, 1, 0, 1, 0, 1.2, 0, 2, 0, 2, 90, 0.8],
    };
    const meshesOf = (prefix: string) =>
      scene.meshes.filter((m): m is Mesh => m instanceof Mesh && m.name.startsWith(prefix));
    const full = createLayoutScene(
      scene,
      { ...data.layout, scatter: [grass, rocks] },
      { catalog: data.catalog, models: (k) => models.get(k) },
    );
    for (const m of meshesOf("scatter:meadow:grass-clump-1:"))
      expect(m.thinInstanceCount).toBe(100);
    for (const m of meshesOf("scatter:rocks:")) expect(m.thinInstanceCount).toBe(2);
    // Rocks cast shadows; grass and flowers don't.
    const casters = new Set(full.village.casters.map((m) => m.name));
    expect([...casters].some((n) => n.startsWith("scatter:rocks:"))).toBe(true);
    expect([...casters].some((n) => n.startsWith("scatter:meadow:"))).toBe(false);
    // A changed layer is redrawn; a removed one leaves nothing.
    full.setScatter([{ ...grass, instances: grass.instances.slice(0, 6 * 10) }]);
    for (const m of meshesOf("scatter:meadow:grass-clump-1:")) expect(m.thinInstanceCount).toBe(5);
    expect(meshesOf("scatter:rocks:")).toEqual([]);
    full.village.remove();
    expect(meshesOf("scatter:")).toEqual([]);

    // The low preset's density keeps a stable share of a plants-only layer, and all of a rock layer.
    const [thinGrass] = scatterMatrices(grass, 0.25);
    expect(thinGrass!.length / 16).toBeGreaterThan(10);
    expect(thinGrass!.length / 16).toBeLessThan(45);
    expect(scatterMatrices(grass, 0.25)[0]).toEqual(thinGrass);
    const low = createLayoutScene(
      scene,
      { ...data.layout, scatter: [grass, rocks] },
      { catalog: data.catalog, models: (k) => models.get(k), scatterDensity: 0.25 },
    );
    for (const m of meshesOf("scatter:meadow:grass-clump-1:"))
      expect(m.thinInstanceCount).toBe(thinGrass!.length / 16);
    for (const m of meshesOf("scatter:rocks:")) expect(m.thinInstanceCount).toBe(2);
    low.village.remove();
  });

  it("reports models it doesn't know, and leaves nothing behind when removed", () => {
    const before = {
      meshes: scene.meshes.length,
      materials: scene.materials.length,
      textures: scene.textures.length,
      nodes: scene.transformNodes.length,
    };
    const layoutScene = createLayoutScene(
      scene,
      {
        ...data.layout,
        items: [
          ...data.layout.items,
          { ...data.layout.items[1]!, id: "ghost", model: "no-such-model" },
        ],
      },
      { catalog: data.catalog, models: (key) => models.get(key) },
    );
    expect(layoutScene.problems).toEqual([`model "no-such-model" isn't in the catalog`]);
    expect(scene.meshes.length).toBeGreaterThan(before.meshes);
    layoutScene.village.remove();
    expect({
      meshes: scene.meshes.length,
      materials: scene.materials.length,
      textures: scene.textures.length,
      nodes: scene.transformNodes.length,
    }).toEqual(before);
  });
});
