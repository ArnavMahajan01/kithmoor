import { it, expect, vi } from "vitest";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Scene } from "@babylonjs/core/scene";
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { PickingInfo } from "@babylonjs/core/Collisions/pickingInfo";
import { createAssetStore } from "../assets/asset-store";
import { loadGlbFile } from "../map/test-village";
import { createObjectModels } from "./object-model";
import { createObjectHover } from "./object-hover";
import { starterObjects, LANTERN } from "@content/objects";

it("highlights only the picked instance and clears shells on pointer leave and removal", async () => {
  const engine = new NullEngine(),
    scene = new Scene(engine),
    assets = createAssetStore();
  new FreeCamera("camera", new Vector3(0, 2, -5), scene);
  const canvas = Object.assign(new EventTarget(), {
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 640, height: 480 }),
  });
  vi.spyOn(engine, "getRenderingCanvas").mockReturnValue(canvas as unknown as HTMLCanvasElement);
  const data = starterObjects.find((o) => o.id === LANTERN)!;
  assets.setModel(
    data.modelKey!,
    await loadGlbFile(scene, `assets/art/objects/${data.modelKey}.glb`),
  );
  const pool = createObjectModels(scene, assets),
    one = pool.create(data, {})!,
    two = pool.create(data, {})!;
  const models = new Map([[LANTERN, one]]),
    hover = createObjectHover(scene, models, null);
  const hit = new PickingInfo();
  hit.pickedMesh = one.meshes[0]!;
  hit.hit = true;
  vi.spyOn(scene, "pick").mockReturnValue(hit);
  const baseline = scene.meshes.length,
    material = two.meshes[0]!.material;
  canvas.dispatchEvent(Object.assign(new Event("pointermove"), { clientX: 30, clientY: 40 }));
  hover.update();
  expect(hover.hovered).toBe(LANTERN);
  expect(scene.meshes.length).toBeGreaterThan(baseline);
  expect(two.meshes[0]!.material).toBe(material);
  expect(two.root.getChildMeshes().some((m) => m.name === "object-hover-shell")).toBe(false);
  canvas.dispatchEvent(new Event("pointerleave"));
  expect(scene.meshes.length).toBe(baseline);
  expect(hover.hovered).toBeNull();
  canvas.dispatchEvent(Object.assign(new Event("pointermove"), { clientX: 30, clientY: 40 }));
  hover.update();
  models.clear();
  hover.update();
  expect(hover.hovered).toBeNull();
  expect(scene.meshes.length).toBe(baseline);
  hover.dispose();
  one.dispose();
  two.dispose();
  pool.dispose();
  assets.dispose();
  scene.dispose();
  engine.dispose();
  vi.restoreAllMocks();
});
