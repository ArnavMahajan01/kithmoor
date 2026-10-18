// Marker requirements and placement helpers (220n). Plain layout data; no renderer or content mutations.
import { starterLocations } from "@content/locations";
import { starterObjects, starterPlacements } from "@content/objects";
import type { CatalogEntry } from "@game/map/catalog";
import type { LayoutItem, LayoutMarker, LayoutMarkerKind, MapLayout, Vec3 } from "@game/map/layout";
import { freshId, takenIds } from "./clipboard";

export const namePart = (id: string) => id.slice(id.indexOf(":") + 1);
export interface MarkerRequirement {
  readonly location: string;
  readonly name: string;
  readonly kind: "zone" | "anchor" | "slot" | "door";
  readonly need: number;
  readonly have: number;
}

/** Content counts including fixed object points and outdoor spare slots. Time/space O(L + M + O). */
export function markerRequirements(layout: MapLayout): MarkerRequirement[] {
  const counts = new Map<string, number>();
  const fixed = new Set(layout.markers.flatMap((m) => (m.kind === "point" ? [m.object] : [])));
  const movable = new Map<string, number>();
  for (const [id, at] of Object.entries(starterPlacements)) {
    if ("at" in at && !fixed.has(namePart(id))) {
      const loc = namePart(at.at);
      movable.set(loc, (movable.get(loc) ?? 0) + 1);
    }
  }
  for (const m of layout.markers)
    if ("location" in m) {
      const key = `${m.kind}:${m.location}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  return starterLocations.flatMap((loc) => {
    const location = namePart(loc.id);
    return (
      [
        ["zone", 1],
        ["anchor", loc.indoors ? 2 : 4],
        ["slot", (movable.get(location) ?? 0) + (loc.indoors ? 0 : 2)],
        ["door", loc.indoors ? 1 : 0],
      ] as const
    ).map(([kind, need]) => ({
      location,
      name: loc.name,
      kind,
      need,
      have: counts.get(`${kind}:${location}`) ?? 0,
    }));
  });
}

/** Creates a uniquely named marker; numbered kinds use the first free positive index. Time/space O(N). */
export function makeMarker(
  layout: MapLayout,
  kind: LayoutMarkerKind,
  target: string,
  position: Vec3,
): LayoutMarker {
  const used = new Set(
    layout.markers.flatMap((m) =>
      (m.kind === "anchor" || m.kind === "slot") && m.kind === kind && m.location === target
        ? [m.index]
        : [],
    ),
  );
  let index = 1;
  while (used.has(index)) index++;
  const id = freshId(`${kind}-${target}`, takenIds(layout));
  switch (kind) {
    case "zone":
      return { id, kind, location: target, position, size: [8, 3, 8], yaw: 0 };
    case "block":
      return { id, kind, name: target, position, size: [2, 3, 2], yaw: 0 };
    case "anchor":
      return { id, kind, location: target, position, index };
    case "slot":
      return { id, kind, location: target, position, index };
    case "door":
      return { id, kind, location: target, position, facing: 180 };
    case "spawn":
      return { id, kind, name: "player-start", position, facing: 0 };
    case "point":
      return { id, kind, object: target, position };
  }
}

/** Model-local coordinates into layout axes. */
export function modelPoint(item: LayoutItem, point: readonly number[]): Vec3 {
  const a = (item.yaw * Math.PI) / 180;
  const x = point[0]! * item.scale[0],
    z = point[2]! * item.scale[2];
  return [
    item.position[0] + x * Math.cos(a) + z * Math.sin(a),
    item.position[1] + point[1]! * item.scale[1],
    item.position[2] - x * Math.sin(a) + z * Math.cos(a),
  ];
}

/** A rotated building footprint, optionally expanded towards its door by the 2.8 m doorstep strip. */
export function buildingBox(
  layout: MapLayout,
  item: LayoutItem,
  entry: CatalogEntry,
  location?: string,
): LayoutMarker {
  const min = [...entry.bounds.min],
    max = [...entry.bounds.max];
  if (location) {
    const door = entry.door ?? [0, 0, min[2]!];
    const axis = Math.abs(door[0]) > Math.abs(door[2]) ? 0 : 2;
    if (door[axis] < 0)
      min[axis] = Math.min(min[axis]!, door[axis] - 2.8 / Math.abs(item.scale[axis] || 1));
    else max[axis] = Math.max(max[axis]!, door[axis] + 2.8 / Math.abs(item.scale[axis] || 1));
  }
  const marker = makeMarker(
    layout,
    location ? "zone" : "block",
    location ?? item.id,
    modelPoint(item, [(min[0]! + max[0]!) / 2, 0, (min[2]! + max[2]!) / 2]),
  );
  if (marker.kind !== "zone" && marker.kind !== "block") throw new Error("box marker expected");
  return {
    ...marker,
    yaw: item.yaw,
    size: [
      Math.max(0.1, (max[0]! - min[0]!) * Math.abs(item.scale[0])),
      Math.max(3, (max[1]! - min[1]!) * Math.abs(item.scale[1])),
      Math.max(0.1, (max[2]! - min[2]!) * Math.abs(item.scale[2])),
    ],
  };
}

/** Finds spaced walkable spots inside a rotated zone, near its centre. Time O(C log C + C·M), space O(C). */
export function markerSpots(
  layout: MapLayout,
  location: string,
  count: number,
  heightAt: (x: number, z: number) => number,
  walkable: (x: number, z: number) => boolean,
): Vec3[] {
  const zone = layout.markers.find((m) => m.kind === "zone" && m.location === location);
  if (!zone || zone.kind !== "zone") return [];
  const blocks = layout.markers.flatMap((m) => {
    if (m.kind !== "block") return [];
    const a = (m.yaw * Math.PI) / 180;
    return [
      {
        x: m.position[0],
        z: m.position[2],
        hw: m.size[0] / 2,
        hd: m.size[2] / 2,
        cos: Math.cos(a),
        sin: Math.sin(a),
      },
    ];
  });
  const candidates: Vec3[] = [];
  const a = (zone.yaw * Math.PI) / 180;
  for (let z = -zone.size[2] / 2 + 0.6; z < zone.size[2] / 2; z += 1.21)
    for (let x = -zone.size[0] / 2 + 0.6; x < zone.size[0] / 2; x += 1.21) {
      const wx = zone.position[0] + x * Math.cos(a) + z * Math.sin(a);
      const wz = zone.position[2] - x * Math.sin(a) + z * Math.cos(a);
      if (
        walkable(wx, wz) &&
        !blocks.some((b) => {
          const dx = wx - b.x,
            dz = wz - b.z;
          return (
            Math.abs(dx * b.cos - dz * b.sin) <= b.hw && Math.abs(dx * b.sin + dz * b.cos) <= b.hd
          );
        })
      )
        candidates.push([wx, heightAt(wx, wz), wz]);
    }
  const distance = (p: Vec3) => (p[0] - zone.position[0]) ** 2 + (p[2] - zone.position[2]) ** 2;
  candidates.sort((a, b) => distance(a) - distance(b));
  const occupied = layout.markers
    .filter((m) => (m.kind === "anchor" || m.kind === "slot") && m.location === location)
    .map((m) => m.position);
  const found: Vec3[] = [];
  for (const p of candidates) {
    if (occupied.some((q) => Math.hypot(p[0] - q[0], p[2] - q[2]) < 1.2)) continue;
    found.push(p);
    occupied.push(p);
    if (found.length === count) break;
  }
  return found;
}

export const markerObjects = starterObjects.map((o) => ({ value: namePart(o.id), label: o.name }));
