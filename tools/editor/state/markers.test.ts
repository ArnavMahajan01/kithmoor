import { describe, expect, it } from "vitest";
import { emptyLayout, parseLayout } from "@game/map/layout";
import { makeMarker, markerRequirements, markerSpots } from "./markers";
import { starterLocations } from "@content/locations";

describe("marker tools", () => {
  it("requires outdoor and indoor anchors and spare slots from content", () => {
    const rows = markerRequirements(emptyLayout("test"));
    expect(rows.filter((r) => r.kind === "zone")).toHaveLength(starterLocations.length);
    expect(rows.find((r) => r.location === "well" && r.kind === "anchor")?.need).toBe(4);
    expect(rows.find((r) => r.location === "tavern" && r.kind === "anchor")?.need).toBe(2);
    expect(
      rows.find((r) => r.location === "well" && r.kind === "slot")?.need,
    ).toBeGreaterThanOrEqual(2);
  });
  it("recreates a zone and spaced anchors without duplicate indexes", () => {
    let layout = emptyLayout("test");
    const zone = makeMarker(layout, "zone", "well", [5, 0, 5]);
    layout = { ...layout, markers: [zone] };
    const spots = markerSpots(
      layout,
      "well",
      4,
      () => 0,
      () => true,
    );
    expect(spots).toHaveLength(4);
    for (const p of spots)
      layout = { ...layout, markers: [...layout.markers, makeMarker(layout, "anchor", "well", p)] };
    expect(parseLayout(layout).ok).toBe(true);
    expect(
      markerRequirements(layout).find((r) => r.location === "well" && r.kind === "anchor")?.have,
    ).toBe(4);
    for (let i = 0; i < spots.length; i++)
      for (let j = i + 1; j < spots.length; j++)
        expect(
          Math.hypot(spots[i]![0] - spots[j]![0], spots[i]![2] - spots[j]![2]),
        ).toBeGreaterThanOrEqual(1.2);
    expect(
      markerSpots(
        layout,
        "well",
        2,
        () => 0,
        () => false,
      ),
    ).toEqual([]);
  });
});

it("keeps generated standing spots outside rotated blockers", () => {
  let layout = emptyLayout("test");
  const zone = makeMarker(layout, "zone", "well", [0, 0, 0]);
  const blocker = makeMarker(layout, "block", "well", [0, 0, 0]);
  if (blocker.kind !== "block") throw new Error("fixture");
  layout = { ...layout, markers: [zone, { ...blocker, size: [4, 3, 2], yaw: 45 }] };
  const points = markerSpots(
    layout,
    "well",
    4,
    () => 0,
    () => true,
  );
  expect(points).toHaveLength(4);
  const a = Math.PI / 4;
  for (const [x, , z] of points)
    expect(
      Math.abs(x * Math.cos(a) - z * Math.sin(a)) > 2 ||
        Math.abs(x * Math.sin(a) + z * Math.cos(a)) > 1,
    ).toBe(true);
});
