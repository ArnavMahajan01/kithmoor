import type { ShadowGenerator } from "@babylonjs/core/Lights/Shadows/shadowGenerator";
import type { Material } from "@babylonjs/core/Materials/material";
import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import type { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { NpcId } from "@shared/ids";
import type { NpcLook } from "@sim/npc-profile";
import type { AssetStore } from "../assets/asset-store";
import { instantiateModel } from "../assets/instantiate";
import { createAnimator, VILLAGER_ANIMATIONS, type Animator } from "./animator";

// One villager's model (spec 238). Each villager is a copy of the model their profile's `look.modelKey` names, made
// with `instantiateModelsToScene`, so villagers sharing a model share its geometry and each gets their own skeleton and
// animation groups. A `look.tint` is multiplied into the colours of the villager's own copies of the materials (so it
// never changes another villager). The prepared models are 1.6 m tall with feet at Y=0 and face +Z.

/** How high above the feet a villager's head is, for bubbles (a little over the 1.6 m model). */
export const HEAD_HEIGHT = 1.85;

export interface NpcActor {
  readonly id: NpcId;
  readonly root: TransformNode;
  /** The feet, on the ground. Moving it moves the model. */
  readonly position: Vector3;
  readonly meshes: readonly AbstractMesh[];
  readonly animator: Animator | null;
  /** How much of the villager shows: 0 hidden, 1 fully shown (spec 250 fades villagers at doors). */
  readonly opacity: number;
  setOpacity(alpha: number): void;
  dispose(): void;
}

/** Copies of the materials `meshes` use, tinted, swapped onto the meshes. Returns the copies to dispose. O(M). */
function tintMeshes(meshes: readonly AbstractMesh[], tint: string, prefix: string): Material[] {
  const colour = Color3.FromHexString(tint);
  const copies = new Map<Material, Material>();
  for (const mesh of meshes) {
    const original = mesh.material;
    if (!original) continue;
    let copy = copies.get(original);
    if (!copy) {
      copy = original.clone(`${prefix}:${original.name}`) ?? original;
      if (copy instanceof PBRMaterial) copy.albedoColor = copy.albedoColor.multiply(colour);
      else if (copy instanceof StandardMaterial)
        copy.diffuseColor = copy.diffuseColor.multiply(colour);
      copies.set(original, copy);
    }
    mesh.material = copy;
  }
  return [...copies.values()].filter((copy) => !copies.has(copy));
}

/**
 * Puts one villager in the scene at `position` facing `yaw`. Throws if the model isn't loaded. O(M + A) for the
 * model's meshes and animation groups.
 */
export function createNpcActor(options: {
  readonly id: NpcId;
  readonly assets: AssetStore;
  readonly look: NpcLook;
  readonly position: Vector3;
  readonly yaw: number;
  readonly shadows: ShadowGenerator | null;
}): NpcActor {
  const { id, assets, look, shadows } = options;
  const container = assets.model(look.modelKey);
  const copy = instantiateModel(container, id);
  const root = new TransformNode(id, container.scene);
  root.position.copyFrom(options.position);
  root.rotation.y = options.yaw;
  for (const node of copy.entries.rootNodes) node.parent = root;
  for (const group of copy.entries.animationGroups) group.stop();
  const animator = copy.entries.animationGroups.length
    ? createAnimator(copy.entries.animationGroups, VILLAGER_ANIMATIONS)
    : null;
  const meshes = root.getChildMeshes().filter((mesh) => mesh.getTotalVertices() > 0);
  const tinted = look.tint ? tintMeshes(meshes, look.tint, id) : [];
  for (const mesh of meshes) {
    mesh.receiveShadows = true;
    shadows?.addShadowCaster(mesh, false);
  }
  let opacity = 1;
  return {
    id,
    root,
    position: root.position,
    meshes,
    animator,
    get opacity() {
      return opacity;
    },
    setOpacity(alpha) {
      const next = Math.min(1, Math.max(0, alpha));
      if (next === opacity) return;
      opacity = next;
      root.setEnabled(opacity > 0);
      for (const mesh of meshes) mesh.visibility = opacity;
    },
    dispose() {
      for (const mesh of meshes) shadows?.removeShadowCaster(mesh, false);
      animator?.dispose();
      copy.dispose();
      for (const material of tinted) material.dispose(false, true);
      root.dispose();
    },
  };
}
