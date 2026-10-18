import type { AssetContainer } from "@babylonjs/core/assetContainer";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { HIDDEN_KINDS, parseSceneName, type MarkerKind, type MarkerName } from "./scene-names";

// Puts the loaded village (assets/maps/village.glb, spec 218) into its scene and sorts its nodes (spec 219): scenery is
// shown, the zone and blocker volumes are hidden, and every named marker is handed on, grouped by kind, to the specs
// that read them (navmesh 221, zones 222, spawns and anchors 224, object points 225). World matrices are frozen at once
// (nothing in the village moves); materials once the lighting is in (`freezeMaterials`). The village is added as it was loaded, not copied, so node names stay exactly as authored.

export interface SceneMarker {
  readonly name: string;
  readonly kind: MarkerKind;
  /** The name's parts after the kind: `anchor:well:2` -> ["well", "2"]. */
  readonly parts: readonly string[];
  readonly node: TransformNode;
}

export interface VillageScene {
  /** The named markers, by kind (empty lists for kinds the file has none of). */
  readonly markers: Readonly<Record<MarkerKind, readonly SceneMarker[]>>;
  /** The meshes that are seen and aren't markers (buildings, props, trees): what receives shadows. */
  readonly scenery: readonly AbstractMesh[];
  /** The scenery that casts shadows (a layout can turn casting off per item, spec 220d). */
  readonly casters: readonly AbstractMesh[];
  /** The direction of north in the game's world, on the ground (the scene's convention: glTF -Z). */
  readonly north: Vector3;
  /** The walkable ground's extent in world space (the `nav:` meshes), what the overview camera frames. */
  readonly bounds: { readonly min: Vector3; readonly max: Vector3 };
  /** Names that look like markers but break the rules; they are left out of `markers`. */
  readonly problems: readonly string[];
  /**
   * Freezes the village's materials. Call once the lights and shadows are set up: a frozen material doesn't pick up
   * lights or shadows added after it was frozen.
   */
  freezeMaterials(): void;
  /** Takes the village out of the scene again (the container keeps it for next time). */
  remove(): void;
}

const emptyMarkers = (): Record<MarkerKind, SceneMarker[]> => ({
  zone: [],
  spawn: [],
  anchor: [],
  point: [],
  slot: [],
  door: [],
  nav: [],
  block: [],
});

/** Time O(N) for N nodes and meshes in the village, space O(N). */
export function addVillage(container: AssetContainer): VillageScene {
  container.addAllToScene();
  const markers = emptyMarkers();
  const problems: string[] = [];
  const scenery: AbstractMesh[] = [];
  const nodes: TransformNode[] = [...container.transformNodes, ...container.meshes];
  let root: TransformNode | null = null;

  for (const node of nodes) {
    if (node.name === "__root__") root = node;
    const parsed = parseSceneName(node.name);
    if (!parsed.ok) {
      problems.push(parsed.error);
      continue;
    }
    const marker: MarkerName | null = parsed.marker;
    if (marker) markers[marker.kind].push({ name: node.name, ...marker, node });
    if (node instanceof AbstractMesh) {
      if (marker && HIDDEN_KINDS.has(marker.kind)) {
        node.isVisible = false;
        node.isPickable = false;
      } else if (!marker || marker.kind === "nav") {
        node.isPickable = marker?.kind === "nav";
        if (!marker && node.getTotalVertices() > 0) scenery.push(node);
      }
    }
  }
  for (const list of Object.values(markers)) list.sort((a, b) => a.name.localeCompare(b.name));

  // Nothing in the village moves: compute every world matrix once and freeze it. Materials are frozen later
  // (`freezeMaterials`), after the lighting.
  for (const node of nodes) node.freezeWorldMatrix();

  // North is glTF -Z by the scene conventions; the loader's root node turns glTF into the game's world.
  const north = root
    ? Vector3.TransformNormal(new Vector3(0, 0, -1), root.getWorldMatrix()).normalize()
    : new Vector3(0, 0, -1);

  const min = new Vector3(Infinity, Infinity, Infinity);
  const max = new Vector3(-Infinity, -Infinity, -Infinity);
  for (const { node } of markers.nav) {
    if (!(node instanceof AbstractMesh)) continue;
    const box = node.getBoundingInfo().boundingBox;
    min.minimizeInPlace(box.minimumWorld);
    max.maximizeInPlace(box.maximumWorld);
  }

  return {
    markers,
    scenery,
    casters: scenery,
    north,
    bounds: { min, max },
    problems,
    freezeMaterials() {
      for (const material of container.materials) material.freeze();
    },
    remove() {
      container.removeAllFromScene();
    },
  };
}
