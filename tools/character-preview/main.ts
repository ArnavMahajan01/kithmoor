// Local review of the actual game GLBs. No simulation, model calls or asset writes.
import { Engine } from "@babylonjs/core/Engines/engine";
import { Scene } from "@babylonjs/core/scene";
import { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { LoadAssetContainerAsync } from "@babylonjs/core/Loading/sceneLoader";
import type { AssetContainer } from "@babylonjs/core/assetContainer";
import { registerBuiltInLoaders } from "@babylonjs/loaders/dynamic";
import { useBundledMeshoptDecoder } from "@game/map/meshopt-decoder";
import { createAnimator, PLAYER_ANIMATIONS, type Animator } from "@game/actors/animator";

if (!import.meta.env.DEV) throw new Error("Character review is a local development tool.");
const urls = import.meta.glob<string>(
  [
    "../../assets/art/characters/reference-humans/*.glb",
    "!../../assets/art/characters/reference-humans/*.raw.glb",
  ],
  {
    eager: true,
    query: "?url",
    import: "default",
  },
);
const canvas = document.querySelector<HTMLCanvasElement>("#view")!;
const engine = new Engine(canvas, true, { preserveDrawingBuffer: true });
const scene = new Scene(engine);
scene.clearColor = new Color4(0.12, 0.16, 0.19, 1);
const camera = new ArcRotateCamera(
  "review-camera",
  Math.PI / 2 - 0.25,
  1.25,
  2.8,
  new Vector3(0, 0.85, 0),
  scene,
);
camera.minZ = 0.02;
camera.lowerRadiusLimit = 0.3;
camera.upperRadiusLimit = 7;
camera.attachControl(canvas, true);
const fill = new HemisphericLight("studio-fill", new Vector3(0, 1, 0), scene);
fill.intensity = 0.9;
fill.diffuse = new Color3(0.93, 0.96, 1);
const sun = new DirectionalLight("studio-key", new Vector3(-0.5, -1, -0.6), scene);
sun.intensity = 1.7;
sun.diffuse = new Color3(1, 0.94, 0.84);
registerBuiltInLoaders();
useBundledMeshoptDecoder();
let container: AssetContainer | null = null,
  animator: Animator | null = null,
  walking = false;
let revision = 0;
const picker = document.querySelector<HTMLSelectElement>("#character")!;
const status = document.querySelector<HTMLSpanElement>("#status")!;
const error = document.querySelector<HTMLSpanElement>("#error")!;
async function show(key: string): Promise<void> {
  const requested = ++revision;
  document.body.dataset.ready = "0";
  status.textContent = "Loading…";
  error.textContent = "";
  const url = urls[`../../assets/art/characters/reference-humans/${key}.glb`];
  if (!url) throw new Error(`Missing ${key}.glb. Run npm run art:characters first.`);
  const next = await LoadAssetContainerAsync(url, scene);
  if (requested !== revision) {
    next.dispose();
    return;
  }
  animator?.dispose();
  container?.dispose();
  container = next;
  next.addAllToScene();
  for (const group of next.animationGroups) group.stop();
  animator = createAnimator(next.animationGroups, PLAYER_ANIMATIONS);
  walking = false;
  animator.setPose("idle");
  await scene.whenReadyAsync();
  if (requested !== revision) return;
  status.textContent = `${next.skeletons[0]?.bones.length ?? 0} bones · ${next.animationGroups.length} clips`;
  document.body.dataset.ready = "1";
}
function load(): void {
  void show(picker.value).catch((cause: unknown) => {
    error.textContent = String(cause);
  });
}
picker.onchange = load;
document.querySelector<HTMLButtonElement>("#idle")!.onclick = () => {
  walking = false;
  animator?.setPose("idle");
};
document.querySelector<HTMLButtonElement>("#walk")!.onclick = () => {
  walking = true;
};
document.querySelector<HTMLButtonElement>("#talk")!.onclick = () => {
  walking = false;
  animator?.setPose("talk");
};
document.querySelector<HTMLButtonElement>("#full")!.onclick = () => {
  camera.target.set(0, 0.85, 0);
  camera.radius = 2.8;
};
document.querySelector<HTMLButtonElement>("#face")!.onclick = () => {
  camera.target.set(0, 1.49, 0);
  camera.radius = 0.62;
};
const resize = () => engine.resize();
window.addEventListener("resize", resize);
engine.runRenderLoop(() => {
  animator?.update(Math.min(0.1, engine.getDeltaTime() / 1000), walking ? 2.5 : 0);
  scene.render();
});
load();
window.addEventListener(
  "pagehide",
  () => {
    revision += 1;
    engine.stopRenderLoop();
    window.removeEventListener("resize", resize);
    animator?.dispose();
    container?.dispose();
    scene.dispose();
    engine.dispose();
  },
  { once: true },
);
