import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ALL_LOCATIONS, starterLocations } from "@content/locations";
import { parseLayout } from "@game/map/layout";
import { zoneMismatches } from "@game/map/zones";
import { readGlbJson, sceneNodes } from "./scene-nodes";

// Map/sim consistency (spec 223): every sim location has exactly one zone in the village and every zone names a
// location. Read straight from the files in Node (no rendering): the layout the game builds from (220d), and the
// .glb village it falls back to.

const locations = ALL_LOCATIONS.map((l) => l.id);

function layoutZones(): string[] {
  const parsed = parseLayout(JSON.parse(readFileSync("assets/maps/village.layout.json", "utf8")));
  if (!parsed.ok) throw new Error(parsed.error.join("\n"));
  return parsed.value.markers.flatMap((m) => (m.kind === "zone" ? [m.location] : []));
}

function glbZones(): string[] {
  return sceneNodes(readGlbJson(readFileSync("assets/maps/village.glb"))).flatMap((n) =>
    n.kind === "zone" ? [n.parts[0] ?? ""] : [],
  );
}

describe("map/sim consistency (spec 223)", () => {
  it("the layout village has a zone for every location and no other", () => {
    expect(zoneMismatches(layoutZones(), locations)).toEqual([]);
  });

  it("the .glb village has a zone for every location and no other", () => {
    expect(
      zoneMismatches(
        glbZones(),
        starterLocations.map((l) => l.id),
      ),
    ).toEqual([]);
  });

  it("fails when a zone is missing, and when one names no location", () => {
    const zones = layoutZones();
    expect(
      zoneMismatches(
        zones.filter((z) => z !== "well"),
        locations,
      ),
    ).toEqual(["no zone:well for loc:well"]);
    expect(zoneMismatches([...zones, "mill"], locations)).toEqual([
      'zone:mill has no location "loc:mill"',
    ]);
  });
});
