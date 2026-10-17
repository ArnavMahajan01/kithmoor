import type { AssetContainer, InstantiatedEntries } from "@babylonjs/core/assetContainer";
import type { Material } from "@babylonjs/core/Materials/material";
import type { BaseTexture } from "@babylonjs/core/Materials/Textures/baseTexture";

// Puts a copy of a loaded model into its scene, and takes it out again without breaking the model for next time.
// The copy shares the container's materials and textures (cheap: many villagers, one material), and Babylon adds those
// shared ones to the scene when the copy is made. Taking the copy out disposes its own nodes, skeletons and animation
// groups, removes the shared materials and textures from the scene (they stay alive in the container), and disposes
// anything else the copy added.

export interface ModelCopy {
  readonly entries: InstantiatedEntries;
  dispose(): void;
}

/** Time O(M + T) for the scene's materials and textures, space O(M + T). */
export function instantiateModel(container: AssetContainer, prefix: string): ModelCopy {
  const scene = container.scene;
  const materialsBefore = new Set<Material>(scene.materials);
  const texturesBefore = new Set<BaseTexture>(scene.textures);
  const entries = container.instantiateModelsToScene((name) => `${prefix}:${name}`);
  const addedMaterials = scene.materials.filter((m) => !materialsBefore.has(m));
  const addedTextures = scene.textures.filter((t) => !texturesBefore.has(t));
  const ownMaterials = new Set<Material>(container.materials);
  const ownTextures = new Set<BaseTexture>(container.textures);

  return {
    entries,
    dispose() {
      entries.dispose();
      for (const material of addedMaterials) {
        if (ownMaterials.has(material)) scene.removeMaterial(material);
        else material.dispose();
      }
      for (const texture of addedTextures) {
        if (ownTextures.has(texture)) scene.removeTexture(texture);
        else texture.dispose();
      }
    },
  };
}
