import { describe, expect, it } from "vitest";
import type { CatalogEntry } from "@game/map/catalog";
import { emptyLayout, type LayoutItem, type MapLayout } from "@game/map/layout";
import { itemsInGroups, omit, outlinerRows, shared } from "./selectors";

const item = (id: string, model: string, group?: string): LayoutItem => ({
  id,
  model,
  position: [0, 0, 0],
  yaw: 0,
  pitch: 0,
  roll: 0,
  scale: [1, 1, 1],
  ...(group ? { group } : {}),
  hidden: false,
  locked: false,
  castShadow: true,
  followGround: true,
});

const entry = (key: string, category: CatalogEntry["category"]): CatalogEntry => ({
  key,
  name: key.toUpperCase(),
  file: `${category}/${key}.glb`,
  category,
  tags: [],
  bounds: { min: [0, 0, 0], max: [1, 1, 1] },
  triangles: 1,
  walkable: false,
  source: { kind: "script", script: "x" },
  licence: "own work",
  credit: "Kithmoor art kit",
});

const CATALOG = new Map([
  ["oak", entry("oak", "tree")],
  ["hut", entry("hut", "building")],
  ["rock", entry("rock", "rock")],
]);

function layout(): MapLayout {
  const l = emptyLayout("t");
  l.groups.push(
    { id: "yard", name: "Yard", together: false },
    { id: "shed", name: "Shed", parent: "yard", together: false },
  );
  l.items.push(
    item("hut-1", "hut", "yard"),
    item("oak-1", "oak", "shed"),
    item("oak-2", "oak"),
    item("rock-1", "rock"),
  );
  l.markers.push({
    id: "zone-well",
    kind: "zone",
    location: "well",
    position: [0, 0, 0],
    size: [1, 1, 1],
    yaw: 0,
  });
  return l;
}

describe("outliner and inspector helpers (spec 220f)", () => {
  it("finds the items in a group and the groups inside it", () => {
    expect(itemsInGroups(layout(), ["yard"]).sort()).toEqual(["hut-1", "oak-1"]);
    expect(itemsInGroups(layout(), ["shed"])).toEqual(["oak-1"]);
  });

  it("lists groups, then categories, then markers, opening only open folders", () => {
    const closed = outlinerRows(layout(), CATALOG, {
      open: new Set(),
      hidden: new Set(),
      search: "",
    });
    expect(closed.map((r) => [r.label, r.count])).toEqual([
      ["Yard", 2],
      ["Rocks", 1],
      ["Trees", 1],
      ["Markers: zone", 1],
    ]);
    const open = outlinerRows(layout(), CATALOG, {
      open: new Set(["group:yard", "group:shed", "markers:zone"]),
      hidden: new Set(["oak-1"]),
      search: "",
    });
    expect(open.map((r) => [r.depth, r.label])).toEqual([
      [0, "Yard"],
      [1, "Shed"],
      [2, "OAK"],
      [1, "HUT"],
      [0, "Rocks"],
      [0, "Trees"],
      [0, "Markers: zone"],
      [1, "zone:well"],
    ]);
    expect(open[1]).toMatchObject({ selects: ["oak-1"], hidden: true });
  });

  it("searches names, ids and models into a flat list", () => {
    const rows = outlinerRows(layout(), CATALOG, {
      open: new Set(),
      hidden: new Set(),
      search: "oak",
    });
    expect(rows.map((r) => r.key)).toEqual(["oak-1", "oak-2"]);
    expect(
      outlinerRows(layout(), CATALOG, { open: new Set(), hidden: new Set(), search: "well" }).map(
        (r) => r.key,
      ),
    ).toEqual(["zone-well"]);
  });

  it("finds shared values and drops a key", () => {
    expect(shared([2, 2, 2])).toBe(2);
    expect(shared([2, 3])).toBeUndefined();
    expect(shared([])).toBeUndefined();
    expect(omit(item("a", "oak", "yard"), "group")).not.toHaveProperty("group");
  });
});
