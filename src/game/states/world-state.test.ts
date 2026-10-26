import { afterEach, describe, expect, it } from "vitest";
import { RELIQUARY } from "@content/objects";
import { readFileSync } from "node:fs";
import {
  CATALOG_KEY,
  GROUND_HEIGHTS_KEY,
  GROUND_PAINT_KEY,
  LAYOUT_KEY,
} from "../map/layout-village";
import {
  loadLayoutModels,
  loadVillageContainer,
  readLayoutVillageFiles,
} from "../map/test-village";
import { testGame, type TestGame } from "../test-context";
import { createWorldState } from "./world-state";

let game: TestGame | null = null;
afterEach(() => {
  game?.dispose();
  game = null;
});

/** A test game with the real village loaded into its asset store, as the loading state would. */
async function withVillage(): Promise<TestGame> {
  const t = testGame();
  t.context.assets.setModel("village", await loadVillageContainer(t.context.scene));
  return t;
}

/** A test game with the layout village's texts and models in its store, as the loading state leaves them (220d). */
async function withLayoutVillage(): Promise<TestGame> {
  const t = testGame();
  const { assets, scene } = t.context;
  assets.setText(LAYOUT_KEY, readFileSync("assets/maps/village.layout.json", "utf8"));
  assets.setText(CATALOG_KEY, readFileSync("assets/models/catalog.json", "utf8"));
  const data = readLayoutVillageFiles();
  for (const [key, container] of await loadLayoutModels(scene, data))
    assets.setModel(key, container);
  const g = data.layout.ground!;
  const bytes = (path: string) => {
    const b = readFileSync(`assets/maps/${path}`);
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  };
  assets.setBinary(GROUND_HEIGHTS_KEY, bytes(g.heights));
  assets.setBinary(GROUND_PAINT_KEY, bytes(g.paint));
  return t;
}

describe("world state (specs 211, 215, 219 and 220d)", () => {
  it("builds the village from its layout when the layout was loaded, and takes it down again", async () => {
    game = await withLayoutVillage();
    const world = createWorldState(game.context);
    const { scene } = game.context;
    const before = { materials: scene.materials.length, textures: scene.textures.length };
    await world.enter();
    const village = world.services?.village;
    expect(village?.markers.zone).toHaveLength(16);
    expect(village?.north.z).toBe(1);
    expect(village?.markers.nav.map((m) => m.name)).toEqual(["nav:ground"]);
    expect(scene.meshes.some((m) => m.name === "water:river-water")).toBe(true);
    expect(scene.meshes.some((m) => m.name.startsWith("model:cottage-mara:"))).toBe(true);
    expect(scene.lights.map((l) => l.name).sort()).toEqual(["sky-fill", "sun"]);
    // What the markers mean (specs 221–225).
    const places = world.services?.places;
    expect(places?.navmesh?.isWalkable(places.spawns.playerStart.position)).toBe(true);
    expect(places?.zones).toHaveLength(16);
    expect(places?.spawns.anchors.size).toBe(16);
    expect(places?.objects.points.has(RELIQUARY)).toBe(true);
    world.exit();
    expect(scene.meshes).toHaveLength(0);
    // The scene's own default material (made once, for the invisible zone boxes) stays with the scene.
    expect(scene.materials.filter((m) => m !== scene.defaultMaterial).length).toBe(
      before.materials,
    );
    expect(scene.textures.length).toBe(before.textures);
  }, 15_000);

  it("starts the sim client, waits for ready, then shows the village under the follow camera", async () => {
    game = await withVillage();
    const world = createWorldState(game.context);
    const { scene } = game.context;
    expect(scene.meshes).toHaveLength(0);

    await world.enter();
    expect(world.services?.ready.seed).toBe(1);
    expect(world.services?.ready.people.length).toBe(10);
    expect(world.services?.latest?.actors.length).toBe(9);
    expect(scene.activeCamera?.name).toBe("follow-camera");
    expect(scene.lights.map((l) => l.name).sort()).toEqual(["sky-fill", "sun"]);
    expect(scene.meshes.some((m) => m.name.startsWith("scenery-chapel"))).toBe(true);
    expect(world.services?.village?.markers.zone).toHaveLength(10);
  });

  it("receives snapshots from the worker", async () => {
    game = testGame();
    const world = createWorldState(game.context);
    await world.enter();
    const host = game.workers[0]?.host;
    for (let i = 0; i < 10; i += 1) host?.step();
    expect(world.services?.snapshotCount).toBeGreaterThanOrEqual(4);
    expect(world.services?.latest?.time.day).toBe(1);
    // Without a village model it still starts, with the camera over the origin.
    expect(world.services?.village).toBeNull();
    expect(game.context.scene.activeCamera?.name).toBe("follow-camera");
  });

  it("removes everything it added and stops the sim when it exits, and can enter again", async () => {
    game = await withVillage();
    const world = createWorldState(game.context);
    const { scene } = game.context;
    const before = { materials: scene.materials.length, textures: scene.textures.length };
    await world.enter();
    world.exit();

    expect(world.services).toBeNull();
    expect(game.workers[0]?.terminated).toBe(true);
    expect(scene.meshes).toHaveLength(0);
    expect(scene.lights).toHaveLength(0);
    expect(scene.cameras).toHaveLength(0);
    expect(scene.transformNodes).toHaveLength(0);
    expect(scene.materials.length).toBe(before.materials);
    expect(scene.textures.length).toBe(before.textures);
    // The village stays loaded for the next time the world is entered.
    expect(game.context.assets.hasModel("village")).toBe(true);
    await expect(world.enter()).resolves.toBeUndefined();
    expect(scene.meshes.length).toBeGreaterThan(20);
  });

  it("builds nothing if it exits while the worker is starting", async () => {
    game = testGame();
    const world = createWorldState(game.context);
    const entering = world.enter();
    world.exit();
    await Promise.resolve(entering).catch(() => {});
    expect(game.context.scene.cameras).toHaveLength(0);
    expect(world.services).toBeNull();
  });
});
