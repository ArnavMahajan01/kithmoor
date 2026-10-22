import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { RenderObject } from "@bridge/render-snapshot";
import type { ObjectId, LocationId } from "@shared/ids";
import type { ObjectPoints } from "../map/object-points";
import type { Spot } from "../map/spawn-points";

/** Assign points and stable sorted slots; resolve visible open-container children. O(N log N + D), O(N) space.
 * D is the total container-chain depth. Missing slots and cyclic/unavailable parents are omitted, never stacked at origin.
 */
export function objectPlacements(
  objects: readonly RenderObject[],
  points: ObjectPoints,
): Map<ObjectId, Spot> {
  const result = new Map<ObjectId, Spot>();
  const byId = new Map(objects.map((object) => [object.id, object]));
  const slots = new Map<LocationId, number>();
  const children = new Map<ObjectId, number>();
  const sorted = [...objects].sort((a, b) => a.id.localeCompare(b.id));
  for (const object of sorted) {
    if (!("at" in object.placement)) continue;
    const fixed = points.points.get(object.id);
    if (fixed) {
      result.set(object.id, fixed);
      continue;
    }
    const location = object.placement.at;
    const index = slots.get(location) ?? 0;
    slots.set(location, index + 1);
    const spot = points.slots.get(location)?.[index];
    if (spot) result.set(object.id, spot);
  }
  const visiting = new Set<ObjectId>();
  function resolve(id: ObjectId): Spot | undefined {
    if (result.has(id)) return result.get(id);
    if (visiting.has(id)) return;
    const object = byId.get(id);
    if (!object || !("inside" in object.placement)) return;
    visiting.add(id);
    const parentId = object.placement.inside;
    const parent = resolve(parentId);
    visiting.delete(id);
    if (!parent) return;
    const index = children.get(parentId) ?? 0;
    children.set(parentId, index + 1);
    const spot = {
      ...parent,
      name: `${parent.name}/${id}`,
      position: parent.position.add(
        new Vector3(((index % 3) - 1) * 0.12, 0.18 + Math.floor(index / 3) * 0.1, 0),
      ),
    };
    result.set(id, spot);
    return spot;
  }
  for (const object of sorted) resolve(object.id);
  return result;
}
