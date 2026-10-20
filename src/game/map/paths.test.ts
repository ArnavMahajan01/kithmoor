import { afterEach, describe, expect, it } from "vitest";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { LocationId } from "@shared/ids";
import { testGame, type TestGame } from "../test-context";
import { createWorldState } from "../states/world-state";
import { storeLayoutVillage } from "./test-village";
import { findPath, pointAlong, simplifyCorners, walkPath } from "./paths";

const v = (x: number, z: number, y = 0) => new Vector3(x, y, z);

let game: TestGame | undefined;
afterEach(() => {
  game?.dispose();
  game = undefined;
});

describe("paths on the navmesh (239)", () => {
  it("drops doubled and nearly straight corners, keeping both ends", () => {
    const corners = simplifyCorners([
      v(0, 0),
      v(0.05, 0),
      v(5, 0),
      v(10, 0.1),
      v(10, 10),
      v(10, 10.05),
    ]);
    expect(corners.map((p) => [p.x, p.z])).toEqual([
      [0, 0],
      [10, 0.1],
      [10, 10.05],
    ]);
    expect(simplifyCorners([v(1, 1)])).toHaveLength(1);
  });

  it("finds the point at a distance along the path, between corners, clamped to the ends", () => {
    const path = walkPath([v(0, 0), v(10, 0), v(10, 10)]);
    expect(path.length).toBe(20);
    const out = new Vector3();
    expect(pointAlong(path, 15, out)).toBe(1);
    expect(out.asArray()).toEqual([10, 0, 5]);
    pointAlong(path, -3, out);
    expect(out.asArray()).toEqual([0, 0, 0]);
    pointAlong(path, 99, out);
    expect(out.asArray()).toEqual([10, 0, 10]);
  });

  it("walks a straight line when the navmesh has no path, so the model still follows the sim", () => {
    const path = findPath({ path: () => [] }, v(0, 0), v(3, 4));
    expect(path.length).toBe(5);
  });

  it("keeps to walkable ground from the river to the chapel, and goes round the well and buildings", async () => {
    game = testGame();
    await storeLayoutVillage(game.context.assets, game.context.scene);
    const world = createWorldState(game.context);
    await world.enter();
    const places = world.services!.places!;
    const navmesh = places.navmesh!;
    const anchors = (name: string) => places.spawns.anchors.get(`loc:${name}` as LocationId)!;
    const out = new Vector3();
    const walkable = (path: ReturnType<typeof findPath>) => {
      for (let d = 0; d <= path.length; d += 0.5) {
        pointAlong(path, d, out);
        if (!navmesh.isWalkable(out)) return false;
      }
      return true;
    };
    // Every river anchor to every chapel anchor: every half metre is on ground the navmesh kept (it cut buildings,
    // stalls and the well out). In this layout nothing stands between them, so these paths are nearly straight.
    for (const river of anchors("river"))
      for (const chapel of [
        ...anchors("chapel"),
        places.spawns.doors.get("loc:chapel" as LocationId)!,
      ])
        expect(
          walkable(findPath(navmesh, river.position, chapel.position)),
          `${river.name} > ${chapel.name}`,
        ).toBe(true);
    // Across the well: round it, not through it.
    const [well1, well2] = anchors("well");
    const round = findPath(navmesh, well1!.position, well2!.position);
    expect(round.corners.length).toBeGreaterThan(2);
    expect(round.length).toBeGreaterThan(Vector3.Distance(well1!.position, well2!.position) + 2);
    expect(walkable(round)).toBe(true);
    // From Elda's door to the tavern's: round the buildings between them.
    const doors = places.spawns.doors;
    const elda = doors.get("loc:cottage-elda" as LocationId)!;
    const tavern = doors.get("loc:tavern" as LocationId)!;
    const street = findPath(navmesh, elda.position, tavern.position);
    expect(street.corners.length).toBeGreaterThan(2);
    expect(street.length).toBeGreaterThan(Vector3.Distance(elda.position, tavern.position) + 2);
    expect(walkable(street)).toBe(true);
    world.exit();
  }, 60_000);
});
