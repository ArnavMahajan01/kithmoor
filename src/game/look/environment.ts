import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial";
import type { Material } from "@babylonjs/core/Materials/material";
import type { BaseTexture } from "@babylonjs/core/Materials/Textures/baseTexture";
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
import { TerrainPlugin } from "./terrain-material";
import { addLandscape } from "./landscape";
import { addGroundDetails } from "./ground-details";
import { effectiveGround } from "../map/terrain-features";

export interface EnvironmentLayout {
  readonly navmesh: Pick<Navmesh, "closestPoint"> | null;
  readonly paths: readonly LayoutPath[];
  readonly water?: readonly LayoutWater[];
  readonly ground?: { descriptor: LayoutGround; data: GroundData };
}

export interface EnvironmentEffects {
  readonly grass: Mesh | null;
  /** Restore source materials before layout mutations dispose or replace meshes. */
  suspendMaterials(): void;
  /** Rebind changed meshes, reusing textures. Decoration can be deferred during a brush stroke. */
  refresh(village: VillageScene, layout: EnvironmentLayout, decorations?: boolean): void;
  update(dtSeconds: number): void;
  dispose(): void;
}

/** Owns reusable material copies and decoration. Sources remain owned by the layout/model library. */
export function addEnvironment(
  scene: Scene,
  village: VillageScene,
  options: EnvironmentLayout & {
    readonly settings: GraphicsSettings;
    readonly reducedMotion: () => boolean;
  },
): EnvironmentEffects {
  let time = 0;
  const clock = () => time;
  const originals = new Map<AbstractMesh, Material>();
  const copies = new Map<
    string,
    {
      material: Material;
      textures: BaseTexture[];
    }
  >();
  let grass: Mesh | null = null;
  let landscape: Mesh | null = null;
  let pebbles: Mesh | null = null;
  function suspendMaterials(): void {
    for (const [mesh, original] of originals) if (!mesh.isDisposed()) mesh.material = original;
    originals.clear();
  }
  function release(key: string): void {
    const copy = copies.get(key);
    if (!copy) return;
    copy.material.dispose(false, false);
    for (const texture of copy.textures) texture.dispose();
    copies.delete(key);
  }
  function refresh(village: VillageScene, layout: EnvironmentLayout, decorations = true): void {
    suspendMaterials();
    const used = new Set<string>();
    // Includes layout river surfaces, which deliberately aren't scenery or shadow casters.
    for (const mesh of [
      ...new Set([
        ...village.scenery,
        ...village.markers.nav.flatMap(({ node }) => (node instanceof Mesh ? [node] : [])),
        ...scene.meshes.filter((m) => m.name.startsWith("water:")),
      ]),
    ]) {
      const material = mesh.material;
      if (!(material instanceof PBRMaterial)) continue;
      const water = mesh.name.startsWith("water:") || /water/i.test(material.name);
      const round =
        !mesh.name.startsWith("water:") ||
        (layout.water?.some((w) => w.kind === "pond" && `water:${w.id}` === mesh.name) ?? false);
      const terrain =
        mesh.isVerticesDataPresent("terrainBlend") && options.settings.terrainTextures !== "off";
      const plant = /(?:model:|scatter:|scenery-)(?:[^:]+:)?(?:tree|bush|grass|flowers)[-:]/.test(
        mesh.name,
      );
      if (!water && !plant && !terrain) continue;
      if (water && mesh instanceof Mesh) {
        const positions = mesh.getVerticesData("position") ?? [];
        const uv = !round ? mesh.getVerticesData("uv") : null;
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
      const key = terrain ? "terrain" : `${water ? `water:${round}` : "wind"}:${material.uniqueId}`;
      used.add(key);
      let copy = copies.get(key)?.material;
      if (!copy) {
        copy = material.clone(`${key}:${material.name}`)!;
        copy.unfreeze();
        if (terrain)
          new TerrainPlugin(copy as PBRMaterial, scene, options.settings.terrainTextures);
        else if (water) new WaterPlugin(copy as PBRMaterial, clock, round);
        else new WindPlugin(copy, clock, /grass|flowers/.test(mesh.name) ? 0.1 : 0.012);
        const shared = new Set(material.getActiveTextures());
        copies.set(key, {
          material: copy,
          textures: copy.getActiveTextures().filter((texture) => !shared.has(texture)),
        });
      }
      originals.set(mesh, material);
      mesh.material = copy;
    }
    for (const key of copies.keys()) if (!used.has(key)) release(key);
    if (!decorations) return;
    grass?.dispose(false, true);
    landscape?.dispose(false, true);
    pebbles?.dispose(false, true);
    const bounds = village.bounds;
    const validBounds =
      [...bounds.min.asArray(), ...bounds.max.asArray()].every(Number.isFinite) &&
      bounds.max.x > bounds.min.x &&
      bounds.max.z > bounds.min.z;
    const count =
      options.settings.windGrass && validBounds
        ? Math.round(18000 * options.settings.grassDensity)
        : 0;
    landscape =
      options.settings.landscape && validBounds && layout.ground
        ? addLandscape(scene, village.bounds, layout.ground)
        : null;
    const detailedGround = layout.ground
      ? {
          descriptor: layout.ground.descriptor,
          data: effectiveGround(
            layout.ground.descriptor,
            layout.ground.data,
            layout.paths,
            layout.water ?? [],
          ),
        }
      : undefined;
    pebbles =
      detailedGround && options.settings.terrainTextures !== "off"
        ? addGroundDetails(
            scene,
            detailedGround,
            layout.paths,
            layout.water ?? [],
            options.settings.grassDensity,
          )
        : null;
    grass =
      count > 0 && layout.navmesh
        ? addMeadow(
            scene,
            meadowMatrices(
              village.bounds,
              layout.navmesh,
              layout.paths,
              count,
              detailedGround,
              layout.water,
            ),
            clock,
          )
        : null;
  }
  refresh(village, options);
  function update(dt: number) {
    if (!options.reducedMotion()) time += Math.min(0.1, Math.max(0, dt));
  }
  const observer = scene.onBeforeRenderObservable.add(() =>
    update(scene.getEngine().getDeltaTime() / 1000),
  );
  return {
    get grass() {
      return grass;
    },
    suspendMaterials,
    refresh,
    update,
    dispose() {
      scene.onBeforeRenderObservable.remove(observer);
      grass?.dispose(false, true);
      landscape?.dispose(false, true);
      pebbles?.dispose(false, true);
      suspendMaterials();
      for (const key of copies.keys()) release(key);
    },
  };
}
