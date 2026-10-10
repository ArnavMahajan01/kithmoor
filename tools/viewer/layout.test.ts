import { describe, expect, it } from "vitest";
import { locationId } from "@shared/ids";
import { starterLocations } from "@content/locations";
import { layoutLocations, MAP_SIZE } from "./layout";

const starterIds = starterLocations.map((location) => location.id);

describe("layoutLocations", () => {
  it("gives every starter location a spot inside the map", () => {
    const layout = layoutLocations(starterIds);
    expect(layout.size).toBe(10);
    for (const [id, point] of layout) {
      expect(point.x, id).toBeGreaterThan(60);
      expect(point.x, id).toBeLessThan(MAP_SIZE.width - 60);
      expect(point.y, id).toBeGreaterThan(20);
      expect(point.y, id).toBeLessThan(MAP_SIZE.height - 20);
    }
  });

  it("keeps places from overlapping (labels are 120 wide, 40 tall)", () => {
    const points = [...layoutLocations(starterIds).values()];
    for (const [i, a] of points.entries()) {
      for (const b of points.slice(i + 1)) {
        const overlaps = Math.abs(a.x - b.x) < 130 && Math.abs(a.y - b.y) < 70;
        expect(overlaps, `${JSON.stringify(a)} vs ${JSON.stringify(b)}`).toBe(false);
      }
    }
  });

  it("puts places without a fixed spot on a circle, in id order, so new content still shows", () => {
    const extra = [locationId("loc:bridge"), locationId("loc:mill"), locationId("loc:barn")];
    const layout = layoutLocations([...starterIds, ...extra]);
    expect(layout.size).toBe(13);
    const spots = extra.map((id) => layout.get(id));
    expect(new Set(spots.map((p) => JSON.stringify(p))).size).toBe(3);
    for (const spot of spots) {
      expect(spot?.x).toBeGreaterThanOrEqual(0);
      expect(spot?.x).toBeLessThanOrEqual(MAP_SIZE.width);
      expect(spot?.y).toBeGreaterThanOrEqual(0);
      expect(spot?.y).toBeLessThanOrEqual(MAP_SIZE.height);
    }
    // loc:barn sorts first, so it takes the top of the circle.
    expect(layout.get(locationId("loc:barn"))?.x).toBe(MAP_SIZE.width / 2);
  });

  it("is deterministic and does not depend on the order ids are given", () => {
    const extra = [locationId("loc:mill"), locationId("loc:barn")];
    expect(layoutLocations([...extra, ...starterIds])).toEqual(
      layoutLocations([...starterIds, ...[...extra].reverse()]),
    );
  });
});
