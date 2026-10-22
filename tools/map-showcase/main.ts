// Local capture and cost comparison, using the game's renderer. Never writes maps or simulation state.
import { Engine } from "@babylonjs/core/Engines/engine";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import { Scene } from "@babylonjs/core/scene";
import { createAssetStore } from "@game/assets/asset-store";
import { loadAssets } from "@game/assets/load-assets";
import { MANIFEST } from "@game/assets/manifest";
import { configureEngine, configureScene } from "@game/config";
import { graphicsFromQuery } from "@game/graphics-settings";
import { createFollowCamera } from "@game/camera/follow-camera";
import { reducedMotion } from "@game/motion";
import { addLighting } from "@game/look/lighting";
import { addLook, type Look } from "@game/look/post-processing";
import { addEnvironment } from "@game/look/environment";
import { addDayNight } from "@game/look/day-night";
import { logFrameTimes } from "@game/dev/perf";
import { createLayoutScene } from "@game/map/layout-scene";
import { decodeGround } from "@game/map/ground";
import {
  GROUND_HEIGHTS_KEY,
  GROUND_PAINT_KEY,
  layoutModelManifest,
  readLayoutVillage,
} from "@game/map/layout-village";
import { groundUrl, modelUrl } from "@game/map/model-urls";
import { PREFABS } from "@game/map/prefab-files";
import { readVillagePlaces } from "@game/map/village-places";
import { createLogger } from "@shared/logger";
import { addCharacterReview } from "./characters";

if (!import.meta.env.DEV) throw new Error("The showcase is a local development tool.");
const params = new URLSearchParams(location.search);
const canvas = document.getElementById("view") as HTMLCanvasElement;
const engine = new Engine(canvas, true, { stencil: true, preserveDrawingBuffer: true });
const base = graphicsFromQuery(location.search);
const settings = params.get("grass") === "0" ? { ...base, windGrass: false } : base;
configureEngine(engine, settings);
const scene = new Scene(engine);
configureScene(scene);
const assets = createAssetStore();
await loadAssets(scene, MANIFEST, assets);
const data = readLayoutVillage(assets, PREFABS);
if (!data?.ok) throw new Error("Cannot read the village layout");
const { layout, catalog } = data.value;
const manifest = layoutModelManifest(data.value, modelUrl, groundUrl);
if (manifest.missing.length) throw new Error(manifest.missing.join(", "));
await loadAssets(scene, manifest.entries, assets);
const descriptor = layout.ground;
const decoded = descriptor
  ? decodeGround(descriptor, assets.binary(GROUND_HEIGHTS_KEY), assets.binary(GROUND_PAINT_KEY))
  : undefined;
const ground = decoded?.ok ? decoded.value : undefined;
const built = createLayoutScene(scene, layout, {
  catalog,
  models: (key) => assets.model(key),
  scatterDensity: settings.grassDensity,
  ...(ground ? { ground } : {}),
});
const village = built.village;
const logger = createLogger("showcase");
const places = await readVillagePlaces({ scene, logger }, village);
const motion = reducedMotion();
let target = places.spawns.playerStart.position.clone();
let look: Look | undefined = undefined;
const follow = createFollowCamera(scene, {
  bounds: { ...village.bounds, north: village.north },
  target: () => target,
  reducedMotion: motion,
  step: 2,
  onDistance: (d) => look?.setFocus(d),
});
scene.activeCamera = follow.camera;
const groundMeshes = village.markers.nav.flatMap(({ node }) =>
  node instanceof AbstractMesh ? [node] : [],
);
const lighting = addLighting(scene, {
  north: village.north,
  shadows: settings.shadows,
  casters: village.casters,
  receivers: [...village.scenery, ...groundMeshes],
});
village.freezeMaterials();
const characters =
  params.has("characters") && places.navmesh
    ? await addCharacterReview(scene, assets, places.navmesh, lighting.shadows)
    : null;
if (characters) scene.activeCamera = characters.camera;
look = addLook(
  scene,
  characters?.camera ?? follow.camera,
  settings,
  characters?.camera.radius ?? Vector3.Distance(follow.camera.position, follow.camera.getTarget()),
);
const environment = addEnvironment(scene, village, {
  settings,
  navmesh: places.navmesh,
  paths: layout.paths,
  water: layout.water,
  reducedMotion: motion,
  ...(descriptor && ground ? { ground: { descriptor, data: ground } } : {}),
});
let minute = Number(params.get("minute") ?? 720),
  speed = 0;
const daylight = addDayNight(scene, lighting, {
  minute: () => minute,
  north: village.north,
  meshes: [...village.scenery, ...groundMeshes],
  reducedMotion: motion,
  linearSky: settings.postProcessing,
  onNight: (amount) => look?.setNight(amount),
});
const clockObserver = scene.onBeforeRenderObservable.add(() => {
  if (characters) look?.setFocus(characters.camera.radius);
  minute = (minute + (speed * engine.getDeltaTime()) / 1000) % 1440;
});
let ready = false;
const stopPerf = params.has("perf") ? logFrameTimes(engine, logger, () => ready) : () => {};
const resize = () => engine.resize();
window.addEventListener("resize", resize);
engine.runRenderLoop(() => scene.render());
await scene.whenReadyAsync();
ready = true;
document.body.dataset.ready = "1";
const api = {
  characters,
  minute(value: number) {
    minute = value;
    daylight.update(10);
  },
  speed(value: number) {
    speed = value;
  },
  focus(x: number, z: number) {
    target = new Vector3(x, 0, z);
  },
  zoom(by: -1 | 1) {
    follow.zoom(by);
  },
  info() {
    return {
      minute,
      grass: environment.grass?.thinInstanceCount ?? 0,
      camera: follow.camera.position.asArray(),
      focus: follow.camera.getTarget().asArray(),
      lights: scene.lights.length,
    };
  },
};
declare global {
  interface Window {
    __showcase: typeof api;
  }
}
window.__showcase = api;
document.getElementById("controls")!.hidden = params.get("ui") === "0";
document.getElementById("character-controls")!.hidden = !characters;
document.getElementById("preview-label")!.textContent = characters
  ? "Four characters in the village. Staged animation preview."
  : "Environment render preview.";
for (const button of document.querySelectorAll<HTMLButtonElement>("[data-pose]"))
  button.onclick = () => {
    const pose = button.dataset.pose;
    if (pose === "idle" || pose === "walk" || pose === "talk" || pose === "sit")
      characters?.pose(pose);
  };
document.querySelector<HTMLSelectElement>("#character-focus")!.onchange = (event) =>
  characters?.focus(Number((event.target as HTMLSelectElement).value));
for (const button of document.querySelectorAll<HTMLButtonElement>("[data-minute]"))
  button.onclick = () => {
    speed = 0;
    api.minute(Number(button.dataset.minute));
  };
document.getElementById("cycle")!.onclick = () => {
  minute = 300;
  speed = 60;
};
window.addEventListener(
  "pagehide",
  () => {
    stopPerf();
    engine.stopRenderLoop();
    window.removeEventListener("resize", resize);
    scene.onBeforeRenderObservable.remove(clockObserver);
    daylight.dispose();
    characters?.dispose();
    environment.dispose();
    look?.dispose();
    lighting.dispose();
    follow.dispose();
    places.dispose();
    village.remove();
    assets.dispose();
    scene.dispose();
    engine.dispose();
  },
  { once: true },
);
