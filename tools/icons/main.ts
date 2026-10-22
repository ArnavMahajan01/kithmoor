import { Engine } from "@babylonjs/core/Engines/engine";
import { Scene } from "@babylonjs/core/scene";
import { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { LoadAssetContainerAsync } from "@babylonjs/core/Loading/sceneLoader";
import { CreateScreenshotUsingRenderTargetAsync } from "@babylonjs/core/Misc/screenshotTools";
import { registerBuiltInLoaders } from "@babylonjs/loaders/dynamic";
import { starterObjects } from "@content/objects";
import { OBJECT_MANIFEST } from "@game/assets/manifest";

/** Fixed lighting/view angle, fit each metre-scale model in a transparent square. O(N * M), one model resident at a time. */
async function renderIcons(): Promise<Record<string, string>> {
  registerBuiltInLoaders();
  const engine = new Engine(document.querySelector<HTMLCanvasElement>("#canvas"), true, {
    preserveDrawingBuffer: true,
    stencil: true,
  });
  const scene = new Scene(engine);
  scene.clearColor = new Color4(0, 0, 0, 0);
  const camera = new ArcRotateCamera(
    "icon-camera",
    -Math.PI / 3,
    Math.PI / 3,
    3,
    Vector3.Zero(),
    scene,
  );
  camera.minZ = 0.001;
  const sky = new HemisphericLight("sky", Vector3.Up(), scene);
  sky.intensity = 0.8;
  sky.diffuse = Color3.FromHexString("#bfe3f5");
  const sun = new DirectionalLight("sun", new Vector3(-1, -2, 1), scene);
  sun.intensity = 1.2;
  sun.diffuse = Color3.FromHexString("#fff1c9");
  engine.runRenderLoop(() => scene.render());
  const results: Record<string, string> = {};
  try {
    for (const object of starterObjects) {
      const entry = OBJECT_MANIFEST.find((entry) => entry.key === object.modelKey)!;
      const model = await LoadAssetContainerAsync(entry.url, scene);
      model.addAllToScene();
      const meshes = model.meshes.filter((mesh) => mesh.getTotalVertices() > 0);
      let min = new Vector3(Infinity, Infinity, Infinity),
        max = new Vector3(-Infinity, -Infinity, -Infinity);
      for (const mesh of meshes) {
        mesh.computeWorldMatrix(true);
        const bounds = mesh.getBoundingInfo().boundingBox;
        min = Vector3.Minimize(min, bounds.minimumWorld);
        max = Vector3.Maximize(max, bounds.maximumWorld);
      }
      camera.target.copyFrom(min.add(max).scale(0.5));
      camera.radius = Math.max(0.2, max.subtract(min).length()) * 1.85;
      await scene.whenReadyAsync();
      scene.render();
      const png = await CreateScreenshotUsingRenderTargetAsync(
        engine,
        camera,
        { width: 128, height: 128 },
        "image/png",
        1,
        true,
      );
      results[object.id.slice(4)] = png;
      const image = new Image();
      image.src = png;
      image.alt = object.name;
      image.title = object.name;
      document.querySelector("#icons")!.appendChild(image);
      model.dispose();
    }
    document.querySelector("#status")!.textContent =
      `${Object.keys(results).length} icons rendered. npm run icons saves them to assets/art/icons/.`;
    return results;
  } finally {
    engine.stopRenderLoop();
    scene.dispose();
    engine.dispose();
  }
}
(window as unknown as { itemIcons: Promise<Record<string, string>> }).itemIcons = renderIcons();
