import { AssetContainer } from "@babylonjs/core/assetContainer";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { afterEach, describe, expect, it } from "vitest";
import { testGame, type TestGame } from "../test-context";
import { createWorldState } from "./world-state";

let game: TestGame | null = null;
afterEach(() => {
  game?.dispose();
  game = null;
});

/** A stand-in for the crate model: one box with a material, in a container that is not in the scene. */
function crateContainer(t: TestGame): AssetContainer {
  const container = new AssetContainer(t.context.scene);
  const box = CreateBox("box", { size: 0.25 }, t.context.scene);
  box.material = new StandardMaterial("box-material", t.context.scene);
  container.meshes.push(box);
  container.materials.push(box.material);
  container.removeAllFromScene();
  return container;
}

describe("world state (specs 211 and 215)", () => {
  it("starts the sim client, waits for ready, then builds the scene", async () => {
    game = testGame();
    game.context.assets.setModel("crate", crateContainer(game));
    const world = createWorldState(game.context);
    const { scene } = game.context;
    expect(scene.meshes).toHaveLength(0);

    await world.enter();
    expect(world.services?.ready.seed).toBe(1);
    expect(world.services?.ready.people.length).toBe(3);
    expect(scene.activeCamera?.name).toBe("world-camera");
    expect(scene.lights).toHaveLength(1);
    expect(scene.meshes.map((m) => m.name)).toEqual(["crate:box"]);
  });

  it("receives snapshots from the worker", async () => {
    game = testGame();
    const world = createWorldState(game.context);
    await world.enter();
    const host = game.workers[0]?.host;
    for (let i = 0; i < 10; i += 1) host?.step();
    expect(world.services?.snapshotCount).toBeGreaterThanOrEqual(4);
    expect(world.services?.latest?.time.day).toBe(1);
  });

  it("disposes everything it made and stops the sim when it exits", async () => {
    game = testGame();
    game.context.assets.setModel("crate", crateContainer(game));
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
    // The model itself stays loaded for the next time the world is entered.
    expect(game.context.assets.hasModel("crate")).toBe(true);
    await expect(world.enter()).resolves.toBeUndefined();
    expect(scene.meshes).toHaveLength(1);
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
