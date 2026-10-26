import "@babylonjs/core/Materials/standardMaterial";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Scene } from "@babylonjs/core/scene";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ALL_LOCATIONS } from "@content/locations";
import { RELIQUARY, ANVIL, CART, INN_BED, ALL_OBJECTS } from "@content/objects";
import { locationId } from "@shared/ids";
import type { MapLayout } from "./layout";
import { createLayoutScene, type LayoutScene } from "./layout-scene";
import type { LayoutVillageData } from "./layout-village";
import { createNavmesh, type Navmesh } from "./navmesh";
import { isFixed, readObjectPoints } from "./object-points";
import { MissingSpawnError, readSpawnPoints, SNAP_WARNING } from "./spawn-points";
import { loadLayoutModels, readGroundFiles, readLayoutVillageFiles } from "./test-village";

const ids = ALL_LOCATIONS.map((l) => l.id);
let scene: Scene;
let data: LayoutVillageData;
let models: Awaited<ReturnType<typeof loadLayoutModels>>;
let built: LayoutScene;
let navmesh: Navmesh;

function build(layout: MapLayout): LayoutScene {
  const ground = readGroundFiles(data);
  return createLayoutScene(scene, layout, {
    catalog: data.catalog,
    models: (key) => models.get(key),
    ...(ground ? { ground } : {}),
  });
}

beforeAll(async () => {
  scene = new Scene(new NullEngine());
  data = readLayoutVillageFiles();
  models = await loadLayoutModels(scene, data);
  built = build(data.layout);
  navmesh = await createNavmesh(scene, built.village);
});

afterAll(() => {
  navmesh.dispose();
  built.village.remove();
  scene.dispose();
});

describe("spawn and anchor points (spec 224)", () => {
  it("has the player's start and anchors for every location, all on walkable ground", () => {
    const spawns = readSpawnPoints(built.village, navmesh, ids);
    expect(spawns.warnings).toEqual([]);
    expect(spawns.playerStart.position.z).toBeCloseTo(-6, 0);
    expect(navmesh.isWalkable(spawns.playerStart.position)).toBe(true);
    expect([...spawns.anchors.keys()].sort()).toEqual([...ids].sort());
    for (const [id, anchors] of spawns.anchors) {
      expect(anchors.length, id).toBeGreaterThan(0);
      expect(anchors[0]!.name).toBe(`anchor:${id.slice(4)}:1`);
      for (const a of anchors) {
        expect(navmesh.isWalkable(a.position), a.name).toBe(true);
        expect(
          navmesh.path(spawns.playerStart.position, a.position).length,
          a.name,
        ).toBeGreaterThan(1);
      }
    }
  });

  it("moves an anchor off walkable ground onto it, with a warning", () => {
    const anchor = data.layout.markers.find((m) => m.kind === "anchor")!;
    const moved = build({
      ...data.layout,
      markers: data.layout.markers.map((m) =>
        m === anchor ? { ...m, position: [-14, 0, -12] as [number, number, number] } : m,
      ),
    });
    try {
      const spawns = readSpawnPoints(moved.village, navmesh, ids);
      expect(spawns.warnings).toHaveLength(1);
      expect(spawns.warnings[0]).toMatch(/off walkable ground; moved onto it/);
      const all = [...spawns.anchors.values()].flat();
      const snapped = all.find((a) => spawns.warnings[0]!.startsWith(a.name))!;
      expect(navmesh.isWalkable(snapped.position)).toBe(true);
      expect(Math.hypot(snapped.position.x + 14, snapped.position.z + 12)).toBeGreaterThan(
        SNAP_WARNING,
      );
    } finally {
      moved.village.remove();
    }
  });

  it("refuses a village with no start or a location without anchors", () => {
    expect(() => readSpawnPoints(built.village, navmesh, [...ids, locationId("loc:mill")])).toThrow(
      MissingSpawnError,
    );
    const noStart = build({
      ...data.layout,
      markers: data.layout.markers.filter((m) => m.kind !== "spawn"),
    });
    try {
      expect(() => readSpawnPoints(noStart.village, null, ids)).toThrow(/no spawn:player-start/);
    } finally {
      noStart.village.remove();
    }
  });
});

describe("object points (spec 225)", () => {
  it("has a point for every fixed object and slots per location", () => {
    const fixed = ALL_OBJECTS.filter(isFixed);
    expect(fixed.map((o) => o.id)).toEqual([RELIQUARY, ANVIL, CART, INN_BED]);
    const points = readObjectPoints(built.village, ALL_OBJECTS, ids);
    expect(points.problems).toEqual([]);
    for (const object of fixed) expect(points.points.has(object.id), object.id).toBe(true);
    const reliquary = points.points.get(RELIQUARY)!;
    expect(reliquary.position.z).toBeGreaterThan(16);
    expect(points.slots.size).toBeGreaterThan(0);
    for (const [id, slots] of points.slots) {
      expect(ids).toContain(id);
      expect(slots[0]!.name).toBe(`slot:${id.slice(4)}:1`);
    }
  });

  it("names a fixed object without a point", () => {
    const without = build({
      ...data.layout,
      markers: data.layout.markers.filter((m) => m.kind !== "point"),
    });
    try {
      expect(readObjectPoints(without.village, ALL_OBJECTS, ids).problems).toEqual([
        "obj:reliquary is fixed in place but has no point:reliquary",
        "obj:anvil is fixed in place but has no point:anvil",
        "obj:cart is fixed in place but has no point:cart",
        "obj:inn-bed is fixed in place but has no point:inn-bed",
      ]);
    } finally {
      without.village.remove();
    }
  });
});
