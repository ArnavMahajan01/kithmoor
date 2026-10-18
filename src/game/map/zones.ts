import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import { z } from "zod";
import type { LocationId } from "@shared/ids";
import type { VillageScene } from "./load-village";

// Which sim location a point is in (spec 222). Each `zone:<name>` box in the village becomes a zone for the location
// `loc:<name>`; a name with no such location fails loudly at load. A zone is a box on the ground, possibly turned, so
// a point is in it when it is inside the box's footprint (height doesn't matter).

export interface Zone {
  readonly locationId: LocationId;
  /** The footprint's middle on the ground. */
  readonly centre: Vector3;
  /** Half the footprint's size along the zone's own east (x) and north (z), in metres. */
  readonly half: { readonly x: number; readonly z: number };
  /** The zone's turn, clockwise from north, in degrees. */
  readonly yaw: number;
}

export class UnknownZoneError extends Error {
  constructor(problems: readonly string[]) {
    super(`the village's zones don't match the content: ${problems.join("; ")}`);
    this.name = "UnknownZoneError";
  }
}

/** A zone name (`well`) as its location id, checked against the content's ids. */
function zoneNameSchema(locationIds: readonly LocationId[]) {
  const ids = new Set<string>(locationIds);
  return z
    .string()
    .transform((name) => `loc:${name}`)
    .refine((id) => ids.has(id), { message: "no such location" })
    .transform((id) => id as LocationId);
}

/**
 * Why a village's zones and the content's locations don't match: zones for locations that don't exist, and locations
 * with no zone. Empty when every location has exactly one zone. O(Z + L).
 */
export function zoneMismatches(
  zoneNames: readonly string[],
  locationIds: readonly LocationId[],
): string[] {
  const problems: string[] = [];
  const schema = zoneNameSchema(locationIds);
  const seen = new Set<string>();
  for (const name of zoneNames) {
    if (!schema.safeParse(name).success)
      problems.push(`zone:${name} has no location "loc:${name}"`);
    else if (seen.has(name)) problems.push(`zone:${name} appears twice`);
    seen.add(name);
  }
  for (const id of locationIds) {
    const name = id.slice("loc:".length);
    if (!seen.has(name)) problems.push(`no zone:${name} for ${id}`);
  }
  return problems;
}

/**
 * The village's zones, one per location. Throws `UnknownZoneError` if a zone names a location that doesn't exist or a
 * location has no zone. O(Z + L).
 */
export function readZones(village: VillageScene, locationIds: readonly LocationId[]): Zone[] {
  const zones = village.markers.zone;
  const problems = zoneMismatches(
    zones.map((m) => m.parts[0] ?? ""),
    locationIds,
  );
  if (problems.length > 0) throw new UnknownZoneError(problems);
  const schema = zoneNameSchema(locationIds);
  return zones.map(({ node, parts }) => {
    if (!(node instanceof AbstractMesh)) throw new UnknownZoneError([`zone:${parts[0]} is not a box`]);
    node.computeWorldMatrix(true);
    const box = node.getBoundingInfo().boundingBox;
    // The box's own axes in the world: its scale and turn, from its world matrix.
    const world = node.getWorldMatrix();
    const east = Vector3.TransformNormal(new Vector3(box.extendSize.x, 0, 0), world);
    const north = Vector3.TransformNormal(new Vector3(0, 0, box.extendSize.z), world);
    const centre = box.centerWorld.clone();
    centre.y = 0;
    return {
      locationId: schema.parse(parts[0]),
      centre,
      half: { x: Math.hypot(east.x, east.z), z: Math.hypot(north.x, north.z) },
      yaw: ((Math.atan2(east.x, east.z) * 180) / Math.PI - 90 + 360) % 360,
    };
  });
}

/** Whether a point on the ground is inside a zone's footprint. O(1). */
export function inZone(zone: Zone, p: Vector3): boolean {
  const a = (zone.yaw * Math.PI) / 180;
  const dx = p.x - zone.centre.x;
  const dz = p.z - zone.centre.z;
  // Into the zone's own frame (yaw turns clockwise seen from above, as Babylon's rotation about +Y does).
  const lx = dx * Math.cos(a) - dz * Math.sin(a);
  const lz = dx * Math.sin(a) + dz * Math.cos(a);
  return Math.abs(lx) <= zone.half.x && Math.abs(lz) <= zone.half.z;
}

/**
 * The location a point on the ground is in, or null if none. Zones aren't meant to overlap; if two do, the smaller
 * wins. O(Z).
 */
export function zoneAt(zones: readonly Zone[], p: Vector3): LocationId | null {
  let best: Zone | null = null;
  for (const zone of zones)
    if (inZone(zone, p) && (!best || zone.half.x * zone.half.z < best.half.x * best.half.z))
      best = zone;
  return best?.locationId ?? null;
}

