import type { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { LocationId } from "@shared/ids";
import type { VillageScene } from "./load-village";
import type { Navmesh } from "./navmesh";

// Where actors stand (spec 224): `spawn:player-start`, and each location's anchors (`anchor:<location>:<n>`), in
// number order, with the way each faces. Every one is put on the navmesh: moved to the closest walkable point, with a
// warning if that moved it more than half a metre (the scene should be fixed). Spec 250 adds the indoor places' doors.

/** A place to stand: where, and which way to face (compass degrees, 0 = north), if the scene says. */
export interface Spot {
  readonly name: string;
  readonly position: Vector3;
  readonly facing: number | null;
}

export interface SpawnPoints {
  readonly playerStart: Spot;
  /** Each location's anchors, in number order (anchor 1 first). */
  readonly anchors: ReadonlyMap<LocationId, readonly Spot[]>;
  /** Each indoor location's `door:` point, where villagers go in and out (spec 250). */
  readonly doors: ReadonlyMap<LocationId, Spot>;
  /** Things that were fixed up on the way (an anchor moved onto walkable ground), one line each. */
  readonly warnings: readonly string[];
}

/** How far a point may be off the navmesh before it is worth a warning, in metres. */
export const SNAP_WARNING = 0.5;
/** How far to look for walkable ground around a point, in metres. */
const SNAP_RANGE = 4;

/** A marker's facing from its custom properties (glTF extras, or the layout's `facing`), or null. */
export function markerFacing(node: TransformNode): number | null {
  const extras = (node.metadata as { gltf?: { extras?: { facing?: unknown } } } | null)?.gltf
    ?.extras;
  const facing = extras?.facing;
  return typeof facing === "number" && Number.isFinite(facing) ? facing : null;
}

/** A marker as a spot, put on the navmesh when there is one. */
export function spotOn(
  name: string,
  node: TransformNode,
  navmesh: Navmesh | null,
  warnings: string[],
): Spot {
  node.computeWorldMatrix(true);
  const at = node.getAbsolutePosition().clone();
  let position = at;
  if (navmesh) {
    const snapped = navmesh.closestPoint(at, SNAP_RANGE);
    if (!snapped) warnings.push(`${name} isn't within ${SNAP_RANGE} m of walkable ground`);
    else {
      const moved = Math.hypot(snapped.x - at.x, snapped.z - at.z);
      if (moved > SNAP_WARNING)
        warnings.push(`${name} was ${moved.toFixed(2)} m off walkable ground; moved onto it`);
      position = snapped;
    }
  }
  return { name, position, facing: markerFacing(node) };
}

export class MissingSpawnError extends Error {
  constructor(problems: readonly string[]) {
    super(`the village's spawn points are incomplete: ${problems.join("; ")}`);
    this.name = "MissingSpawnError";
  }
}

/**
 * The player's start and every location's anchors. Throws `MissingSpawnError` when there is no `spawn:player-start`
 * or a location has no anchor. O(A + D) for A anchors and D doors, plus a navmesh query each.
 */
export function readSpawnPoints(
  village: VillageScene,
  navmesh: Navmesh | null,
  locationIds: readonly LocationId[],
): SpawnPoints {
  const warnings: string[] = [];
  const problems: string[] = [];
  const start = village.markers.spawn.find((m) => m.parts[0] === "player-start");
  if (!start) problems.push("no spawn:player-start");
  const known = new Set<string>(locationIds);
  const anchors = new Map<LocationId, { index: number; spot: Spot }[]>();
  for (const marker of village.markers.anchor) {
    const id = `loc:${marker.parts[0] ?? ""}`;
    if (!known.has(id)) {
      warnings.push(`${marker.name} names no location; left out`);
      continue;
    }
    const list = anchors.get(id as LocationId) ?? [];
    list.push({ index: Number(marker.parts[1]), spot: spotOn(marker.name, marker.node, navmesh, warnings) });
    anchors.set(id as LocationId, list);
  }
  const doors = new Map<LocationId, Spot>();
  for (const marker of village.markers.door) {
    const id = `loc:${marker.parts[0] ?? ""}`;
    if (!known.has(id)) warnings.push(`${marker.name} names no location; left out`);
    else doors.set(id as LocationId, spotOn(marker.name, marker.node, navmesh, warnings));
  }
  for (const id of locationIds)
    if (!anchors.has(id)) problems.push(`no anchor for ${id} (anchor:${id.slice(4)}:1)`);
  if (problems.length > 0 || !start) throw new MissingSpawnError(problems);
  return {
    playerStart: spotOn(start.name, start.node, navmesh, warnings),
    anchors: new Map(
      [...anchors].map(([id, list]) => [id, list.sort((a, b) => a.index - b.index).map((a) => a.spot)]),
    ),
    doors,
    warnings,
  };
}

