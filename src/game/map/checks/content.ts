import type { WorldObject } from "@sim/objects";
import type { Placements } from "@sim/placement";
import type { Location } from "@sim/locations";
import { starterLocations } from "@content/locations";
import { starterObjects, starterPlacements } from "@content/objects";
import type { ContentFacts } from "./scene-rules";

// What the village scene must match, from the starter content: locations (and which are indoors), objects, and where
// objects start. Ids become their name parts (`loc:well` -> `well`), as scene names use them.

const namePart = (id: string) => id.slice(id.indexOf(":") + 1);

/** Time O(L + O) for L locations and O objects. */
export function villageContent(
  locations: readonly Location[] = starterLocations,
  objects: readonly WorldObject[] = starterObjects,
  placements: Placements = starterPlacements,
): ContentFacts {
  const startsAt = new Map<string, string>();
  for (const [object, placement] of Object.entries(placements))
    if ("at" in placement) startsAt.set(namePart(object), namePart(placement.at));
  return {
    locations: new Map(locations.map((l) => [namePart(l.id), { indoors: l.indoors }])),
    objects: new Set(objects.map((o) => namePart(o.id))),
    startsAt,
  };
}
