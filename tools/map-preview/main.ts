// Dev only: shows one map file (`?file=/assets/maps/<name>.glb`) lit and graded exactly as the game does (spec 220),
// with an orbit camera and a few fixed views (`?view=`), to judge art before it goes into the village.
// `?graphics=low|medium|high` picks the preset, `?ui=0` hides the view links (for screenshots).
import { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import { Engine } from "@babylonjs/core/Engines/engine";
import { LoadAssetContainerAsync } from "@babylonjs/core/Loading/sceneLoader";
import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { DefaultRenderingPipeline } from "@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/defaultRenderingPipeline";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import { Scene } from "@babylonjs/core/scene";
import { registerBuiltInLoaders } from "@babylonjs/loaders/dynamic";
import { configureEngine, configureScene } from "@game/config";
import { graphicsFromQuery } from "@game/graphics-settings";
import { addLighting } from "@game/look/lighting";
import { addLook } from "@game/look/post-processing";
import { addVillage } from "@game/map/load-village";
import { useBundledMeshoptDecoder } from "@game/map/meshopt-decoder";

registerBuiltInLoaders();
useBundledMeshoptDecoder();

/** Views in the scene's own terms (Blender: x east, y north, metres): what to look at, and from where. */
const VIEWS: Record<
  string,
  { target: [number, number, number]; from: number; pitch: number; distance: number }
> = {
  overview: { target: [0, -1, 0], from: 180, pitch: 50, distance: 62 },
  house: { target: [-5, 2, 3.5], from: 160, pitch: 24, distance: 21 },
  door: { target: [-5, -0.5, 1.8], from: 170, pitch: 12, distance: 8.5 },
  roof: { target: [-3, 2, 7], from: 135, pitch: 32, distance: 11 },
  river: { target: [11, -5, 0], from: 180, pitch: 32, distance: 13 },
  garden: { target: [-14, -1, 0.5], from: 150, pitch: 35, distance: 15 },
};

const params = new URLSearchParams(location.search);
const file = params.get("file") ?? "/assets/maps/detail-test.glb";
/** `?cam=x,y,z,from,pitch,distance` overrides the named view. */
const cam = params.get("cam")?.split(",").map(Number);
const view =
  cam?.length === 6 && cam.every(Number.isFinite)
    ? {
        target: [cam[0]!, cam[1]!, cam[2]!] as [number, number, number],
        from: cam[3]!,
        pitch: cam[4]!,
        distance: cam[5]!,
      }
    : (VIEWS[params.get("view") ?? "overview"] ?? VIEWS["overview"]!);

const canvas = document.getElementById("view") as HTMLCanvasElement;
const settings = graphicsFromQuery(location.search);
const engine = new Engine(canvas, true, { adaptToDeviceRatio: true, stencil: true });
configureEngine(engine, settings);
const scene = new Scene(engine);
configureScene(scene);

const container = await LoadAssetContainerAsync(file, scene);
const village = addVillage(container);
for (const problem of village.problems) console.warn(`map: ${problem}`);
// Blender exports vertex colours with an alpha channel, which Babylon takes as vertex transparency; only the water
// is meant to be see-through, and its material says so.
for (const mesh of container.meshes) mesh.hasVertexAlpha = false;

const north = village.north;
const up = Vector3.Up();
const east = Vector3.Cross(up, north).normalize();
const at = ([x, y, z]: readonly [number, number, number]) =>
  east.scale(x).add(north.scale(y)).add(up.scale(z));

const target = at(view.target);
const bearing = (view.from * Math.PI) / 180;
const pitch = (view.pitch * Math.PI) / 180;
const back = north
  .scale(Math.cos(bearing))
  .add(east.scale(Math.sin(bearing)))
  .scale(Math.cos(pitch))
  .add(up.scale(Math.sin(pitch)));
const camera = new ArcRotateCamera("preview-camera", 0, 1, 10, target, scene);
camera.setPosition(target.add(back.scale(view.distance)));
camera.fov = 0.55;
camera.minZ = 0.1;
camera.maxZ = 400;
camera.wheelDeltaPercentage = 0.02;
camera.attachControl(canvas, true);
scene.activeCamera = camera;

const ground = village.markers.nav.flatMap(({ node }) =>
  node instanceof AbstractMesh ? [node] : [],
);
addLighting(scene, {
  north,
  shadows: settings.shadows,
  casters: village.scenery.filter((m) => !m.name.includes("water")),
  receivers: [...village.scenery, ...ground],
});
village.freezeMaterials();
addLook(scene, camera, settings, view.distance);
// `?dof=0`: no tilt-shift, to judge close-ups (it is tuned for the overview camera, 110 m away).
if (params.get("dof") === "0") {
  for (const pipeline of scene.postProcessRenderPipelineManager.supportedPipelines) {
    if (pipeline instanceof DefaultRenderingPipeline) pipeline.depthOfFieldEnabled = false;
  }
}

// Ripples drift downstream (north to south in the test scene).
const water = scene.materials.find((m) => m.name === "water");
if (water instanceof PBRMaterial) {
  water.unfreeze();
  const ripples = water.bumpTexture;
  if (ripples instanceof Texture) {
    scene.onBeforeRenderObservable.add(() => {
      ripples.vOffset -= engine.getDeltaTime() * 0.00004;
    });
  }
}

const nav = document.getElementById("views")!;
nav.hidden = params.get("ui") === "0";
for (const name of Object.keys(VIEWS)) {
  const link = document.createElement("a");
  const next = new URLSearchParams(params);
  next.set("view", name);
  link.href = `?${next}`;
  link.textContent = name;
  nav.append(link);
}

scene.executeWhenReady(() => document.body.setAttribute("data-ready", "1"));
engine.runRenderLoop(() => scene.render());
window.addEventListener("resize", () => engine.resize());
