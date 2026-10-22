import { describe, it, expect } from "vitest";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Scene } from "@babylonjs/core/scene";
import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial";
import { createAssetStore } from "../assets/asset-store";
import { loadGlbFile } from "../map/test-village";
import { createObjectModels } from "./object-model";
import { createObjectEffects } from "./property-visuals";
import { GRAPHICS_PRESETS } from "../graphics-settings";
import { starterObjects, LANTERN, RELIQUARY } from "@content/objects";

it("isolates wet/glowing materials and switches named children without changing the source", async () => {
  const engine = new NullEngine();
  const scene = new Scene(engine);
  const assets = createAssetStore();
  const lantern = starterObjects.find((o) => o.id === LANTERN)!,
    chest = starterObjects.find((o) => o.id === RELIQUARY)!;
  for (const object of [lantern, chest])
    assets.setModel(
      object.modelKey!,
      await loadGlbFile(scene, `assets/art/objects/${object.modelKey}.glb`),
    );
  const pool = createObjectModels(scene, assets);
  const dry = pool.create(lantern, {})!,
    wet = pool.create(lantern, { wet: true, lit: true })!,
    dryAgain = pool.create(lantern, {})!;
  const a = dry.meshes[0]!.material as PBRMaterial,
    b = wet.meshes[0]!.material as PBRMaterial;
  expect(a).not.toBe(b);
  expect(b.roughness).toBe(0.22);
  // The dry copy keeps the model's own roughness (the lantern's iron, 0.5); only the wet copy changes.
  expect(a.roughness).toBeCloseTo(0.5);
  expect(b.emissiveColor.r).toBeGreaterThan(0);
  expect(a.emissiveColor.r).toBe(0);
  expect(dryAgain.meshes[0]!.material).toBe(a);
  const closed = pool.create(chest, {})!,
    open = pool.create(chest, { open: true, broken: true })!;
  const lid = open.root.getChildTransformNodes(false).find((n) => n.name.includes("lid"))!;
  expect(lid.rotation.x).toBeCloseTo(1.25);
  expect(open.meshes.find((n) => n.name.includes("breakable"))!.isEnabled()).toBe(false);
  expect(closed.meshes.find((n) => n.name.includes("breakable"))!.isEnabled()).toBe(true);
  for (const model of [dry, wet, dryAgain, closed, open]) model.dispose();
  pool.dispose();
  assets.dispose();
  scene.dispose();
  engine.dispose();
});

describe("effect budgets", () => {
  it("omits lights and drips on Low; Medium effects stop and dispose cleanly", async () => {
    const engine = new NullEngine(),
      scene = new Scene(engine),
      assets = createAssetStore();
    const data = starterObjects.find((o) => o.id === LANTERN)!;
    assets.setModel(
      data.modelKey!,
      await loadGlbFile(scene, `assets/art/objects/${data.modelKey}.glb`),
    );
    const pool = createObjectModels(scene, assets),
      model = pool.create(data, { lit: true, wet: true })!;
    const low = createObjectEffects(
      model.root,
      data.looks,
      { lit: true, wet: true },
      GRAPHICS_PRESETS.low,
    );
    expect(scene.lights).toHaveLength(0);
    expect(scene.particleSystems).toHaveLength(0);
    low.dispose();
    const medium = createObjectEffects(
      model.root,
      data.looks,
      { lit: true, wet: true },
      GRAPHICS_PRESETS.medium,
    );
    expect(scene.lights).toHaveLength(1);
    expect(scene.particleSystems).toHaveLength(1);
    medium.update(true, false);
    expect(scene.particleSystems[0]!.updateSpeed).toBe(0);
    medium.update(false, false, false);
    expect(scene.lights[0]!.isEnabled()).toBe(false);
    medium.dispose();
    expect(scene.lights).toHaveLength(0);
    expect(scene.particleSystems).toHaveLength(0);
    model.dispose();
    pool.dispose();
    assets.dispose();
    scene.dispose();
    engine.dispose();
  });
});
