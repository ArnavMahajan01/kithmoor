import { Engine } from "@babylonjs/core/Engines/engine";
import { Scene } from "@babylonjs/core/scene";
import { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { CreateGround } from "@babylonjs/core/Meshes/Builders/groundBuilder";
import { LoadAssetContainerAsync } from "@babylonjs/core/Loading/sceneLoader";
import { registerBuiltInLoaders } from "@babylonjs/loaders/dynamic";
import { createAssetStore } from "@game/assets/asset-store";
import { MANIFEST, OBJECT_MANIFEST } from "@game/assets/manifest";
import { createObjects } from "@game/objects/objects";
import { createHeldItems } from "@game/objects/held-items";
import { createObjectHover } from "@game/objects/object-hover";
import { createBubbleLayer } from "@game/bubbles/bubble-layer";
import { createNpcActor } from "@game/actors/npc-actor";
import { graphicsFromQuery } from "@game/graphics-settings";
import { starterObjects, FISHING_ROD, CHAPEL_KEY } from "@content/objects";
import { SQUARE } from "@content/locations";
import { npcId } from "@shared/ids";
import type { RenderSnapshot } from "@bridge/render-snapshot";
import { buildRenderSnapshot } from "@bridge/render-snapshot";
import { startingWorld } from "@bridge/starting-world";
import { useBundledMeshoptDecoder } from "@game/map/meshopt-decoder";

registerBuiltInLoaders();
useBundledMeshoptDecoder();
const engine = new Engine(document.querySelector<HTMLCanvasElement>("canvas"), true, {
  preserveDrawingBuffer: true,
  stencil: true,
});
const scene = new Scene(engine);
scene.clearColor = Color4.FromHexString("#17233dff");
const camera = new ArcRotateCamera(
  "camera",
  -Math.PI / 2,
  Math.PI / 3,
  10,
  new Vector3(0, 0.4, 0),
  scene,
);
camera.attachControl();
camera.lowerRadiusLimit = 2;
camera.upperRadiusLimit = 18;
const sky = new HemisphericLight("sky", Vector3.Up(), scene);
sky.intensity = 0.6;
const sun = new DirectionalLight("sun", new Vector3(-1, -2, 1), scene);
sun.intensity = 0.8;
sun.diffuse = Color3.FromHexString("#fff1c9");
const ground = CreateGround("ground", { width: 14, height: 10 }, scene);
const mat = new StandardMaterial("meadow", scene);
mat.diffuseColor = Color3.FromHexString("#4e9a3c").toLinearSpace();
ground.material = mat;
const assets = createAssetStore();
for (const entry of [
  ...OBJECT_MANIFEST,
  ...MANIFEST.filter((e) => ["villager-tom", "villager-mara"].includes(e.key)),
])
  assets.setModel(entry.key, await LoadAssetContainerAsync(entry.url, scene));
const settings = graphicsFromQuery(location.search);
const points = {
  points: new Map(
    starterObjects.map((object, i) => [
      object.id,
      {
        name: `point:${object.id}`,
        position: new Vector3(((i % 5) - 2) * 1.2, 0.03, (Math.floor(i / 5) - 1) * 1.5),
        facing: 0,
      },
    ]),
  ),
  slots: new Map(),
  problems: [],
};
const layer = createBubbleLayer({
  overlay: document.querySelector("#overlay")!,
  scene,
  camera: () => camera,
});
const objects = createObjects({
  scene,
  assets,
  points,
  interaction: null,
  shadows: null,
  settings,
  reducedMotion: () => false,
});
const tom = createNpcActor({
  id: npcId("npc:tom"),
  assets,
  look: { modelKey: "villager-tom" },
  position: new Vector3(3.8, 0, 0),
  yaw: Math.PI,
  shadows: null,
});
const mara = createNpcActor({
  id: npcId("npc:mara"),
  assets,
  look: { modelKey: "villager-mara" },
  position: new Vector3(-3.8, 0, 0),
  yaw: Math.PI,
  shadows: null,
});
const held = createHeldItems({
  scene,
  assets,
  settings,
  layer,
  reducedMotion: () => false,
  actor: (id) =>
    id === "npc:tom"
      ? { ...tom, modelKey: "villager-tom" }
      : id === "npc:mara"
        ? { ...mara, modelKey: "villager-mara" }
        : undefined,
});
const hover = createObjectHover(scene, objects.models, layer);
const flags: Record<string, boolean> = {
  lit: false,
  wet: false,
  dirty: false,
  open: false,
  broken: false,
  held: false,
  paused: false,
};
function refresh() {
  const base = buildRenderSnapshot(startingWorld(1, "stolen-relic"), {
    speed: 1,
    paused: flags.paused!,
  });
  const snapshot: RenderSnapshot = {
    ...base,
    objects: starterObjects
      .filter(
        (o) => !o.properties.hidden && (!flags.held || ![FISHING_ROD, CHAPEL_KEY].includes(o.id)),
      )
      .map((o) => ({
        id: o.id,
        placement: { at: SQUARE },
        properties: {
          lit: flags.lit!,
          wet: flags.wet!,
          dirty: flags.dirty!,
          open: flags.open!,
          broken: flags.broken!,
        },
      })),
    heldObjects: flags.held
      ? [
          { id: FISHING_ROD, placement: { heldBy: npcId("npc:tom") }, properties: {} },
          { id: CHAPEL_KEY, placement: { heldBy: npcId("npc:mara") }, properties: {} },
        ]
      : [],
  };
  objects.snapshot(snapshot);
  held.snapshot(snapshot);
  document.querySelector("#status")!.textContent =
    `${objects.models.size} world objects · ${held.items.size} held items · ${scene.lights.length} lights`;
  for (const button of document.querySelectorAll<HTMLButtonElement>("button"))
    button.setAttribute("aria-pressed", String(flags[button.name]));
}
for (const name of Object.keys(flags)) {
  const button = document.createElement("button");
  button.name = name;
  button.textContent = name;
  button.onclick = () => {
    flags[name] = !flags[name];
    refresh();
  };
  document.querySelector("#controls")!.appendChild(button);
}
refresh();
engine.resize();
engine.runRenderLoop(() => {
  const dt = Math.min(0.1, engine.getDeltaTime() / 1000);
  for (const actor of [tom, mara]) {
    actor.animator?.setTimeScale(flags.paused ? 0 : 1);
    actor.animator?.update(dt, 0);
  }
  objects.update();
  held.update();
  hover.update();
  layer.update();
  scene.render();
});
window.addEventListener("resize", () => engine.resize());
(window as unknown as { objectPreview: unknown }).objectPreview = {
  scene,
  camera,
  objects,
  held,
  hover,
  layer,
  flags,
  refresh,
  tom,
  mara,
};
window.addEventListener(
  "pagehide",
  () => {
    hover.dispose();
    held.dispose();
    objects.dispose();
    tom.dispose();
    mara.dispose();
    layer.dispose();
    assets.dispose();
    scene.dispose();
    engine.dispose();
  },
  { once: true },
);
