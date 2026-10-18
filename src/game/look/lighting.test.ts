import "@babylonjs/core/Materials/standardMaterial";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { CreateGround } from "@babylonjs/core/Meshes/Builders/groundBuilder";
import { Scene } from "@babylonjs/core/scene";
import { describe, expect, it } from "vitest";
import {
  addLighting,
  fitShadowFrustum,
  LIGHT_COLOURS,
  SHADOW_MAPS,
  SUN,
  sunDirection,
} from "./lighting";

const north = new Vector3(0, 0, -1);

function scene() {
  const s = new Scene(new NullEngine());
  const ground = CreateGround("ground", { width: 60, height: 40 }, s);
  const house = CreateBox("house", { size: 6 }, s);
  house.position.y = 3;
  return { s, ground, house };
}

describe("the sun and the sky fill (spec 220)", () => {
  it("shines down from the sun's bearing", () => {
    const d = sunDirection(north, 45, 180); // a sun due south, 45° up
    expect(d.y).toBeCloseTo(-Math.SQRT1_2);
    expect(Vector3.Dot(d, north)).toBeCloseTo(Math.SQRT1_2); // light travels north, away from a southern sun
    const east = sunDirection(north, 0, 90);
    expect(east.y).toBeCloseTo(0);
    expect(Vector3.Dot(east, north)).toBeCloseTo(0);
    expect(sunDirection(north).y).toBeCloseTo(-Math.sin((SUN.elevation * Math.PI) / 180));
  });

  it("uses the palette's sun, fill and shadow tint", () => {
    const { s, ground, house } = scene();
    const light = addLighting(s, {
      north,
      shadows: "off",
      casters: [house],
      receivers: [house, ground],
    });
    expect(light.sun.diffuse.toHexString()).toBe(LIGHT_COLOURS.sun.toUpperCase());
    expect(light.fill.diffuse.toHexString()).toBe(LIGHT_COLOURS.fill.toUpperCase());
    expect(light.fill.groundColor.toHexString()).toBe(LIGHT_COLOURS.shadowTint.toUpperCase());
    expect(light.shadows).toBeNull();
    expect(ground.receiveShadows).toBe(false);
    light.dispose();
    expect(s.lights).toHaveLength(0);
    s.dispose();
  });

  it("makes shadows sized by quality, cast by the casters and shown on the receivers", () => {
    const { s, ground, house } = scene();
    const light = addLighting(s, {
      north,
      shadows: "medium",
      casters: [house],
      receivers: [house, ground],
    });
    expect(light.shadows?.mapSize).toBe(SHADOW_MAPS.medium.size);
    expect(light.shadows?.getShadowMap()?.renderList?.map((m) => m.name)).toEqual(["house"]);
    // (PCF filtering needs WebGL 2, which the test engine lacks, so it is checked in the browser, not here.)
    expect([house.receiveShadows, ground.receiveShadows]).toEqual([true, true]);
    light.dispose();
    expect([house.receiveShadows, ground.receiveShadows]).toEqual([false, false]);
    s.dispose();
  });

  it("fits the shadow camera around everything, with the sun standing back along its direction", () => {
    const { s, ground, house } = scene();
    const light = addLighting(s, { north, shadows: "low", casters: [house], receivers: [ground] });
    fitShadowFrustum(light.sun, [house, ground]);
    const { sun } = light;
    expect(sun.autoUpdateExtends).toBe(false);
    // The ground is 60 x 40 and the house 6 tall: a sphere of radius about 36 holds them.
    expect(sun.orthoRight).toBeGreaterThan(36);
    expect(sun.orthoRight).toBeLessThan(37);
    expect(sun.shadowMaxZ).toBeGreaterThan(2 * sun.orthoRight);
    expect(Vector3.Dot(sun.position.normalizeToNew(), sun.direction)).toBeLessThan(-0.99);
    light.dispose();
    s.dispose();
  });
});
