import { afterEach, describe, expect, it, vi } from "vitest";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { objectId } from "@shared/ids";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { testGame, type TestGame } from "../test-context";
import { loadGlbFile, loadVillageContainer } from "../map/test-village";
import { createWorldState } from "../states/world-state";
import { createPlayerActor } from "./player-actor";

let game: TestGame | undefined;
afterEach(() => {
  game?.dispose();
  game = undefined;
  vi.unstubAllGlobals();
});

describe("player model (229)", () => {
  it("loads the shipped model on the real village navmesh, casts shadows, and survives re-entry", async () => {
    game = testGame();
    const { scene, assets } = game.context;
    const container = await loadGlbFile(scene, "assets/art/characters/reference-humans/cloaked-traveler.glb");
    assets.setModel("player", container);
    assets.setModel("village", await loadVillageContainer(scene));
    const world = createWorldState(game.context);
    const before = { materials: scene.materials.length, textures: scene.textures.length };
    await world.enter();
    const player = world.services!.player!;
    expect(player).not.toBeNull();
    expect(world.services!.places!.navmesh!.isWalkable(player.position)).toBe(true);
    expect(
      Vector3.Distance(player.position, world.services!.places!.spawns.playerStart.position),
    ).toBeLessThan(0.01);
    expect(player.meshes.length).toBeGreaterThan(0);
    expect(player.meshes.every((mesh) => mesh.receiveShadows)).toBe(true);
    const shadows = scene.getLightByName("sun")?.getShadowGenerator()?.getShadowMap()?.renderList;
    for (const mesh of player.meshes) expect(shadows).toContain(mesh);
    expect(scene.animationGroups.filter((group) => group.isPlaying)).toHaveLength(2);
    expect(player.animator?.walkWeight).toBe(0);
    const bounds = player.root.getHierarchyBoundingVectors(true);
    expect(bounds.max.y - bounds.min.y).toBeCloseTo(1.6, 1);
    expect(bounds.min.y).toBeCloseTo(player.position.y, 2);
    world.exit();
    expect(scene.meshes).toHaveLength(0);
    expect(scene.transformNodes).toHaveLength(0);
    expect(scene.animationGroups).toHaveLength(0);
    expect(scene.materials.length).toBe(before.materials);
    expect(scene.textures.length).toBe(before.textures);
    expect(container.meshes.every((mesh) => !mesh.isDisposed())).toBe(true);
    await world.enter();
    expect(world.services!.player!.meshes.length).toBeGreaterThan(0);
    world.exit();
  }, 15000);

  it("refuses a spawn with no nearby walkable ground before copying the model", () => {
    game = testGame();
    expect(() =>
      createPlayerActor({
        assets: game!.context.assets,
        spawn: { name: "spawn:player-start", position: Vector3.Zero(), facing: null },
        north: new Vector3(0, 0, 1),
        navmesh: { closestPoint: () => null } as never,
        shadows: null,
      }),
    ).toThrow("no walkable player spawn");
    expect(game.context.scene.transformNodes).toHaveLength(0);
  });
});

it("routes keyboard presses through world services and shares the selected target with its marker (236)", async () => {
  game = testGame();
  const { scene, assets, engine } = game.context;
  assets.setModel("player", await loadGlbFile(scene, "assets/art/characters/reference-humans/cloaked-traveler.glb"));
  assets.setModel("village", await loadVillageContainer(scene));
  const keyboard = new EventTarget();
  vi.stubGlobal("window", keyboard);
  vi.spyOn(engine, "getDeltaTime").mockReturnValue(100);
  const world = createWorldState(game.context);
  await world.enter();
  const { player, interaction } = world.services!;
  player!.root.rotation.y = 0;
  const target = CreateBox("interaction-fixture", { size: 0.2 }, scene);
  target.position.copyFrom(player!.position).addInPlace(new Vector3(0, 0, 1));
  const id = objectId("obj:fixture");
  interaction!.register({ id, kind: "object", position: () => target.position });
  const listener = vi.fn();
  interaction!.onInteract(listener);
  const press = (code: string, repeat = false) =>
    keyboard.dispatchEvent(Object.assign(new Event("keydown"), { code, repeat }));
  press("KeyE");
  scene.onBeforeRenderObservable.notifyObservers(scene);
  expect(listener).toHaveBeenCalledTimes(1);
  expect(listener).toHaveBeenLastCalledWith({ type: "interact", targetId: id, kind: "object" });
  expect(scene.getMeshByName("interact-marker")?.isEnabled()).toBe(true);
  press("KeyE", true);
  scene.onBeforeRenderObservable.notifyObservers(scene);
  expect(listener).toHaveBeenCalledTimes(1);
  world.services!.setInputSuspended(true);
  press("Space");
  press("KeyW");
  const before = player!.position.clone();
  scene.onBeforeRenderObservable.notifyObservers(scene);
  expect(Vector3.Distance(before, player!.position)).toBeLessThan(0.001);
  expect(listener).toHaveBeenCalledTimes(1);
  world.exit();
  target.dispose();
  expect(scene.getMeshByName("interact-marker")).toBeNull();
}, 15000);
