import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import { Scene } from "@babylonjs/core/scene";
import { describe, expect, it } from "vitest";
import { addVillage } from "./load-village";
import { overviewPlacement } from "./overview-camera";
import { loadVillageContainer } from "./test-village";

describe("loading the village scene (spec 219)", () => {
  it("adds the real village, hides zones and blockers, and hands on every marker", async () => {
    const scene = new Scene(new NullEngine());
    const container = await loadVillageContainer(scene);
    expect(scene.meshes).toHaveLength(0);
    const village = addVillage(container);

    const count = (kind: keyof typeof village.markers) => village.markers[kind].length;
    expect(village.problems).toEqual([]);
    expect([
      count("zone"),
      count("anchor"),
      count("door"),
      count("slot"),
      count("point"),
      count("spawn"),
    ]).toEqual([10, 32, 5, 21, 1, 1]);
    expect([count("nav"), count("block")]).toEqual([13, 11]);
    for (const { node } of [...village.markers.zone, ...village.markers.block])
      expect((node as AbstractMesh).isVisible, node.name).toBe(false);
    for (const { node } of village.markers.nav)
      expect((node as AbstractMesh).isVisible, node.name).toBe(true);
    const scenery = scene.meshes.filter((m) => m.name.startsWith("scenery-"));
    expect(scenery.length).toBeGreaterThan(5);
    expect(scenery.every((m) => m.isVisible && m.isWorldMatrixFrozen)).toBe(true);
    expect(container.materials.some((m) => m.isFrozen)).toBe(false);
    village.freezeMaterials();
    expect(container.materials.every((m) => m.isFrozen)).toBe(true);
    expect(
      village.scenery.every((m) => m.name.startsWith("scenery-") || m.name.startsWith("river-")),
    ).toBe(true);
    expect(village.markers.door.find((d) => d.name === "door:chapel")?.node.metadata).toMatchObject(
      {
        gltf: { extras: { facing: 180 } },
      },
    );

    village.remove();
    expect(scene.meshes).toHaveLength(0);
    expect(scene.transformNodes).toHaveLength(0);
    scene.dispose();
  });

  it("knows where north is: the chapel is north of the square, the river south", async () => {
    const scene = new Scene(new NullEngine());
    const village = addVillage(await loadVillageContainer(scene));
    const at = (name: string) =>
      [...village.markers.zone, ...village.markers.door, ...village.markers.spawn]
        .find((m) => m.name === name)
        ?.node.getAbsolutePosition() ?? Vector3.Zero();
    const centre = (name: string) =>
      (village.markers.zone.find((m) => m.name === name)?.node as AbstractMesh).getBoundingInfo()
        .boundingBox.centerWorld;
    const square = centre("zone:square");
    expect(Vector3.Dot(centre("zone:chapel").subtract(square), village.north)).toBeGreaterThan(10);
    expect(Vector3.Dot(centre("zone:river").subtract(square), village.north)).toBeLessThan(-15);
    expect(
      Vector3.Dot(at("door:chapel").subtract(at("spawn:player-start")), village.north),
    ).toBeGreaterThan(10);
    // The walkable ground is about 96 x 61 m.
    const size = village.bounds.max.subtract(village.bounds.min);
    expect(Math.round(Math.max(size.x, size.z))).toBe(96);
    expect(Math.round(Math.min(size.x, size.z))).toBe(61);
    scene.dispose();
  });
});

describe("the overview camera (spec 219)", () => {
  const ground = {
    min: new Vector3(-48, 0, -36),
    max: new Vector3(48, 0, 25),
    north: new Vector3(0, 0, -1),
  };

  it("looks north at the middle of the ground from the south, about 50° down", () => {
    const { position, target } = overviewPlacement(ground, 16 / 9);
    expect(target.x).toBeCloseTo(0);
    // The middle (z -5.5), moved 8% of the 61 m depth south (+z, as north is -z).
    expect(target.z).toBeCloseTo(-5.5 + 61 * 0.08);
    const view = target.subtract(position).normalize();
    expect(Vector3.Dot(view, ground.north)).toBeGreaterThan(0);
    const down = (Math.asin(-view.y) * 180) / Math.PI;
    expect(down).toBeCloseTo(50, 5);
  });

  it("stands further back for a narrower window", () => {
    const wide = overviewPlacement(ground, 16 / 9);
    const narrow = overviewPlacement(ground, 3 / 4);
    expect(Vector3.Distance(narrow.position, narrow.target)).toBeGreaterThan(
      Vector3.Distance(wide.position, wide.target),
    );
  });
});
