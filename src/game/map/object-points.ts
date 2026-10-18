import type { LocationId, ObjectId } from "@shared/ids";
import type { VillageScene } from "./load-village";
import { markerFacing, type Spot } from "./spawn-points";

// Where objects appear (spec 225). A fixed object (one too big to carry, like the reliquary: content tags it
// `furniture`) has its own `point:<object>`; anything else put down at a location takes one of that location's
// generic `slot:<location>:<n>` spots, in number order. Points stay where the scene puts them (a reliquary sits on
// an altar, off the navmesh).

export interface ObjectPoints {
  /** Fixed objects' own points. */
  readonly points: ReadonlyMap<ObjectId, Spot>;
  /** Each location's free spots for things put down there, in number order. */
  readonly slots: ReadonlyMap<LocationId, readonly Spot[]>;
  /** Fixed objects with no point, and markers naming nothing, one line each. */
  readonly problems: readonly string[];
}

/** What the content says about objects: their ids, and which are fixed in place. */
export interface ObjectFacts {
  readonly id: ObjectId;
  readonly tags: readonly string[];
}

/** Whether an object stays where it is (it is furniture): it needs its own point. */
export const isFixed = (object: ObjectFacts) => object.tags.includes("furniture");

const spot = (name: string, node: VillageScene["markers"]["point"][number]["node"]): Spot => {
  node.computeWorldMatrix(true);
  return { name, position: node.getAbsolutePosition().clone(), facing: markerFacing(node) };
};

/** O(P + S + O) for P points, S slots and O objects. */
export function readObjectPoints(
  village: VillageScene,
  objects: readonly ObjectFacts[],
  locationIds: readonly LocationId[],
): ObjectPoints {
  const problems: string[] = [];
  const objectIds = new Set<string>(objects.map((o) => o.id));
  const locations = new Set<string>(locationIds);
  const points = new Map<ObjectId, Spot>();
  for (const marker of village.markers.point) {
    const id = `obj:${marker.parts[0] ?? ""}`;
    if (!objectIds.has(id)) problems.push(`${marker.name} names no object "${id}"`);
    else points.set(id as ObjectId, spot(marker.name, marker.node));
  }
  for (const object of objects)
    if (isFixed(object) && !points.has(object.id))
      problems.push(`${object.id} is fixed in place but has no point:${object.id.slice(4)}`);

  const slots = new Map<LocationId, { index: number; spot: Spot }[]>();
  for (const marker of village.markers.slot) {
    const id = `loc:${marker.parts[0] ?? ""}`;
    if (!locations.has(id)) {
      problems.push(`${marker.name} names no location "${id}"`);
      continue;
    }
    const list = slots.get(id as LocationId) ?? [];
    list.push({ index: Number(marker.parts[1]), spot: spot(marker.name, marker.node) });
    slots.set(id as LocationId, list);
  }
  return {
    points,
    slots: new Map(
      [...slots].map(([id, list]) => [id, list.sort((a, b) => a.index - b.index).map((s) => s.spot)]),
    ),
    problems,
  };
}
