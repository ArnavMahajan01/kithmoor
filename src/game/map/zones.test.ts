import "@babylonjs/core/Materials/standardMaterial";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Scene } from "@babylonjs/core/scene";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ALL_LOCATIONS, starterLocations } from "@content/locations";
import { locationId } from "@shared/ids";
import { createLayoutScene, type LayoutScene } from "./layout-scene";
import { addVillage } from "./load-village";
import {
  loadLayoutModels,
  loadVillageContainer,
  readGroundFiles,
  readLayoutVillageFiles,
} from "./test-village";
import { readZones, UnknownZoneError, zoneAt, zoneMismatches, type Zone } from "./zones";

const ids = ALL_LOCATIONS.map((l) => l.id);
let scene: Scene;
let built: LayoutScene;
let zones: Zone[];

beforeAll(async () => {
  scene = new Scene(new NullEngine());
  const data = readLayoutVillageFiles();
  const models = await loadLayoutModels(scene, data);
  const ground = readGroundFiles(data);
  built = createLayoutScene(scene, data.layout, {
    catalog: data.catalog,
    models: (key) => models.get(key),
    ...(ground ? { ground } : {}),
  });
  zones = readZones(built.village, ids);
});

afterAll(() => {
  built.village.remove();
  scene.dispose();
});

describe("location zones (spec 222)", () => {
  it("reads one zone per location, with its footprint", () => {
    expect(zones.map((z) => z.locationId).sort()).toEqual([...ids].sort());
    const square = zones.find((z) => z.locationId === locationId("loc:square"))!;
    expect(square.half.x).toBeCloseTo(10);
    expect(square.half.z).toBeCloseTo(8);
    expect(square.centre.x).toBeCloseTo(0);
  });

  it("tells which location a point is in", () => {
    expect(zoneAt(zones, new Vector3(0, 0, 0))).toBe("loc:square");
    expect(zoneAt(zones, new Vector3(-14, 0, -12))).toBe("loc:well");
    expect(zoneAt(zones, new Vector3(22, 0, -12))).toBe("loc:farm");
    expect(zoneAt(zones, new Vector3(-45, 0, 30))).toBeNull();
    // Every door stands in its own location's zone or just outside it.
    for (const door of built.village.markers.door) {
      const p = door.node.getAbsolutePosition();
      const zone = zones.find((z) => z.locationId === `loc:${door.parts[0]}`)!;
      expect(Math.abs(p.x - zone.centre.x), door.name).toBeLessThan(zone.half.x + 1);
    }
  });

  it("reads the .glb village's zones the same way (its root mirrors the axes)", async () => {
    const glbScene = new Scene(scene.getEngine());
    const glb = addVillage(await loadVillageContainer(glbScene));
    const glbZones = readZones(
      glb,
      starterLocations.map((l) => l.id),
    );
    for (const z of zones.filter((z) => starterLocations.some((l) => l.id === z.locationId))) {
      const other = glbZones.find((g) => g.locationId === z.locationId)!;
      expect(other.half.x * other.half.z, z.locationId).toBeCloseTo(z.half.x * z.half.z, 0);
    }
    glb.remove();
    glbScene.dispose();
  });

  it("fails loudly on an unknown or missing location", () => {
    expect(
      zoneMismatches(["well", "moon"], [locationId("loc:well"), locationId("loc:river")]),
    ).toEqual(['zone:moon has no location "loc:moon"', "no zone:river for loc:river"]);
    expect(() => readZones(built.village, [...ids, locationId("loc:mill")])).toThrow(
      UnknownZoneError,
    );
    expect(() => readZones(built.village, ids.slice(1))).toThrow(/has no location/);
  });
});
