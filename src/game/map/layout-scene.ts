import "@babylonjs/core/Meshes/thinInstanceMesh";
// Zone and blocker boxes have no material of their own, so Babylon falls back to its default (standard) material.
import "@babylonjs/core/Materials/standardMaterial";
import type { AssetContainer } from "@babylonjs/core/assetContainer";
import type { PickingInfo } from "@babylonjs/core/Collisions/pickingInfo";
import type { Material } from "@babylonjs/core/Materials/material";
import { Matrix, Quaternion, Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { Scene } from "@babylonjs/core/scene";
import type { CatalogEntry } from "./catalog";
import {
  buildGroundMesh,
  pointCount,
  updateGroundMesh,
  type GroundData,
  type GroundRegion,
} from "./ground";
import { buildCobbles, buildWater, effectiveGround, waterBlocks } from "./terrain-features";
import {
  markerNodeName,
  type LayoutGround,
  type LayoutItem,
  type LayoutMarker,
  type LayoutPath,
  type LayoutScatter,
  type LayoutWater,
  type MapLayout,
  SCATTER_STRIDE,
} from "./layout";
import type { SceneMarker, VillageScene } from "./load-village";
import { HIDDEN_KINDS, parseSceneName, type MarkerKind } from "./scene-names";

// Builds a village from a layout (spec 220d; the `map-editor` skill). Each catalog model the layout uses becomes
// template meshes, copied once from its loaded container and baked with the glTF root plus a half turn, so Blender's
// north lands on +Z and its east on +X. Every placed item is one thin instance on its model's templates: a model used
// 200 times is still one draw call per material. Materials are shared by name across models, so each texture binds
// once. Markers become the nodes the scene conventions name (spec 217), so everything that reads a `.glb` village
// (VillageScene, specs 221–225) reads this one the same way. The editor changes items in place through the same object.

/** North in a layout village: Babylon +Z (east is +X; Babylon is left-handed, so +Y rotation turns clockwise). */
export const LAYOUT_NORTH = new Vector3(0, 0, 1);

const DEG = Math.PI / 180;
/** The glTF root mirrors Blender's axes onto -X / -Z; this half turn brings north to +Z and east to +X. */
const HALF_TURN = Matrix.RotationY(Math.PI);

/** An item's world matrix: scale, then pitch / yaw / roll, then its position. */
export function itemMatrix(
  item: Pick<LayoutItem, "position" | "yaw" | "pitch" | "roll" | "scale">,
): Matrix {
  return Matrix.Compose(
    new Vector3(...item.scale),
    Quaternion.RotationYawPitchRoll(item.yaw * DEG, item.pitch * DEG, item.roll * DEG),
    new Vector3(...item.position),
  );
}

/** One model's templates and its instances. Instances can't be removed from the middle, so the last fills the gap. */
class InstanceSet {
  readonly meshes: Mesh[];
  private buffer = new Float32Array(16 * 4);
  private readonly ids: string[] = [];
  private readonly index = new Map<string, number>();

  constructor(meshes: Mesh[]) {
    this.meshes = meshes;
  }

  get count(): number {
    return this.ids.length;
  }

  /** The items placed on these templates. */
  get placed(): readonly string[] {
    return this.ids;
  }

  has(id: string): boolean {
    return this.index.has(id);
  }

  idAt(instance: number): string | undefined {
    return this.ids[instance];
  }

  /** Adds or moves one instance. O(1), or O(N) when the buffer grows. */
  set(id: string, matrix: Matrix): void {
    let at = this.index.get(id);
    if (at === undefined) {
      at = this.ids.length;
      this.ids.push(id);
      this.index.set(id, at);
      if (this.ids.length * 16 > this.buffer.length) {
        const bigger = new Float32Array(this.buffer.length * 2);
        bigger.set(this.buffer);
        this.buffer = bigger;
        this.write(at, matrix);
        this.upload(true);
        return;
      }
    }
    this.write(at, matrix);
    this.upload(false);
  }

  /** Takes one instance out, moving the last one into its place. O(1). */
  remove(id: string): void {
    const at = this.index.get(id);
    if (at === undefined) return;
    const last = this.ids.length - 1;
    const lastId = this.ids[last]!;
    if (at !== last) {
      this.buffer.copyWithin(at * 16, last * 16, last * 16 + 16);
      this.ids[at] = lastId;
      this.index.set(lastId, at);
    }
    this.ids.pop();
    this.index.delete(id);
    this.upload(false);
  }

  private write(at: number, matrix: Matrix): void {
    matrix.copyToArray(this.buffer, at * 16);
  }

  private upload(resized: boolean): void {
    for (const mesh of this.meshes) {
      if (resized || !mesh.hasThinInstances)
        mesh.thinInstanceSetBuffer("matrix", this.buffer, 16, false);
      // The count first: an update uploads only as many matrices as the count says.
      mesh.thinInstanceCount = this.ids.length;
      mesh.thinInstanceBufferUpdated("matrix");
      mesh.isVisible = this.ids.length > 0;
    }
  }

  /** Bounds follow the instances; call after a batch of changes (culling, shadows and picking read them). O(N). */
  refreshBounds(): void {
    for (const mesh of this.meshes)
      if (this.ids.length > 0) mesh.thinInstanceRefreshBoundingInfo(false);
  }

  dispose(): void {
    for (const mesh of this.meshes) mesh.dispose(false, false);
  }
}

export interface LayoutSceneOptions {
  /** The loaded container for a catalog model, or undefined if it wasn't loaded. */
  readonly models: (key: string) => AssetContainer | undefined;
  readonly catalog: ReadonlyMap<string, CatalogEntry>;
  /** The editor picks single instances; the game doesn't need to. */
  readonly pickable?: boolean;
  /** The ground's heights and paint, when the layout has a ground (220k). */
  readonly ground?: GroundData;
  /**
   * The fraction of each grass and flower layer drawn (a layer of plants only), 0–1: the graphics settings'
   * `grassDensity` in the game, 1 in the editor (220m). Default 1.
   */
  readonly scatterDensity?: number;
}

export interface LayoutScene {
  /** What the game reads: markers, scenery, north, bounds (as for a `.glb` village). */
  readonly village: VillageScene;
  /** Adds or updates one item (a model change moves it to the new model's templates). O(1) for a known model. */
  setItem(item: LayoutItem): void;
  removeItem(id: string): void;
  /** Rebuilds the marker nodes from the list. O(M). */
  setMarkers(markers: readonly LayoutMarker[]): void;
  /** The item a pick hit, or null (needs `pickable`). */
  itemAt(pick: PickingInfo): string | null;
  /** Recomputes bounds after edits. O(N). */
  refreshBounds(): void;
  /**
   * Drops a model's templates (it was rebuilt); returns the items that were placed on them, to set again once the new
   * file has loaded. The old container stays in the scene until `remove()`, since other models may share its
   * materials. O(K) for K copies.
   */
  forgetModel(model: string): string[];
  /**
   * Shows new ground data (after a brush stroke, or a ground added or removed); only `region` changed, if given.
   * O(P) for the ground's points.
   */
  setGround(
    ground: LayoutGround | undefined,
    data: GroundData | undefined,
    region?: GroundRegion,
  ): void;
  /** The ground mesh, if there is a ground. */
  readonly groundMesh: Mesh | null;
  /** Shows new paths and water (they are drawn into the ground). O(P · S). */
  setFeatures(paths: readonly LayoutPath[], water: readonly LayoutWater[]): void;
  /** Shows the scatter layers; only layers that changed (a new object) are rebuilt. O(C) for their C copies. */
  setScatter(layers: readonly LayoutScatter[]): void;
  /** Problems found so far (unknown or missing models), one line each. */
  readonly problems: readonly string[];
}

/**
 * Puts a layout village into the scene. Time O(I + M + V) for I items, M markers and V template vertices (each model
 * is copied once however often it is placed), space O(I + V).
 */
export function createLayoutScene(
  scene: Scene,
  layout: MapLayout,
  options: LayoutSceneOptions,
): LayoutScene {
  const problems: string[] = [];
  const containers = new Set<AssetContainer>();
  const sharedMaterials = new Map<string, Material>();
  const containerOf = new Map<string, AssetContainer>();
  const sets = new Map<string, InstanceSet>();
  /** Which set each item is in, so an update or removal finds it in O(1). */
  const placedIn = new Map<string, InstanceSet>();
  const navMeshes: Mesh[] = [];
  let markerNodes: TransformNode[] = [];
  let markers: Record<MarkerKind, SceneMarker[]> = emptyMarkers();
  const reported = new Set<string>();

  function report(problem: string): void {
    if (reported.has(problem)) return;
    reported.add(problem);
    problems.push(problem);
  }

  /** The templates for a model (and shadow choice), made on first use. */
  function setFor(model: string, castShadow: boolean): InstanceSet | null {
    const key = castShadow ? model : `${model}|no-shadow`;
    const existing = sets.get(key);
    if (existing) return existing;
    const meshes = templatesFor(model, `model:${key}`, true);
    if (!meshes) return null;
    const set = new InstanceSet(meshes);
    sets.set(key, set);
    return set;
  }

  /**
   * New template meshes for a model, named `<prefix>:<n>`; null (with a problem reported) if it can't be. With `nav`,
   * a walkable model's meshes (and any `nav:` mesh) become ground the navmesh reads. O(V) for the model's vertices.
   */
  function templatesFor(model: string, prefix: string, nav: boolean): Mesh[] | null {
    if (!options.catalog.has(model)) {
      report(`model "${model}" isn't in the catalog`);
      return null;
    }
    const container = options.models(model);
    if (!container) {
      report(`model "${model}" wasn't loaded`);
      return null;
    }
    containerOf.set(model, container);
    if (!containers.has(container)) {
      containers.add(container);
      // The materials and textures go into the scene with the container; its own meshes stay hidden.
      container.addAllToScene();
      for (const mesh of container.meshes) mesh.setEnabled(false);
    }
    const meshes: Mesh[] = [];
    for (const source of container.meshes) {
      if (!(source instanceof Mesh) || source.getTotalVertices() === 0) continue;
      source.computeWorldMatrix(true);
      const parsed = parseSceneName(source.name);
      // A walkable model (a bridge deck, 220l) is ground the navmesh reads, like the land's `nav:` meshes.
      const walkable = nav && options.catalog.get(model)?.walkable === true;
      const navName = nav && parsed.ok && parsed.marker?.kind === "nav";
      const isNav = navName || walkable;
      const name = navName
        ? source.name
        : walkable
          ? `nav:walkable-${prefix.slice("model:".length).replace("|", "-")}-${meshes.length}`
          : `${prefix}:${meshes.length}`;
      const template = new Mesh(name, scene);
      VertexData.ExtractFromMesh(source, true, true).applyToMesh(template);
      template.bakeTransformIntoVertices(source.getWorldMatrix().multiply(HALF_TURN));
      // The root's mirror makes the bake flip the triangles' winding; the loaded mesh was drawn with that mirror in its
      // world matrix, which Babylon draws with the culling reversed. With the mirror baked in and an identity world,
      // the original winding is the one that faces out, so flip it back.
      template.flipFaces(false);
      template.hasVertexAlpha = false;
      const material = source.material;
      if (material) {
        const shared = sharedMaterials.get(material.name) ?? material;
        sharedMaterials.set(material.name, shared);
        template.material = shared;
      }
      template.isPickable = options.pickable === true || isNav;
      template.thinInstanceEnablePicking = options.pickable === true;
      template.freezeWorldMatrix();
      if (isNav) navMeshes.push(template);
      meshes.push(template);
    }
    return meshes;
  }

  function setItem(item: LayoutItem): void {
    const before = placedIn.get(item.id);
    const set = item.hidden ? null : setFor(item.model, item.castShadow);
    if (before && before !== set) {
      before.remove(item.id);
      placedIn.delete(item.id);
    }
    if (!set) return;
    set.set(item.id, itemMatrix(item));
    placedIn.set(item.id, set);
  }

  function removeItem(id: string): void {
    placedIn.get(id)?.remove(id);
    placedIn.delete(id);
  }

  let currentMarkers: readonly LayoutMarker[] = layout.markers;
  function setMarkers(list: readonly LayoutMarker[]): void {
    currentMarkers = list;
    for (const node of markerNodes) node.dispose();
    markerNodes = [];
    markers = emptyMarkers();
    const names = new Set<string>();
    // Water keeps feet out with blocks of its own (220l).
    for (const marker of [...list, ...waterBlocks(terrain.water)]) {
      const name = markerNodeName(marker);
      if (names.has(name)) {
        report(`two markers are named "${name}"`);
        continue;
      }
      names.add(name);
      const node = markerNode(scene, name, marker);
      markerNodes.push(node);
      markers[marker.kind].push({ name, kind: marker.kind, parts: name.split(":").slice(1), node });
    }
    for (const mesh of navMeshes)
      markers.nav.push({
        name: mesh.name,
        kind: "nav",
        parts: mesh.name.split(":").slice(1),
        node: mesh,
      });
    for (const kind of Object.keys(markers) as MarkerKind[])
      markers[kind].sort((a, b) => a.name.localeCompare(b.name));
  }

  // The ground (220k) with the paths and water drawn into it (220l): the painted ground stays as it is in `base`;
  // what is shown is `effectiveGround` of it.
  let groundMesh: Mesh | null = null;
  let waterMeshes: Mesh[] = [];
  let cobbles: Mesh | null = null;
  let terrain: {
    ground: LayoutGround | undefined;
    base: GroundData | undefined;
    paths: readonly LayoutPath[];
    water: readonly LayoutWater[];
  } = { ground: layout.ground, base: options.ground, paths: layout.paths, water: layout.water };

  function clearTerrain(): void {
    if (groundMesh) {
      navMeshes.splice(navMeshes.indexOf(groundMesh), 1);
      groundMesh.material?.dispose();
      groundMesh.dispose();
      groundMesh = null;
    }
    clearFeatures();
  }

  function clearFeatures(): void {
    for (const m of waterMeshes) m.dispose(false, true);
    waterMeshes = [];
    cobbles?.dispose(false, true);
    cobbles = null;
  }

  /** Shows the terrain; `region`: only that rectangle of the painted ground changed (a brush dab). */
  function showTerrain(region?: GroundRegion, featuresChanged = true): void {
    const { ground, base, paths, water } = terrain;
    if (!ground || !base) {
      clearTerrain();
      if (featuresChanged) waterMeshes = buildWater(scene, water);
      return;
    }
    const plain = paths.length === 0 && water.length === 0;
    const shown = effectiveGround(ground, base, paths, water);
    if (groundMesh && plain && region) updateGroundMesh(groundMesh, ground, shown, region);
    else if (groundMesh && groundMesh.getTotalVertices() === pointCount(ground))
      updateGroundMesh(groundMesh, ground, shown);
    else {
      if (groundMesh) clearTerrain();
      groundMesh = buildGroundMesh(scene, ground, shown);
      navMeshes.push(groundMesh);
      featuresChanged = true;
    }
    if (featuresChanged || !plain) {
      clearFeatures();
      waterMeshes = buildWater(scene, water);
      cobbles = buildCobbles(scene, ground, shown, paths);
    }
  }
  showTerrain();

  // Scatter layers (220m): one set of templates per layer and model, holding all its copies in one buffer.
  const scatterSets = new Map<string, Mesh[]>();
  let scatterShown = new Map<string, LayoutScatter>();
  const density = Math.max(0, Math.min(1, options.scatterDensity ?? 1));

  function setScatter(layers: readonly LayoutScatter[]): void {
    const next = new Map(layers.map((l) => [l.id, l]));
    for (const [key, meshes] of scatterSets) {
      const id = key.slice(0, key.indexOf("|"));
      if (next.get(id)?.models.includes(key.slice(id.length + 1))) continue;
      for (const mesh of meshes) mesh.dispose(false, false);
      scatterSets.delete(key);
    }
    for (const layer of layers) {
      if (scatterShown.get(layer.id) === layer) continue;
      const plants = layer.models.every((m) => options.catalog.get(m)?.category === "plant");
      const matrices = scatterMatrices(layer, plants ? density : 1);
      layer.models.forEach((model, m) => {
        const key = `${layer.id}|${model}`;
        const meshes =
          scatterSets.get(key) ?? templatesFor(model, `scatter:${layer.id}:${model}`, false);
        if (!meshes) return;
        scatterSets.set(key, meshes);
        const buffer = matrices[m]!;
        for (const mesh of meshes) {
          mesh.isPickable = false;
          mesh.isVisible = buffer.length > 0;
          if (buffer.length === 0) continue;
          mesh.thinInstanceSetBuffer("matrix", buffer, 16, true);
          mesh.thinInstanceRefreshBoundingInfo(false);
        }
      });
    }
    scatterShown = next;
  }
  const scatterMeshes = (shadows: boolean) =>
    [...scatterSets.entries()]
      .filter(
        ([key]) =>
          !shadows || options.catalog.get(key.slice(key.indexOf("|") + 1))?.category !== "plant",
      )
      .flatMap(([, meshes]) => meshes);

  for (const item of layout.items) setItem(item);
  setMarkers(layout.markers);
  setScatter(layout.scatter);
  for (const set of sets.values()) set.refreshBounds();

  const allMeshes = () => [...sets.values()].flatMap((s) => s.meshes);
  const village: VillageScene = {
    get markers() {
      return markers;
    },
    get scenery() {
      return [...allMeshes().filter((m) => !navMeshes.includes(m)), ...scatterMeshes(false)];
    },
    get casters() {
      // Grass and flowers don't cast shadows; scattered trees and rocks do.
      return [
        ...[...sets.entries()]
          .filter(([key]) => !key.endsWith("|no-shadow"))
          .flatMap(([, s]) => s.meshes),
        ...scatterMeshes(true),
      ];
    },
    north: LAYOUT_NORTH.clone(),
    get bounds() {
      return navBounds(navMeshes.length > 0 ? navMeshes : allMeshes());
    },
    problems,
    freezeMaterials() {
      for (const material of sharedMaterials.values()) material.freeze();
    },
    remove() {
      clearTerrain();
      for (const set of sets.values()) set.dispose();
      sets.clear();
      placedIn.clear();
      setScatter([]);
      for (const node of markerNodes) node.dispose();
      markerNodes = [];
      for (const container of containers) container.removeAllFromScene();
      containers.clear();
    },
  };

  return {
    village,
    setItem,
    removeItem,
    setMarkers,
    itemAt(pick) {
      const mesh = pick.pickedMesh;
      if (!mesh || pick.thinInstanceIndex < 0) return null;
      for (const set of sets.values())
        if (set.meshes.includes(mesh as Mesh)) return set.idAt(pick.thinInstanceIndex) ?? null;
      return null;
    },
    refreshBounds() {
      for (const set of sets.values()) set.refreshBounds();
    },
    setGround(ground, data, region) {
      terrain = { ...terrain, ground, base: data };
      showTerrain(region, false);
      setMarkers(currentMarkers);
    },
    setFeatures(paths, water) {
      terrain = { ...terrain, paths, water };
      showTerrain(undefined, true);
      setMarkers(currentMarkers);
    },
    get groundMesh() {
      return groundMesh;
    },
    setScatter,
    forgetModel(model) {
      const placed: string[] = [];
      for (const key of [model, `${model}|no-shadow`]) {
        const set = sets.get(key);
        if (!set) continue;
        placed.push(...set.placed);
        for (const id of set.placed) placedIn.delete(id);
        set.dispose();
        sets.delete(key);
      }
      // Scatter layers using it are built again by the next setScatter.
      for (const [key, meshes] of scatterSets) {
        if (key.slice(key.indexOf("|") + 1) !== model) continue;
        for (const mesh of meshes) mesh.dispose(false, false);
        scatterSets.delete(key);
        scatterShown.delete(key.slice(0, key.indexOf("|")));
      }
      // The rebuilt file's materials become the shared ones for its own templates.
      const old = containerOf.get(model);
      if (old)
        for (const [name, material] of sharedMaterials)
          if (old.materials.includes(material)) sharedMaterials.delete(name);
      containerOf.delete(model);
      return placed;
    },
    problems,
  };
}

/**
 * A scatter layer's copies as one matrix buffer per model. With `density` below 1, a stable share of the copies is
 * kept (the same ones every time), for the lower graphics presets. O(C).
 */
export function scatterMatrices(layer: LayoutScatter, density = 1): Float32Array[] {
  const lists: number[][] = layer.models.map(() => []);
  const scale = new Vector3();
  const turn = new Quaternion();
  const at = new Vector3();
  const m = new Matrix();
  const a = layer.instances;
  for (let n = 0; n * SCATTER_STRIDE < a.length; n += 1) {
    if (density < 1 && (Math.imul(n + 1, 2654435761) >>> 0) / 0x100000000 >= density) continue;
    const o = n * SCATTER_STRIDE;
    const list = lists[a[o]!];
    if (!list) continue;
    scale.setAll(a[o + 5]!);
    Quaternion.RotationYawPitchRollToRef(a[o + 4]! * DEG, 0, 0, turn);
    at.set(a[o + 1]!, a[o + 2]!, a[o + 3]!);
    Matrix.ComposeToRef(scale, turn, at, m);
    m.copyToArray(list, list.length);
  }
  return lists.map((l) => new Float32Array(l));
}

function emptyMarkers(): Record<MarkerKind, SceneMarker[]> {
  return { zone: [], spawn: [], anchor: [], point: [], slot: [], door: [], nav: [], block: [] };
}

/** A marker as a scene node: zones and blockers as hidden boxes standing on the ground, the rest as points. */
function markerNode(scene: Scene, name: string, marker: LayoutMarker): TransformNode {
  const [x, y, z] = marker.position;
  if (marker.kind === "zone" || marker.kind === "block") {
    const [w, h, d] = marker.size;
    const box = CreateBox(name, { width: w, height: h, depth: d }, scene);
    box.position.set(x, y + h / 2, z);
    box.rotation.y = marker.yaw * DEG;
    box.isVisible = !HIDDEN_KINDS.has(marker.kind);
    box.isPickable = false;
    box.computeWorldMatrix(true);
    box.freezeWorldMatrix();
    return box;
  }
  const node = new TransformNode(name, scene);
  node.position.set(x, y, z);
  // Read the same way as a `.glb` village's custom properties (spec 217).
  const facing = "facing" in marker ? marker.facing : undefined;
  node.metadata = { gltf: { extras: facing === undefined ? {} : { facing } } };
  node.computeWorldMatrix(true);
  node.freezeWorldMatrix();
  return node;
}

/** The ground extent of some meshes. O(N). */
function navBounds(meshes: readonly AbstractMesh[]): { min: Vector3; max: Vector3 } {
  const min = new Vector3(Infinity, Infinity, Infinity);
  const max = new Vector3(-Infinity, -Infinity, -Infinity);
  for (const mesh of meshes) {
    if (!mesh.isVisible && !mesh.name.startsWith("nav:")) continue;
    const box = mesh.getBoundingInfo().boundingBox;
    min.minimizeInPlace(box.minimumWorld);
    max.maximizeInPlace(box.maximumWorld);
  }
  return { min, max };
}
