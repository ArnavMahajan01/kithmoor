import "@babylonjs/core/Materials/standardMaterial";
import type { AssetContainer } from "@babylonjs/core/assetContainer";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Scene } from "@babylonjs/core/scene";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { MapLayout } from "./layout";
import { createLayoutScene, type LayoutScene } from "./layout-scene";
import type { LayoutVillageData } from "./layout-village";
import { createNavmesh, navGeometry, type Navmesh } from "./navmesh";
import {
  loadGlbFile,
  loadLayoutModels,
  readGroundFiles,
  readLayoutVillageFiles,
} from "./test-village";

let engine: NullEngine;
let scene: Scene;
let data: LayoutVillageData;
let models: Map<string, AssetContainer>;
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
  engine = new NullEngine();
  scene = new Scene(engine);
  data = readLayoutVillageFiles();
  models = await loadLayoutModels(scene, data);
  // The bridge isn't in the village yet; the last test places one.
  models.set(
    "kenney-bridge-wood",
    await loadGlbFile(scene, "assets/models/kenney/kenney-bridge-wood.glb"),
  );
  built = build(data.layout);
  navmesh = await createNavmesh(scene, built.village);
});

afterAll(() => {
  navmesh.dispose();
  built.village.remove();
  scene.dispose();
  engine.dispose();
});

/** A marker's place on the ground (y 0: block boxes stand up from it, their middle is higher). */
const marker = (kind: "block" | "door" | "spawn" | "anchor", name: string) => {
  const p = built.village.markers[kind]
    .find((m) => m.name === `${kind}:${name}`)!
    .node.getAbsolutePosition();
  return new Vector3(p.x, 0, p.z);
};
const at = (x: number, z: number) => new Vector3(x, 0, z);

describe("navmesh (spec 221)", () => {
  it("covers the square, the paths and open ground", () => {
    expect(navmesh.isWalkable(at(0, 0))).toBe(true);
    expect(navmesh.isWalkable(marker("spawn", "player-start"))).toBe(true);
    expect(navmesh.isWalkable(at(-34, 5))).toBe(true);
    expect(navmesh.isWalkable(at(-28, 3.5))).toBe(false); // new smithy body
    expect(navmesh.isWalkable(at(10, -8))).toBe(true);
  });

  it("leaves out the buildings, the well and the river", () => {
    for (const name of [
      "chapel",
      "tavern",
      "cottage-mara",
      "cottage-tom",
      "cottage-elda",
      "well",
      "windmill",
    ])
      expect(navmesh.isWalkable(marker("block", name)), name).toBe(false);
    expect(navmesh.isWalkable(at(0, -29))).toBe(false);
    // A point inside the chapel snaps to walkable ground outside it.
    const outside = navmesh.closestPoint(marker("block", "chapel"), 8)!;
    expect(outside).not.toBeNull();
    expect(navmesh.isWalkable(outside)).toBe(true);
  });

  it("slides locally along blockers without crossing buildings, the well or the river (232)", () => {
    for (const name of ["chapel", "tavern", "well", "cottage-mara"]) {
      const centre = marker("block", name);
      let p = navmesh.closestPoint(centre, 15)!;
      expect(p, name).not.toBeNull();
      for (let step = 0; step < 80; step++) {
        const toward = centre.subtract(p);
        toward.y = 0;
        toward.normalize().scaleInPlace(0.15);
        p = navmesh.moveAlong(p, p.add(toward));
        expect(navmesh.isWalkable(p), name).toBe(true);
      }
      expect(Math.hypot(p.x - centre.x, p.z - centre.z), name).toBeGreaterThan(0.5);
    }
    let river = navmesh.closestPoint(at(0, -24))!;
    for (let step = 0; step < 120; step++)
      river = navmesh.moveAlong(river, river.add(new Vector3(0, 0, -0.2)));
    expect(river.z).toBeGreaterThan(-28);
    expect(navmesh.isWalkable(river)).toBe(true);
    const before = river.clone();
    river = navmesh.moveAlong(river, river.add(new Vector3(0.15, 0, -0.15)));
    expect(river.x).toBeGreaterThan(before.x + 0.05);
    expect(Math.abs(river.z - before.z)).toBeLessThan(0.05);
  });

  it("finds a walk from the start to every door, round the buildings", () => {
    const start = marker("spawn", "player-start");
    for (const door of built.village.markers.door) {
      const p = door.node.getAbsolutePosition();
      const path = navmesh.path(start, p);
      expect(path.length, door.name).toBeGreaterThan(1);
      expect(Vector3.Distance(path.at(-1)!, p), door.name).toBeLessThan(1.5);
    }
    // Nothing reaches the far bank: the river is in the way.
    const far = navmesh.path(start, at(0, -40));
    expect(far.length === 0 || Vector3.Distance(far.at(-1)!, at(0, -40)) > 3).toBe(true);
  });

  it("lets a walkable bridge carry feet over the river", async () => {
    const bridged = build({
      ...data.layout,
      items: [
        ...data.layout.items,
        {
          id: "test-bridge",
          model: "kenney-bridge-wood",
          // Kenney's bridge is crossed along its own x (its walls are its north and south sides): turned to cross
          // the river, stretched to span it, and lowered so its deck meets the banks within a villager's step.
          position: [0, -0.3, -29],
          yaw: 90,
          pitch: 0,
          roll: 0,
          scale: [4, 1, 1.4],
          hidden: false,
          locked: false,
          castShadow: true,
          followGround: false,
        },
      ],
    });
    const withBridge = await createNavmesh(scene, bridged.village);
    try {
      expect(navGeometry(bridged.village).indices.length).toBeGreaterThan(
        navGeometry(built.village).indices.length,
      );
      const path = withBridge.path(at(0, -20), at(0, -40));
      expect(path.length).toBeGreaterThan(1);
      expect(Vector3.Distance(path.at(-1)!, at(0, -40))).toBeLessThan(1);
    } finally {
      withBridge.dispose();
      bridged.village.remove();
    }
  });
});
