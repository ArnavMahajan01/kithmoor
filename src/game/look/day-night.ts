import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import type { Scene } from "@babylonjs/core/scene";
import { fitShadowFrustum, sunDirection, type Lighting } from "./lighting";

interface Palette {
  readonly minute: number;
  readonly sun: string;
  readonly fill: string;
  readonly sky: string;
  readonly intensity: number;
  readonly ambient: number;
  readonly exposure: number;
  readonly night: number;
}
const PALETTE: readonly Palette[] = [
  {
    minute: 0,
    sun: "#8ba5df",
    fill: "#7294d8",
    sky: "#182d52",
    intensity: 0,
    ambient: 0.36,
    exposure: 0.85,
    night: 1,
  },
  {
    minute: 300,
    sun: "#eaa17b",
    fill: "#8c9bbe",
    sky: "#716c8b",
    intensity: 0,
    ambient: 0.35,
    exposure: 0.9,
    night: 1,
  },
  {
    minute: 390,
    sun: "#ffd3a0",
    fill: "#bed5ef",
    sky: "#e9bc9e",
    intensity: 0.85,
    ambient: 0.45,
    exposure: 1,
    night: 0,
  },
  {
    minute: 720,
    sun: "#fff8e5",
    fill: "#bfe3f5",
    sky: "#bfe3f5",
    intensity: 1.4,
    ambient: 0.45,
    exposure: 1,
    night: 0,
  },
  {
    minute: 1020,
    sun: "#ffc389",
    fill: "#acbfdc",
    sky: "#e4af8c",
    intensity: 0.9,
    ambient: 0.4,
    exposure: 1,
    night: 0,
  },
  {
    minute: 1110,
    sun: "#ff9a63",
    fill: "#7c8dbc",
    sky: "#b77471",
    intensity: 0.18,
    ambient: 0.36,
    exposure: 0.95,
    night: 0.65,
  },
  {
    minute: 1200,
    sun: "#8ba5df",
    fill: "#7294d8",
    sky: "#182d52",
    intensity: 0,
    ambient: 0.36,
    exposure: 0.85,
    night: 1,
  },
  {
    minute: 1440,
    sun: "#8ba5df",
    fill: "#7294d8",
    sky: "#182d52",
    intensity: 0,
    ambient: 0.36,
    exposure: 0.85,
    night: 1,
  },
];
export interface Daylight {
  sun: Color3;
  fill: Color3;
  sky: Color3;
  intensity: number;
  ambient: number;
  exposure: number;
  night: number;
  elevation: number;
  bearing: number;
}

/** Continuous visual palette from the worker's minute, including the midnight wrap. O(palette size). */
export function daylightAt(minute: number): Daylight {
  const m = ((minute % 1440) + 1440) % 1440;
  const index = PALETTE.findIndex((p) => p.minute > m);
  const a = PALETTE[index - 1]!,
    b = PALETTE[index]!;
  const t = (m - a.minute) / (b.minute - a.minute);
  const mix = (x: number, y: number) => x + (y - x) * t;
  const colour = (x: string, y: string) =>
    Color3.Lerp(Color3.FromHexString(x), Color3.FromHexString(y), t);
  return {
    sun: colour(a.sun, b.sun),
    fill: colour(a.fill, b.fill),
    sky: colour(a.sky, b.sky),
    intensity: mix(a.intensity, b.intensity),
    ambient: mix(a.ambient, b.ambient),
    exposure: mix(a.exposure, b.exposure),
    night: mix(a.night, b.night),
    elevation: Math.max(4, 58 * Math.sin(((m - 360) * Math.PI) / 720)),
    bearing: 90 + (m - 360) / 4,
  };
}

/** Clock-driven lighting only. Does not advance or write simulation time, add object lights, or infer object state. */
export function addDayNight(
  scene: Scene,
  lighting: Lighting,
  options: {
    readonly minute: () => number;
    readonly north: Vector3;
    readonly meshes: readonly AbstractMesh[];
    readonly reducedMotion: () => boolean;
    readonly linearSky: boolean;
    readonly onNight?: (amount: number) => void;
  },
) {
  const oldSky = scene.clearColor.clone(),
    oldExposure = scene.imageProcessingConfiguration.exposure;
  // Frozen materials can skip rebinding light uniforms. Geometry stays frozen; lighting materials must be live.
  const frozen = new Set(options.meshes.flatMap((m) => (m.material?.isFrozen ? [m.material] : [])));
  for (const material of frozen) material.unfreeze();
  const copies = new Map<PBRMaterial, PBRMaterial>();
  const originals = new Map<AbstractMesh, PBRMaterial>();
  const emissions = new Map<PBRMaterial, Color3>();
  for (const mesh of options.meshes) {
    const material = mesh.material;
    if (!(material instanceof PBRMaterial)) continue;
    if (
      !/glass|glow|lamp|lantern|window/i.test(material.name) &&
      material.emissiveColor.r + material.emissiveColor.g + material.emissiveColor.b === 0
    )
      continue;
    let copy = copies.get(material);
    if (!copy) {
      copy = material.clone(`night:${material.name}`)!;
      copy.unfreeze();
      copies.set(material, copy);
      emissions.set(
        copy,
        material.emissiveColor.r + material.emissiveColor.g + material.emissiveColor.b > 0
          ? material.emissiveColor.clone()
          : Color3.FromHexString("#ffbc68").toLinearSpace(),
      );
    }
    originals.set(mesh, material);
    mesh.material = copy;
  }
  let current: Daylight | undefined;
  let shadowDirection = Vector3.Zero();
  function update(dt: number) {
    const goal = daylightAt(options.minute());
    const k = !current || options.reducedMotion() ? 1 : 1 - Math.exp(-Math.max(0, dt) * 3);
    if (current && k < 1) {
      const mix = (a: number, b: number) => a + (b - a) * k;
      const sun = Color3.Lerp(current.sun, goal.sun, k),
        fill = Color3.Lerp(current.fill, goal.fill, k),
        sky = Color3.Lerp(current.sky, goal.sky, k);
      // Blend direction vectors, not compass angles, so midnight cannot send the sun spinning backwards.
      current = {
        ...goal,
        sun,
        fill,
        sky,
        intensity: mix(current.intensity, goal.intensity),
        ambient: mix(current.ambient, goal.ambient),
        exposure: mix(current.exposure, goal.exposure),
        night: mix(current.night, goal.night),
      };
    } else current = goal;
    const direction = sunDirection(options.north, goal.elevation, goal.bearing);
    lighting.sun.direction =
      k === 1 ? direction : Vector3.Lerp(lighting.sun.direction, direction, k).normalize();
    lighting.sun.diffuse = current.sun;
    lighting.sun.specular = current.sun.scale(0.4);
    lighting.sun.intensity = current.intensity;
    lighting.fill.diffuse = current.fill;
    lighting.fill.groundColor = Color3.FromHexString("#2b4566");
    lighting.fill.intensity = current.ambient;
    let sky = new Color4(current.sky.r, current.sky.g, current.sky.b, 1);
    if (options.linearSky) sky = sky.toLinearSpace();
    scene.clearColor = sky;
    scene.imageProcessingConfiguration.exposure = current.exposure;
    for (const [material, emission] of emissions)
      material.emissiveColor = emission.scale(current.night * 1.25);
    options.onNight?.(current.night);
    lighting.shadows?.setDarkness(1 - Math.min(1, current.intensity / 0.6));
    if (
      current.intensity > 0.01 &&
      Vector3.DistanceSquared(shadowDirection, lighting.sun.direction) > 0.0003
    ) {
      fitShadowFrustum(lighting.sun, options.meshes);
      lighting.shadows?.getShadowMap()?.resetRefreshCounter();
      shadowDirection = lighting.sun.direction.clone();
    }
  }
  update(0);
  const observer = scene.onBeforeRenderObservable.add(() =>
    update(scene.getEngine().getDeltaTime() / 1000),
  );
  return {
    update,
    dispose() {
      scene.onBeforeRenderObservable.remove(observer);
      for (const [mesh, material] of originals) if (!mesh.isDisposed()) mesh.material = material;
      for (const [source, copy] of copies) {
        const shared = new Set(source.getActiveTextures());
        const owned = copy.getActiveTextures().filter((t) => !shared.has(t));
        copy.dispose(false, false);
        for (const texture of owned) texture.dispose();
      }
      for (const material of frozen) material.freeze();
      scene.clearColor = oldSky;
      scene.imageProcessingConfiguration.exposure = oldExposure;
    },
  };
}
