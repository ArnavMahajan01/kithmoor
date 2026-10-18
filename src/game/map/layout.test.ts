import { describe, expect, it } from "vitest";
import {
  checkLayoutModels,
  emptyLayout,
  layoutModels,
  markerNodeName,
  parseLayout,
  serializeLayout,
  type MapLayout,
  type Migration,
} from "./layout";

/** A small layout in the file's own form, as the editor writes it. */
const SAMPLE = `{
  "version": 1,
  "name": "sample",
  "items": [
    {"id":"cottage-mara-1","model":"cottage-mara","position":[-14,0,21],"yaw":180,"group":"mara-yard"},
    {"id":"tree-oak-1","model":"tree-oak","name":"Big oak","position":[3.25,0,-7.5],"yaw":37.5,"scale":[1.2,1.2,1.2]},
    {"id":"fence-1","model":"fence-wood","position":[1,0,2],"locked":true,"castShadow":false}
  ],
  "groups": [
    {"id":"mara-yard","name":"Mara's yard"}
  ],
  "markers": [
    {"id":"zone-well","kind":"zone","location":"well","position":[-14,0,-12.75],"size":[12,3,8.5]},
    {"id":"spawn","kind":"spawn","name":"player-start","position":[0,0,-6],"facing":0},
    {"id":"anchor-well-1","kind":"anchor","location":"well","index":1,"position":[-16.5,0,-12]},
    {"id":"point-reliquary","kind":"point","object":"reliquary","position":[3.75,0,21]},
    {"id":"slot-well-1","kind":"slot","location":"well","index":1,"position":[-17.5,0,-15.5]},
    {"id":"door-chapel","kind":"door","location":"chapel","position":[1.25,0,10.8],"facing":180},
    {"id":"block-well","kind":"block","name":"well","position":[-14,0,-12],"size":[3.6,3,3.6],"yaw":45}
  ],
  "paths": [
    {"id":"path-square-well","style":"dirt","width":2.2,"from":"square","to":"well","points":[[0,0],[-14,-12]]}
  ],
  "water": [],
  "scatter": [
    {"id":"meadow-flowers","name":"Flowers","models":["flowers-red","flowers-blue"],"instances":[0,1,0,2,90,1,1,3,0,4,0,0.8]}
  ]
}
`;

function parsed(text: string): MapLayout {
  const result = parseLayout(JSON.parse(text));
  if (!result.ok) throw new Error(result.error.join("\n"));
  return result.value;
}

describe("layout file (spec 220b)", () => {
  it("parses a file and writes it back byte for byte", () => {
    const layout = parsed(SAMPLE);
    expect(layout.items[0]).toMatchObject({
      id: "cottage-mara-1",
      yaw: 180,
      scale: [1, 1, 1],
      castShadow: true,
      followGround: true,
    });
    expect(layout.items[2]).toMatchObject({ locked: true, castShadow: false, hidden: false });
    expect(serializeLayout(layout)).toBe(SAMPLE);
  });

  it("rounds to the millimetre and leaves defaults out", () => {
    const layout = emptyLayout("rounding");
    layout.items.push({
      id: "rock-1",
      model: "rock",
      position: [1.23456, -0.0001, 2],
      yaw: 0.00001,
      pitch: 0,
      roll: 0,
      scale: [1.0000001, 1, 1],
      hidden: false,
      locked: false,
      castShadow: true,
      followGround: true,
    });
    const text = serializeLayout(layout);
    expect(text).toContain(`{"id":"rock-1","model":"rock","position":[1.235,0,2]}`);
    expect(serializeLayout(parsed(text))).toBe(text);
  });

  it("names the path of a bad field", () => {
    const broken = JSON.parse(SAMPLE) as {
      items: { position: unknown }[];
      markers: { kind: string }[];
    };
    broken.items[1]!.position = [1, 2];
    broken.markers[0]!.kind = "zoen";
    const result = parseLayout(broken);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.join("\n")).toMatch(/items\.1\.position/);
    expect(result.error.join("\n")).toMatch(/markers\.0\.kind/);
  });

  it("rejects bad ids, duplicate ids and groups that don't exist or contain themselves", () => {
    const layout = JSON.parse(SAMPLE) as MapLayout;
    layout.items[1]!.id = "Tree One";
    expect(parseLayout(layout).ok).toBe(false);

    const dup = JSON.parse(SAMPLE) as MapLayout;
    dup.items[1]!.id = "cottage-mara-1";
    expect(parseLayout(dup)).toMatchObject({
      ok: false,
      error: [`id "cottage-mara-1" is used twice`],
    });

    const lost = JSON.parse(SAMPLE) as MapLayout;
    lost.items[0]!.group = "nowhere";
    expect(parseLayout(lost)).toMatchObject({ ok: false });

    const loop = JSON.parse(SAMPLE) as MapLayout;
    loop.groups.push(
      { id: "a", name: "A", parent: "b", together: false },
      { id: "b", name: "B", parent: "a", together: false },
    );
    const result = parseLayout(loop);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.some((e) => e.includes("inside itself"))).toBe(true);
  });

  it("upgrades older versions one step at a time, and refuses versions it can't upgrade", () => {
    const old = JSON.parse(SAMPLE) as Record<string, unknown>;
    old["version"] = 0;
    old["title"] = old["name"];
    delete old["name"];
    const renameTitle: Migration = ({ title, ...rest }) => ({ ...rest, name: title });
    const upgraded = parseLayout(old, { 0: renameTitle });
    expect(upgraded.ok && upgraded.value.name).toBe("sample");
    expect(parseLayout(old)).toMatchObject({
      ok: false,
      error: [expect.stringContaining("version 0")],
    });
  });

  it("names markers by the scene conventions", () => {
    const names = parsed(SAMPLE).markers.map(markerNodeName);
    expect(names).toEqual([
      "zone:well",
      "spawn:player-start",
      "anchor:well:1",
      "point:reliquary",
      "slot:well:1",
      "door:chapel",
      "block:well",
    ]);
  });

  it("lists the models it uses and the ones the catalog lacks", () => {
    const layout = parsed(SAMPLE);
    expect(layoutModels(layout)).toEqual([
      "cottage-mara",
      "fence-wood",
      "flowers-blue",
      "flowers-red",
      "tree-oak",
    ]);
    expect(checkLayoutModels(layout, new Set(["cottage-mara", "tree-oak", "flowers-red"]))).toEqual(
      ["fence-wood", "flowers-blue"],
    );
  });
});
