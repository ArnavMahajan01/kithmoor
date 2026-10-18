import { CreateNavigationPluginAsync } from "@babylonjs/addons/navigation";
import type { RecastNavigationJSPluginV2 } from "@babylonjs/addons/navigation";
import { Matrix, Vector3 } from "@babylonjs/core/Maths/math.vector";
import { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import type { Scene } from "@babylonjs/core/scene";
import * as recastCore from "@recast-navigation/core";
import * as recastGenerators from "@recast-navigation/generators";
import type { VillageScene } from "./load-village";

// Where people can walk (spec 221). The village's `nav:` meshes (the ground, and the decks of walkable models such as
// bridges) are merged into one triangle soup; ground triangles whose middle lies inside a `block:` box (a building,
// the well, the river) are dropped; and Recast (recast-navigation-js through Babylon's navigation plugin V2, bundled,
// not fetched from a CDN) builds a navigation mesh from what is left, sized for a villager. A walkable model is never
// cut by a block: a bridge is what lets feet across the river's block.

/** A villager, in metres: how wide, how tall, and the highest step it takes. */
export const VILLAGER = { radius: 0.35, height: 1.7, climb: 0.3, maxSlope: 35 } as const;

/** Recast's voxel sizes: 0.2 m across, 0.1 m up. */
const CELL = { size: 0.2, height: 0.1 } as const;

/** How far `isWalkable` looks for the navmesh around a point: across and up/down. */
const NEAR = { across: 0.25, up: 0.6 } as const;

export interface Navmesh {
  /** The closest walkable point to `p` (searching `range` metres around it), or null if none is that close. */
  closestPoint(p: Vector3, range?: number): Vector3 | null;
  /** Moves locally across connected polygons, sliding at boundaries without snapping across a wall. */
  moveAlong(from: Vector3, wanted: Vector3): Vector3;
  /** A walking path from `a` to `b` as corner points (both ends included), or [] if there is none. */
  path(a: Vector3, b: Vector3): Vector3[];
  /** Whether `p` stands on walkable ground (within 0.25 m across and 0.6 m up or down). */
  isWalkable(p: Vector3): boolean;
  /** A see-through mesh of the navmesh, for a debug view (`?navmesh` in dev). */
  debugMesh(scene: Scene): Mesh;
  dispose(): void;
}

let recastReady: Promise<void> | null = null;

/** Starts Recast once (its WebAssembly is bundled with the game). */
function initRecast(): Promise<void> {
  recastReady ??= recastCore.init();
  return recastReady;
}

/**
 * A block box as a test on the ground plan: the point in the box's own frame, inside its local bounds across and
 * along. Height is ignored: a block keeps feet out of everything under its footprint (the ground beneath a building may
 * sit a little below the box, pressed in by a path).
 */
function boxTest(mesh: AbstractMesh): (p: Vector3) => boolean {
  mesh.computeWorldMatrix(true);
  const inverse = Matrix.Invert(mesh.getWorldMatrix());
  const { minimum, maximum } = mesh.getBoundingInfo().boundingBox;
  const local = new Vector3();
  const flat = new Vector3();
  return (p) => {
    // Measured at the box's own height, so a turned box (yaw only) is tested on the plan.
    flat.set(p.x, mesh.getAbsolutePosition().y, p.z);
    Vector3.TransformCoordinatesToRef(flat, inverse, local);
    return (
      local.x >= minimum.x && local.x <= maximum.x && local.z >= minimum.z && local.z <= maximum.z
    );
  };
}

/** One mesh's triangles in world space, once per thin instance if it has any. */
function worldTriangles(
  mesh: Mesh,
  out: { positions: number[]; indices: number[] },
  keep: (centre: Vector3) => boolean,
): void {
  const positions = mesh.getVerticesData("position");
  const indices = mesh.getIndices();
  if (!positions || !indices) return;
  mesh.computeWorldMatrix(true);
  const world = mesh.getWorldMatrix();
  const matrices = mesh.hasThinInstances
    ? mesh.thinInstanceGetWorldMatrices().map((m) => m.multiply(world))
    : [world];
  const a = new Vector3();
  const b = new Vector3();
  const c = new Vector3();
  const centre = new Vector3();
  for (const matrix of matrices) {
    for (let t = 0; t + 2 < indices.length; t += 3) {
      const corners = [a, b, c];
      for (let k = 0; k < 3; k += 1) {
        const i = indices[t + k]! * 3;
        Vector3.TransformCoordinatesFromFloatsToRef(
          positions[i]!,
          positions[i + 1]!,
          positions[i + 2]!,
          matrix,
          corners[k]!,
        );
      }
      centre
        .copyFrom(a)
        .addInPlace(b)
        .addInPlace(c)
        .scaleInPlace(1 / 3);
      if (!keep(centre)) continue;
      const base = out.positions.length / 3;
      out.positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      out.indices.push(base, base + 1, base + 2);
    }
  }
}

/**
 * The walkable triangles of a village: every `nav:` mesh, without the ground inside `block:` boxes (walkable models
 * keep all of theirs). Time O(T · B) for T triangles and B blocks.
 */
export function navGeometry(village: VillageScene): { positions: number[]; indices: number[] } {
  const blocks = village.markers.block.flatMap(({ node }) =>
    node instanceof AbstractMesh ? [boxTest(node)] : [],
  );
  const out = { positions: [] as number[], indices: [] as number[] };
  for (const { node, name } of village.markers.nav) {
    if (!(node instanceof Mesh)) continue;
    const walkable = name.startsWith("nav:walkable-");
    worldTriangles(node, out, (centre) => walkable || !blocks.some((inside) => inside(centre)));
  }
  return out;
}

/**
 * Builds the navmesh for a village. Resolves once Recast has started and the mesh is built (a few tens of milliseconds
 * for the first village). Throws if the village has nothing walkable.
 */
export async function createNavmesh(scene: Scene, village: VillageScene): Promise<Navmesh> {
  await initRecast();
  const plugin: RecastNavigationJSPluginV2 = await CreateNavigationPluginAsync({
    instance: { ...recastCore, ...recastGenerators } as never,
  });
  const geometry = navGeometry(village);
  if (geometry.indices.length === 0)
    throw new Error("the village has no walkable ground (no nav: meshes)");
  const soup = new Mesh("navmesh-source", scene);
  const data = new VertexData();
  data.positions = geometry.positions;
  data.indices = geometry.indices;
  data.applyToMesh(soup);
  soup.setEnabled(false);
  try {
    // Recast reads most of these in voxels (cells `CELL.size` across and `CELL.height` up), not metres: the plugin
    // passes them through unchanged.
    plugin.createNavMesh([soup], {
      cs: CELL.size,
      ch: CELL.height,
      walkableSlopeAngle: VILLAGER.maxSlope,
      walkableHeight: Math.ceil(VILLAGER.height / CELL.height),
      walkableClimb: Math.floor(VILLAGER.climb / CELL.height),
      walkableRadius: Math.ceil(VILLAGER.radius / CELL.size),
      maxEdgeLen: Math.round(12 / CELL.size),
      maxSimplificationError: 1.3,
      minRegionArea: 8,
      mergeRegionArea: 20,
      maxVertsPerPoly: 6,
      detailSampleDist: CELL.size * 6,
      detailSampleMaxError: CELL.height,
      maxObstacles: 0,
    });
  } finally {
    soup.dispose();
  }
  const query = plugin.navMeshQuery;
  const toVector = (p: { x: number; y: number; z: number }) => new Vector3(p.x, p.y, p.z);
  let debug: Mesh | null = null;

  return {
    closestPoint(p, range = 2) {
      const found = query.findClosestPoint(p, { halfExtents: { x: range, y: range, z: range } });
      return found.success && found.polyRef !== 0 ? toVector(found.point) : null;
    },
    moveAlong(from, wanted) {
      const start = query.findNearestPoly(from, { halfExtents: { x: 0.5, y: 0.6, z: 0.5 } });
      if (!start.success || !start.nearestRef) return from.clone();
      const moved = query.moveAlongSurface(start.nearestRef, start.nearestPoint, wanted);
      if (!moved.success) return from.clone();
      const point = toVector(moved.resultPosition);
      const last = moved.visited.at(-1) ?? start.nearestRef;
      const height = query.getPolyHeight(last, point);
      if (!height.success) return from.clone();
      point.y = height.height;
      return point;
    },
    path(a, b) {
      return plugin.computePath(a, b, { halfExtents: { x: 2, y: 2, z: 2 } }).map((p) => p.clone());
    },
    isWalkable(p) {
      const found = query.findClosestPoint(p, {
        halfExtents: { x: NEAR.across, y: NEAR.up, z: NEAR.across },
      });
      if (!found.success || found.polyRef === 0) return false;
      return Math.hypot(found.point.x - p.x, found.point.z - p.z) <= NEAR.across;
    },
    debugMesh(target) {
      debug ??= plugin.createDebugNavMesh(target);
      return debug;
    },
    dispose() {
      debug?.dispose();
      debug = null;
      plugin.dispose();
    },
  };
}
