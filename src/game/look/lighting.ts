import "@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { ShadowGenerator } from "@babylonjs/core/Lights/Shadows/shadowGenerator";
import { RenderTargetTexture } from "@babylonjs/core/Materials/Textures/renderTargetTexture";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import type { Scene } from "@babylonjs/core/scene";
import type { ShadowQuality } from "../graphics-settings";

// The light of the sunlit-miniature look (spec 220; context/ui-context.md -> Lighting and the look): one warm sun and a
// sky-blue hemisphere fill. Shadows are never black: where the sun doesn't reach, only the sky fill lights a surface,
// so shadows take its cool blue, darkened towards the shadow tint on the hemisphere's ground side. Day and night
// starts from these defaults; day-night.ts moves it with the simulation clock (228).

export const LIGHT_COLOURS = {
  sun: "#fff1c9",
  fill: "#bfe3f5",
  /** The fill's ground side: what lights downward faces and the shadowed side of things. */
  shadowTint: "#2b4566",
} as const;

/** The sun: height above the horizon, and its compass bearing (0 = north, 90 = east), both in degrees. */
export const SUN = { elevation: 48, bearing: 140, intensity: 1.4 } as const;
export const FILL_INTENSITY = 0.45;

/** Shadow map size and filtering per quality; "off" has no shadow generator at all. */
export const SHADOW_MAPS: Readonly<
  Record<Exclude<ShadowQuality, "off">, { size: number; filter: number }>
> = {
  low: { size: 1024, filter: ShadowGenerator.QUALITY_LOW },
  medium: { size: 2048, filter: ShadowGenerator.QUALITY_MEDIUM },
  high: { size: 4096, filter: ShadowGenerator.QUALITY_HIGH },
};

export interface Lighting {
  readonly sun: DirectionalLight;
  readonly fill: HemisphericLight;
  /** Null when shadows are off. */
  readonly shadows: ShadowGenerator | null;
  dispose(): void;
}

/**
 * Where the sunlight travels, given north on the ground: from a sun at `bearing` and `elevation` towards the ground.
 * The world's axes are measured (north from the village scene), not assumed.
 */
export function sunDirection(
  north: Vector3,
  elevation: number = SUN.elevation,
  bearing: number = SUN.bearing,
): Vector3 {
  const n = new Vector3(north.x, 0, north.z).normalize();
  const east = Vector3.Cross(Vector3.Up(), n).normalize();
  const el = (elevation * Math.PI) / 180;
  const az = (bearing * Math.PI) / 180;
  const towardsSun = n
    .scale(Math.cos(az) * Math.cos(el))
    .add(east.scale(Math.sin(az) * Math.cos(el)))
    .add(Vector3.Up().scale(Math.sin(el)));
  return towardsSun.normalize().scale(-1);
}

/**
 * Fits the sun's shadow camera around `meshes` once, by hand: a sphere around all of them, with the sun standing back
 * along its direction. Babylon's automatic fitting (`autoUpdateExtends`) would redo this every frame for a scene that
 * never moves. Time O(M) for M meshes.
 */
export function fitShadowFrustum(sun: DirectionalLight, meshes: readonly AbstractMesh[]): void {
  const min = new Vector3(Infinity, Infinity, Infinity);
  const max = new Vector3(-Infinity, -Infinity, -Infinity);
  for (const mesh of meshes) {
    const box = mesh.getBoundingInfo().boundingBox;
    min.minimizeInPlace(box.minimumWorld);
    max.maximizeInPlace(box.maximumWorld);
  }
  if (!Number.isFinite(min.x)) return;
  const centre = Vector3.Center(min, max);
  const radius = Vector3.Distance(min, max) / 2;
  sun.autoUpdateExtends = false;
  sun.autoCalcShadowZBounds = false;
  sun.position = centre.subtract(sun.direction.normalizeToNew().scale(radius + 10));
  sun.shadowMinZ = 1;
  sun.shadowMaxZ = 2 * radius + 20;
  sun.orthoLeft = -radius;
  sun.orthoRight = radius;
  sun.orthoBottom = -radius;
  sun.orthoTop = radius;
}

/**
 * Adds the sun, the fill and (unless off) soft sun shadows: `casters` cast them, `receivers` show them. The shadow
 * camera is fitted around both once. Time O(M) for M meshes.
 */
export function addLighting(
  scene: Scene,
  options: {
    readonly north: Vector3;
    readonly shadows: ShadowQuality;
    readonly casters: readonly AbstractMesh[];
    readonly receivers: readonly AbstractMesh[];
  },
): Lighting {
  const sun = new DirectionalLight("sun", sunDirection(options.north), scene);
  sun.diffuse = Color3.FromHexString(LIGHT_COLOURS.sun);
  sun.specular = Color3.FromHexString(LIGHT_COLOURS.sun).scale(0.4);
  sun.intensity = SUN.intensity;

  const fill = new HemisphericLight("sky-fill", Vector3.Up(), scene);
  fill.diffuse = Color3.FromHexString(LIGHT_COLOURS.fill);
  fill.groundColor = Color3.FromHexString(LIGHT_COLOURS.shadowTint);
  fill.specular = Color3.Black();
  fill.intensity = FILL_INTENSITY;

  let shadows: ShadowGenerator | null = null;
  if (options.shadows !== "off") {
    const map = SHADOW_MAPS[options.shadows];
    shadows = new ShadowGenerator(map.size, sun);
    shadows.usePercentageCloserFiltering = true;
    shadows.filteringQuality = map.filter;
    shadows.bias = 0.0015;
    shadows.normalBias = 0.03;
    // The fill lights the shadowed side, so shadows stay cool blue; nothing extra darkens them.
    shadows.setDarkness(0);
    fitShadowFrustum(sun, [...options.casters, ...options.receivers]);
    for (const mesh of options.casters) shadows.addShadowCaster(mesh, false);
    for (const mesh of options.receivers) mesh.receiveShadows = true;
    // The village doesn't move, so the map is drawn once, as soon as the scene is ready (drawn earlier, while shaders
    // still compile, it could be empty). Villagers (spec 242) move and will need their shadows redrawn.
    const shadowMap = shadows.getShadowMap();
    scene.executeWhenReady(() => {
      if (shadowMap) shadowMap.refreshRate = RenderTargetTexture.REFRESHRATE_RENDER_ONCE;
    });
  }

  return {
    sun,
    fill,
    shadows,
    dispose() {
      shadows?.dispose();
      for (const mesh of options.receivers) mesh.receiveShadows = false;
      sun.dispose();
      fill.dispose();
    },
  };
}
