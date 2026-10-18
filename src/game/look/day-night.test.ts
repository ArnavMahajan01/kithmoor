import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { Scene } from "@babylonjs/core/scene";
import { describe, expect, it } from "vitest";
import { addLighting } from "./lighting";
import { addDayNight, daylightAt } from "./day-night";

describe("clock lighting (228)", () => {
  it("wraps continuously at midnight, gives orange dusk and blue night", () => {
    expect(daylightAt(1440)).toEqual(daylightAt(0));
    expect(daylightAt(1439).sky.r).toBeCloseTo(daylightAt(0).sky.r);
    const dusk = daylightAt(1100),
      night = daylightAt(0);
    expect(dusk.sun.r).toBeGreaterThan(dusk.sun.b);
    expect(night.sky.b).toBeGreaterThan(night.sky.r);
    expect(daylightAt(720).intensity).toBeGreaterThan(night.intensity);
  });
  it("eases clock changes, switches instantly with reduced motion, glows without extra lights and restores source materials", () => {
    const engine = new NullEngine();
    const scene = new Scene(engine);
    const mesh = CreateBox("window", {}, scene);
    const material = new PBRMaterial("glass", scene);
    mesh.material = material;
    const lighting = addLighting(scene, {
      north: new Vector3(0, 0, 1),
      shadows: "low",
      casters: [mesh],
      receivers: [mesh],
    });
    let minute = 720,
      reduced = false;
    const cycle = addDayNight(scene, lighting, {
      minute: () => minute,
      north: new Vector3(0, 0, 1),
      meshes: [mesh],
      reducedMotion: () => reduced,
      linearSky: false,
    });
    expect((mesh.material as PBRMaterial).emissiveColor).toEqual(Color3.Black());
    minute = 0;
    cycle.update(0.1);
    expect(lighting.sun.intensity).toBeGreaterThan(0);
    reduced = true;
    cycle.update(0);
    expect(lighting.sun.intensity).toBe(0);
    expect(scene.clearColor.b).toBeGreaterThan(scene.clearColor.r);
    expect((mesh.material as PBRMaterial).emissiveColor.r).toBeGreaterThan(0);
    expect(lighting.shadows?.getDarkness()).toBe(1);
    expect(scene.lights).toHaveLength(2);
    minute = 720;
    cycle.update(0);
    expect(lighting.sun.intensity).toBe(1.4);
    cycle.dispose();
    expect(mesh.material).toBe(material);
    lighting.dispose();
    scene.dispose();
    engine.dispose();
  });
});
