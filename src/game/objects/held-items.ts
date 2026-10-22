import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import type { Scene } from "@babylonjs/core/scene";
import type { RenderSnapshot } from "@bridge/render-snapshot";
import { starterObjects } from "@content/objects";
import { iconFor } from "@ui/item-icons";
import type { AssetStore } from "../assets/asset-store";
import type { BubbleLayer, Pin } from "../bubbles/bubble-layer";
import type { GraphicsSettings } from "../graphics-settings";
import { createObjectModels, type ObjectModel } from "./object-model";
import { createObjectEffects, type ObjectEffects } from "./property-visuals";

/** Authored hand names, by model. A model without a mapping uses the icon fallback. */
export const HAND_NODES: Readonly<Record<string, string>> = {
  player: "hand_r",
  "villager-tom": "hand_r",
};
export interface HeldActor {
  root: TransformNode;
  meshes: readonly AbstractMesh[];
  modelKey: string;
  opacity: number;
}

/** Attach to a mapped animated node or bone; no guessed attachment on models without a hand. O(M + B). */
export function attachToHand(item: TransformNode, actor: HeldActor): boolean {
  const name = HAND_NODES[actor.modelKey] ?? "hand.R";
  const matches = (candidate: string) => candidate === name || candidate.endsWith(`:${name}`);
  const node = actor.root.getChildTransformNodes(false).find((node) => matches(node.name));
  if (node) {
    item.parent = node;
    return true;
  }
  for (const mesh of actor.meshes) {
    const bone = mesh.skeleton?.bones.find((bone) => matches(bone.name));
    if (bone) {
      item.attachToBone(bone, mesh);
      return true;
    }
  }
  return false;
}

/** At most one visible item per actor. Snapshot reconciliation O(H); per-frame visibility/effects O(H). */
export function createHeldItems(options: {
  scene: Scene;
  assets: AssetStore;
  settings: GraphicsSettings;
  layer: BubbleLayer | null;
  actor: (id: string) => HeldActor | undefined;
  reducedMotion: () => boolean;
}) {
  const pool = createObjectModels(options.scene, options.assets);
  const content = new Map(starterObjects.map((object) => [object.id, object]));
  const items = new Map<
    string,
    { signature: string; model: ObjectModel | null; pin: Pin | null; effects: ObjectEffects | null }
  >();
  let paused = false;
  function remove(id: string) {
    const item = items.get(id);
    if (!item) return;
    item.pin?.remove();
    item.effects?.dispose();
    item.model?.dispose();
    items.delete(id);
  }
  return {
    items,
    snapshot(snapshot: RenderSnapshot) {
      paused = snapshot.paused;
      const seen = new Set<string>();
      for (const object of snapshot.heldObjects ?? []) {
        if (!("heldBy" in object.placement)) continue;
        const id = object.placement.heldBy;
        if (seen.has(id)) continue;
        seen.add(id);
        const actor = options.actor(id),
          data = content.get(object.id);
        if (!actor || !data) {
          remove(id);
          continue;
        }
        const signature = JSON.stringify(object);
        if (items.get(id)?.signature === signature) continue;
        remove(id);
        let model = pool.create(data, object.properties);
        let pin: Pin | null = null,
          effects: ObjectEffects | null = null;
        if (model && attachToHand(model.root, actor)) {
          model.root.scaling.scaleInPlace(0.65);
          model.root.position.set(0, 0, 0);
          // The reference rigs' hand Y axis points down the fingers; props are authored Y-up.
          if (HAND_NODES[actor.modelKey] === "hand_r") model.root.rotation.z = Math.PI;
          for (const mesh of model.meshes) mesh.isPickable = false;
          effects = createObjectEffects(
            model.root,
            data.looks,
            object.properties,
            options.settings,
          );
        } else {
          model?.dispose();
          model = null;
          if (options.layer) {
            const image = document.createElement("img");
            image.className = "held-item-icon";
            image.src = iconFor(object.id) ?? "";
            image.alt = data.name;
            image.width = 28;
            image.height = 28;
            pin = options.layer.pin(image, () => actor.root.position.add(new Vector3(0.28, 2, 0)), {
              side: "above",
              shrink: true,
            });
          }
        }
        items.set(id, { signature, model, pin, effects });
      }
      for (const id of items.keys()) if (!seen.has(id)) remove(id);
    },
    update() {
      for (const [id, item] of items) {
        const actor = options.actor(id);
        const visible = Boolean(actor && actor.opacity > 0.05 && actor.root.isEnabled());
        item.model?.root.setEnabled(visible);
        item.pin?.setShown(visible);
        for (const mesh of item.model?.meshes ?? []) mesh.visibility = actor?.opacity ?? 0;
        item.effects?.update(paused, options.reducedMotion(), visible);
      }
    },
    dispose() {
      for (const id of items.keys()) remove(id);
      pool.dispose();
    },
  };
}
