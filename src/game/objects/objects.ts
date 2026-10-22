import type { GraphicsSettings } from "../graphics-settings";
import { createObjectEffects, type ObjectEffects } from "./property-visuals";
import type { Scene } from "@babylonjs/core/scene";
import type { RenderSnapshot } from "@bridge/render-snapshot";
import { starterObjects } from "@content/objects";
import type { ObjectId } from "@shared/ids";
import type { ShadowGenerator } from "@babylonjs/core/Lights/Shadows/shadowGenerator";
import type { AssetStore } from "../assets/asset-store";
import type { ObjectPoints } from "../map/object-points";
import type { PlayerInteraction } from "../interaction/player-interaction";
import { createObjectModels, type ObjectModel } from "./object-model";
import { objectPlacements } from "./object-placement";

export interface Objects {
  readonly models: ReadonlyMap<ObjectId, ObjectModel>;
  snapshot(snapshot: RenderSnapshot): void;
  update(): void;
  dispose(): void;
}

/** Reconcile snapshot objects, preserving meshes until their visual properties change. O(N log N + M), O(N + M) space. */
export function createObjects(options: {
  scene: Scene;
  assets: AssetStore;
  points: ObjectPoints;
  interaction: PlayerInteraction | null;
  shadows: ShadowGenerator | null;
  settings: GraphicsSettings;
  reducedMotion: () => boolean;
}): Objects {
  const pool = createObjectModels(options.scene, options.assets);
  const content = new Map(starterObjects.map((object) => [object.id, object]));
  const models = new Map<ObjectId, ObjectModel>();
  let paused = false;
  const effects = new Map<ObjectId, ObjectEffects>();
  const signatures = new Map<ObjectId, string>();
  const unregister = new Map<ObjectId, () => void>();
  function remove(id: ObjectId) {
    const model = models.get(id);
    if (!model) return;
    unregister.get(id)?.();
    unregister.delete(id);
    for (const mesh of model.meshes) options.shadows?.removeShadowCaster(mesh, false);
    effects.get(id)?.dispose();
    effects.delete(id);
    model.dispose();
    models.delete(id);
    signatures.delete(id);
  }
  return {
    models,
    snapshot(snapshot) {
      paused = snapshot.paused;
      const spots = objectPlacements(snapshot.objects, options.points);
      for (const id of models.keys()) if (!spots.has(id)) remove(id);
      for (const object of snapshot.objects) {
        const spot = spots.get(object.id),
          data = content.get(object.id);
        if (!spot || !data) continue;
        const signature = JSON.stringify(object.properties);
        if (signatures.get(object.id) !== signature) remove(object.id);
        let model = models.get(object.id);
        if (!model) {
          model = pool.create(data, object.properties) ?? undefined;
          if (!model) continue;
          effects.set(
            object.id,
            createObjectEffects(model.root, data.looks, object.properties, options.settings),
          );
          models.set(object.id, model);
          signatures.set(object.id, signature);
          for (const mesh of model.meshes) options.shadows?.addShadowCaster(mesh, false);
          const root = model.root;
          const undo = options.interaction?.register({
            id: object.id,
            kind: "object",
            position: () => root.position,
          });
          if (undo) unregister.set(object.id, undo);
        }
        model.root.position.copyFrom(spot.position);
        model.root.rotation.y = ((spot.facing ?? 0) * Math.PI) / 180;
      }
      options.shadows?.getShadowMap()?.resetRefreshCounter();
    },
    update() {
      for (const effect of effects.values()) effect.update(paused, options.reducedMotion());
    },
    dispose() {
      for (const id of models.keys()) remove(id);
      pool.dispose();
    },
  };
}
