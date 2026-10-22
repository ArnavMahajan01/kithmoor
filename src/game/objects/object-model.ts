import { applyPropertyLooks } from "./property-visuals";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import type { Material } from "@babylonjs/core/Materials/material";
import type { AssetStore } from "../assets/asset-store";
import type { Scene } from "@babylonjs/core/scene";
import type { WorldObject } from "@sim/objects";
import type { RenderObject } from "@bridge/render-snapshot";

export interface ObjectModel {
  readonly root: TransformNode;
  readonly meshes: readonly AbstractMesh[];
  dispose(): void;
}

/** Templates share geometry/materials across identical model/property combinations. O(M) per new model, O(M) per copy. */
export function createObjectModels(scene: Scene, assets: AssetStore) {
  const templates = new Map<
    string,
    { root: TransformNode; materials: Material[]; dispose(): void }
  >();
  return {
    create(content: WorldObject, properties: RenderObject["properties"]): ObjectModel | null {
      if (!content.modelKey || !assets.hasModel(content.modelKey)) return null;
      const key = `${content.modelKey}:${JSON.stringify(content.looks)}:${JSON.stringify(properties)}`;
      let template = templates.get(key);
      if (!template) {
        const entries = assets
          .model(content.modelKey)
          .instantiateModelsToScene((name) => name, true, { doNotInstantiate: true });
        const root = new TransformNode(`template:${key}`, scene);
        for (const node of entries.rootNodes) node.parent = root;
        for (const group of entries.animationGroups) group.stop();
        const materials = [
          ...new Set(root.getChildMeshes().flatMap((m) => (m.material ? [m.material] : []))),
        ];
        applyPropertyLooks(root, content.looks, properties);
        for (const mesh of root.getChildMeshes()) mesh.receiveShadows = true;
        root.setEnabled(false);
        template = {
          root,
          materials,
          dispose() {
            entries.dispose();
            root.dispose();
            for (const material of materials) material.dispose();
          },
        };
        templates.set(key, template);
      }
      const root = template.root.instantiateHierarchy(
        null,
        { doNotInstantiate: false },
        (source, copy) => copy.setEnabled(source.isEnabled(false)),
      )!;
      root.name = content.id;
      root.setEnabled(true);
      const meshes = root.getChildMeshes().filter((mesh) => mesh.getTotalVertices() > 0);
      for (const mesh of meshes) {
        mesh.isPickable = true;
      }
      return { root, meshes, dispose: () => root.dispose() };
    },
    dispose() {
      for (const template of templates.values()) template.dispose();
      templates.clear();
    },
  };
}
