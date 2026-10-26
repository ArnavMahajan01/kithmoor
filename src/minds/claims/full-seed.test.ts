import { expect, it } from "vitest";
import { ALL_NPCS, MARA, TOM } from "@content/npcs";
import { ALL_LOCATIONS, ALL_LOCATION_EDGES } from "@content/locations";
import { ALL_OBJECTS, ALL_PLACEMENTS } from "@content/objects";
import { STOLEN_RELIC_FULL } from "@content/mysteries/stolen-relic";
import { createWorld } from "@sim/world";
import { applyMysterySeed } from "@sim/mystery/apply";
import { buildNames } from "@sim/perception-text";
import { lineSupportsFact, nameWords } from "./support";
it("recognizes every expanded fact's own statement under the actual full-cast name book", () => {
  const world = applyMysterySeed(
    createWorld({
      seed: 42,
      locations: ALL_LOCATIONS,
      edges: ALL_LOCATION_EDGES,
      npcs: ALL_NPCS,
      objects: ALL_OBJECTS,
      placements: ALL_PLACEMENTS,
    }),
    STOLEN_RELIC_FULL,
  );
  const names = buildNames(world, ALL_NPCS),
    nameWordSet = nameWords(world, names);
  for (const fact of STOLEN_RELIC_FULL.facts)
    expect(
      lineSupportsFact(world, fact.statement, fact, {
        names,
        nameWordSet,
        speech: { speaker: MARA, addressee: TOM },
      }),
      fact.id,
    ).toBe(true);
});
