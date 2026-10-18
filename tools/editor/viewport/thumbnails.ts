// Thumbnails for the asset browser (spec 220i): each model drawn once, from the front and a little to one side, in a
// small offscreen engine with a fixed light, so every thumbnail is lit the same way. One engine is reused for all of
// them (browsers allow only a few WebGL contexts at once).
import { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import { Engine } from "@babylonjs/core/Engines/engine";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { LoadAssetContainerAsync } from "@babylonjs/core/Loading/sceneLoader";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Scene } from "@babylonjs/core/scene";
import { createLayoutScene } from "@game/map/layout-scene";
import { layoutModels } from "@game/map/layout";
import type { Prefab } from "@game/map/prefabs";
import { ModelCache } from "./models";
import type { CatalogEntry } from "@game/map/catalog";

export const THUMB_SIZE = 256;

export class ThumbnailRenderer {
  private engine: Engine | null = null;
  private readonly canvas = document.createElement("canvas");

  constructor() {
    this.canvas.width = THUMB_SIZE;
    this.canvas.height = THUMB_SIZE;
  }

  /** A whole prefab, with its local placement and scatter. Time O(V + I), space O(V + I). */
  async renderPrefab(prefab: Prefab, catalog: ReadonlyMap<string, CatalogEntry>): Promise<Blob> {
    this.engine ??= new Engine(this.canvas, true, { preserveDrawingBuffer: true, stencil: true });
    this.engine.setSize(THUMB_SIZE, THUMB_SIZE);
    const scene = new Scene(this.engine);
    const cache = new ModelCache(scene);
    try {
      scene.clearColor = new Color4(0.16, 0.2, 0.26, 1);
      const light = new HemisphericLight("sky", new Vector3(0, 1, 0), scene);
      light.intensity = 1.5;
      const entries = layoutModels(prefab.layout).flatMap((k) =>
        catalog.has(k) ? [catalog.get(k)!] : [],
      );
      const failures = await cache.loadAll(entries);
      if (failures.length) throw new Error(failures.join("; "));
      const built = createLayoutScene(scene, prefab.layout, {
        catalog,
        models: (k) => cache.get(k),
      });
      const bounds = built.village.bounds;
      const min = Number.isFinite(bounds.min.x) ? bounds.min : new Vector3(-1, 0, -1);
      const max = Number.isFinite(bounds.max.x) ? bounds.max : new Vector3(1, 2, 1);
      const radius = Math.max(0.5, Vector3.Distance(min, max) / 2);
      const camera = new ArcRotateCamera(
        "prefab-thumb",
        -Math.PI / 2 + 0.55,
        1.05,
        radius * 2.8,
        Vector3.Center(min, max),
        scene,
      );
      camera.fov = 0.75;
      camera.minZ = radius * 0.05;
      scene.activeCamera = camera;
      await scene.whenReadyAsync();
      scene.render();
      scene.render();
      return await new Promise<Blob>((done, fail) =>
        this.canvas.toBlob(
          (blob) => (blob ? done(blob) : fail(new Error("no prefab thumbnail"))),
          "image/png",
        ),
      );
    } finally {
      cache.dispose();
      scene.dispose();
    }
  }

  /** A PNG of a catalog model. Time O(V) for the model's vertices. */
  render(entry: CatalogEntry, version = 0): Promise<Blob> {
    return this.renderUrl(`/assets/models/${entry.file}${version ? `?v=${version}` : ""}`);
  }

  /** A PNG of any .glb the dev server serves (an import's preview). */
  async renderUrl(url: string): Promise<Blob> {
    this.engine ??= new Engine(this.canvas, true, { preserveDrawingBuffer: true, stencil: true });
    const engine = this.engine;
    engine.setSize(THUMB_SIZE, THUMB_SIZE);
    const scene = new Scene(engine);
    try {
      scene.clearColor = new Color4(0.16, 0.2, 0.26, 1);
      const sky = new HemisphericLight("sky", new Vector3(0, 1, 0), scene);
      sky.intensity = 0.7;
      sky.groundColor = new Color3(0.17, 0.27, 0.4);
      const sun = new DirectionalLight("sun", new Vector3(0.5, -1, -0.6), scene);
      sun.intensity = 1.6;
      sun.diffuse = Color3.FromHexString("#fff1c9");
      const container = await LoadAssetContainerAsync(url, scene, { pluginExtension: ".glb" });
      container.addAllToScene();
      for (const mesh of container.meshes) mesh.hasVertexAlpha = false;
      // The loader puts a model's front (Blender's south) on +Z: look at it from the front, a little to one side.
      const min = new Vector3(Infinity, Infinity, Infinity);
      const max = new Vector3(-Infinity, -Infinity, -Infinity);
      for (const mesh of container.meshes) {
        if (mesh.getTotalVertices() === 0) continue;
        mesh.computeWorldMatrix(true);
        const box = mesh.getBoundingInfo().boundingBox;
        min.minimizeInPlace(box.minimumWorld);
        max.maximizeInPlace(box.maximumWorld);
      }
      const centre = Vector3.Center(min, max);
      const radius = Math.max(0.2, Vector3.Distance(min, max) / 2);
      const camera = new ArcRotateCamera(
        "thumb",
        Math.PI / 2 + 0.55,
        1.05,
        radius * 2.6,
        centre,
        scene,
      );
      camera.fov = 0.75;
      camera.minZ = radius * 0.05;
      scene.activeCamera = camera;
      await scene.whenReadyAsync();
      scene.render();
      scene.render();
      return await new Promise<Blob>((done, fail) =>
        this.canvas.toBlob(
          (blob) => (blob ? done(blob) : fail(new Error("no thumbnail"))),
          "image/png",
        ),
      );
    } finally {
      scene.dispose();
    }
  }
}
