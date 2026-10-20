import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import type { ShadowGenerator } from "@babylonjs/core/Lights/Shadows/shadowGenerator";
import type { AssetStore } from "../assets/asset-store";
import { instantiateModel } from "../assets/instantiate";
import type { Spot } from "../map/spawn-points";
import type { Navmesh } from "../map/navmesh";

import { createAnimator, PLAYER_ANIMATIONS, type Animator } from "./animator";

export const PLAYER_MODEL_KEY = "player";

/** The render-side player. Coordinates belong here; simulation location changes go through the bridge. */
export interface PlayerActor {
  readonly root: TransformNode;
  readonly position: Vector3;
  readonly meshes: readonly AbstractMesh[];
  readonly animator: Animator | null;
  update(dtSeconds: number, speed: number): void;
  dispose(): void;
}

/**
 * Copies the manifest model at the snapped spawn, with idle/walk blending (229–230).
 * The prepared model is 1.6 m tall with feet at Y=0. O(M + A) time and space for meshes and animation groups.
 * Refuses an unusable spawn rather than placing a player in water when navigation failed.
 */
export function createPlayerActor(options: {
  readonly assets: AssetStore;
  readonly modelKey?: string;
  readonly spawn: Spot;
  readonly north: Vector3;
  readonly navmesh: Navmesh;
  readonly shadows: ShadowGenerator | null;
}): PlayerActor {
  const { assets, spawn, north, navmesh, shadows } = options;
  const position = navmesh.closestPoint(spawn.position, 4);
  if (!position) throw new Error(`${spawn.name} has no walkable player spawn`);
  const container = assets.model(options.modelKey ?? PLAYER_MODEL_KEY);
  const copy = instantiateModel(container, "player");
  const root = new TransformNode("player", container.scene);
  root.position.copyFrom(position);
  // Prepared character models face +Z. Marker facing is clockwise from this village's north.
  root.rotation.y = Math.atan2(north.x, north.z) + ((spawn.facing ?? 0) * Math.PI) / 180;
  for (const node of copy.entries.rootNodes) node.parent = root;
  for (const group of copy.entries.animationGroups) group.stop();
  const animator = copy.entries.animationGroups.length
    ? createAnimator(copy.entries.animationGroups, PLAYER_ANIMATIONS)
    : null;
  const meshes = root.getChildMeshes().filter((mesh) => mesh.getTotalVertices() > 0);
  for (const mesh of meshes) {
    mesh.receiveShadows = true;
    shadows?.addShadowCaster(mesh, false);
  }
  return {
    root,
    position: root.position,
    meshes,
    animator,
    update(dtSeconds, speed) {
      animator?.update(dtSeconds, speed);
      // Animated silhouettes must refresh the otherwise cached sun shadow map.
      shadows?.getShadowMap()?.resetRefreshCounter();
    },
    dispose() {
      for (const mesh of meshes) shadows?.removeShadowCaster(mesh, false);
      animator?.dispose();
      copy.dispose();
      root.dispose();
    },
  };
}
