import "@babylonjs/core/Culling/ray";
import type { Scene } from "@babylonjs/core/scene";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { starterObjects } from "@content/objects";
import type { ObjectId } from "@shared/ids";
import type { ObjectModel } from "./object-model";
import type { BubbleLayer } from "../bubbles/bubble-layer";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import { InstancedMesh } from "@babylonjs/core/Meshes/instancedMesh";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";

/** Scene picking identifies the closest visible surface; scenery occludes objects. O(M) picking, O(1) name lookup. */
export function createObjectHover(
  scene: Scene,
  models: ReadonlyMap<ObjectId, ObjectModel>,
  layer: BubbleLayer | null,
) {
  const canvas = scene.getEngine().getRenderingCanvas();
  const names = new Map(starterObjects.map((object) => [object.id, object.name]));
  let pointer: { x: number; y: number } | null = null;
  let current: ObjectModel | null = null;
  const overlays: Mesh[] = [];
  const highlight = new StandardMaterial("object-hover", scene);
  highlight.disableLighting = true;
  highlight.emissiveColor = Color3.FromHexString("#ffe08a");
  highlight.alpha = 0.22;
  highlight.disableDepthWrite = true;
  highlight.zOffset = -2;
  let id: ObjectId | null = null;
  const label = layer ? document.createElement("span") : null;
  if (label) label.className = "name-label";
  const pin =
    label && layer
      ? layer.pin(
          label,
          () => current?.root.position.add(new Vector3(0, 0.65, 0)) ?? Vector3.Zero(),
          { side: "above", shrink: false },
        )
      : null;
  pin?.setShown(false);
  function clear() {
    for (const overlay of overlays) overlay.dispose();
    overlays.length = 0;
    current = null;
    id = null;
    pin?.setShown(false);
  }
  function move(event: PointerEvent) {
    const rect = canvas?.getBoundingClientRect();
    if (rect) pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }
  function leave() {
    pointer = null;
    clear();
  }
  canvas?.addEventListener("pointermove", move);
  canvas?.addEventListener("pointerleave", leave);
  return {
    get hovered() {
      return id;
    },
    update() {
      if (!pointer || !scene.activeCamera) {
        clear();
        return;
      }
      const byMesh = new Map<AbstractMesh, ObjectId>();
      for (const [objectId, model] of models)
        for (const mesh of model.meshes) byMesh.set(mesh, objectId);
      const engine = scene.getEngine();
      const rect = canvas?.getBoundingClientRect();
      const scaling = engine.getHardwareScalingLevel();
      const picked = scene.pick(
        (pointer.x * engine.getRenderWidth() * scaling) / (rect?.width || engine.getRenderWidth()),
        (pointer.y * engine.getRenderHeight() * scaling) /
          (rect?.height || engine.getRenderHeight()),
      );
      const next = picked?.pickedMesh ? (byMesh.get(picked.pickedMesh) ?? null) : null;
      if (next === id && (!next || models.get(next) === current)) return;
      clear();
      if (!next) return;
      current = models.get(next) ?? null;
      id = next;
      for (const mesh of current?.meshes ?? []) {
        if (!mesh.isEnabled()) continue;
        const source = mesh instanceof InstancedMesh ? mesh.sourceMesh : mesh;
        if (!(source instanceof Mesh)) continue;
        // Babylon's renderOverlay belongs to source meshes, so isolate the hovered instance with
        // a transparent geometry-sharing shell instead of tinting every copy of its template.
        const overlay = source.clone("object-hover-shell", mesh, true);
        overlay.position.set(0, 0, 0);
        overlay.rotationQuaternion = null;
        overlay.rotation.set(0, 0, 0);
        overlay.scaling.setAll(1.015);
        overlay.material = highlight;
        overlay.isPickable = false;
        overlay.receiveShadows = false;
        overlay.setEnabled(true);
        overlays.push(overlay);
      }
      if (label) label.textContent = names.get(next) ?? next;
      pin?.setShown(true);
    },
    dispose() {
      leave();
      pin?.remove();
      highlight.dispose();
      canvas?.removeEventListener("pointermove", move);
      canvas?.removeEventListener("pointerleave", leave);
    },
  };
}
