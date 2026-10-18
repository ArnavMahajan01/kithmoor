import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial";
import type { Material } from "@babylonjs/core/Materials/material";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import type { Scene } from "@babylonjs/core/scene";
import type { GraphicsSettings } from "../graphics-settings";
import type { VillageScene } from "../map/load-village";
import type { Navmesh } from "../map/navmesh";
import type { GroundData } from "../map/ground";
import type { LayoutWater } from "../map/layout";
import type { LayoutGround } from "../map/layout";
import type { LayoutPath } from "../map/layout";
import { addMeadow, meadowMatrices } from "./meadow";
import { WindPlugin } from "./wind";
import { WaterPlugin } from "./water";

export interface EnvironmentEffects {
  readonly grass: Mesh | null;
  update(dtSeconds: number): void;
  dispose(): void;
}

/** Owns dynamic material copies. Source materials stay reusable when the world exits and re-enters. */
export function addEnvironment(
  scene: Scene,
  village: VillageScene,
  options: {
    readonly settings: GraphicsSettings;
    readonly navmesh: Navmesh | null;
    readonly paths: readonly LayoutPath[];
    readonly water?: readonly LayoutWater[];
    readonly ground?: { descriptor: LayoutGround; data: GroundData };
    readonly reducedMotion: () => boolean;
  },
): EnvironmentEffects {
  let time = 0;
  const clock = () => time;
  const originals = new Map<AbstractMesh, Material>();
  const copies = new Map<string, Material>();
  // Includes layout river surfaces, which deliberately aren't scenery or shadow casters.
  for (const mesh of [
    ...new Set([...village.scenery, ...scene.meshes.filter((m) => m.name.startsWith("water:"))]),
  ]) {
    const material = mesh.material;
    if (!(material instanceof PBRMaterial)) continue;
    const water = mesh.name.startsWith("water:") || /water/i.test(material.name);
    const plant = /(?:model:|scatter:|scenery-)(?:[^:]+:)?(?:tree|bush|grass|flowers)[-:]/.test(
      mesh.name,
    );
    if (!water && !plant) continue;
    if (water && mesh instanceof Mesh) {
      const positions = mesh.getVerticesData("position") ?? [];
      const uv = mesh.name.startsWith("water:") ? mesh.getVerticesData("uv") : null;
      const box = mesh.getBoundingInfo().boundingBox;
      const coords: number[] = [];
      for (let i = 0; i < positions.length; i += 3)
        coords.push(
          (positions[i]! - box.minimum.x) / Math.max(0.001, box.maximum.x - box.minimum.x),
          (positions[i + 2]! - box.minimum.z) / Math.max(0.001, box.maximum.z - box.minimum.z),
        );
      // A dedicated attribute keeps the rim even when the PBR material has no texture and disables its UV path.
      mesh.setVerticesData("waterEdge", uv ?? coords, false, 2);
    }
    const key = `${water ? "water" : "wind"}:${material.uniqueId}`;
    let copy = copies.get(key);
    if (!copy) {
      copy = material.clone(`${key}:${material.name}`)!;
      copy.unfreeze();
      if (water) new WaterPlugin(copy as PBRMaterial, clock, !mesh.name.startsWith("water:"));
      else new WindPlugin(copy, clock, /grass|flowers/.test(mesh.name) ? 0.1 : 0.012);
      copies.set(key, copy);
    }
    originals.set(mesh, material);
    mesh.material = copy;
  }
  const count = options.settings.windGrass ? Math.round(5000 * options.settings.grassDensity) : 0;
  const grass =
    count > 0 && options.navmesh
      ? addMeadow(
          scene,
          meadowMatrices(
            village.bounds,
            options.navmesh,
            options.paths,
            count,
            options.ground,
            options.water,
          ),
          clock,
        )
      : null;
  function update(dt: number) {
    if (!options.reducedMotion()) time += Math.min(0.1, Math.max(0, dt));
  }
  const observer = scene.onBeforeRenderObservable.add(() =>
    update(scene.getEngine().getDeltaTime() / 1000),
  );
  return {
    grass,
    update,
    dispose() {
      scene.onBeforeRenderObservable.remove(observer);
      grass?.dispose(false, true);
      for (const [mesh, material] of originals) if (!mesh.isDisposed()) mesh.material = material;
      const sharedTextures = new Set([...originals.values()].flatMap((m) => m.getActiveTextures()));
      for (const copy of copies.values()) {
        const owned = copy.getActiveTextures().filter((t) => !sharedTextures.has(t));
        copy.dispose(false, false);
        for (const texture of owned) texture.dispose();
      }
    },
  };
}
