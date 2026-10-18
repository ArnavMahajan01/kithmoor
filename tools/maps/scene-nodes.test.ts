import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkScene, readGlbJson, sceneNodes, type SceneNode } from "./scene-nodes";
import { villageContent } from "./village-content";

/** A small scene that follows the conventions for a two-location world (one outdoor, one indoor). */
function tinyScene(): SceneNode[] {
  const point = (
    name: string,
    x: number,
    y: number,
    extras: Record<string, unknown> = {},
  ): SceneNode => {
    const [head = "", ...parts] = name.split(":");
    return { name, kind: head as SceneNode["kind"], parts, at: { x, y }, area: null, extras };
  };
  const mesh = (name: string, x0: number, y0: number, x1: number, y1: number): SceneNode => ({
    ...point(name, 0, 0),
    area: { x0, y0, x1, y1 },
  });
  return [
    mesh("nav:ground", -50, -50, 50, 50),
    mesh("zone:square", -10, -10, 10, 10),
    mesh("zone:tavern", 12, -5, 22, 5),
    mesh("block:tavern", 15, -5, 22, 5),
    point("spawn:player-start", 0, -6),
    ...[-4, -2, 2, 4].map((x, i) => point(`anchor:square:${i + 1}`, x, 0)),
    point("anchor:tavern:1", 13, -2, { facing: 270 }),
    point("anchor:tavern:2", 13, 2),
    point("door:tavern", 14, 0, { facing: 270 }),
    point("slot:square:1", -8, -8),
    point("slot:square:2", 8, -8),
    point("slot:tavern:1", 18, 0),
  ];
}

const tinyContent = {
  locations: new Map([
    ["square", { indoors: false }],
    ["tavern", { indoors: true }],
  ]),
  objects: new Set(["mug"]),
  startsAt: new Map([["mug", "tavern"]]),
};

describe("village scene check (specs 217 and 218)", () => {
  it("passes a scene that follows the conventions", () => {
    expect(checkScene(tinyScene(), tinyContent)).toEqual([]);
  });

  it("names what is missing or misplaced", () => {
    const broken = tinyScene()
      .filter(
        (n) =>
          n.name !== "zone:tavern" && n.name !== "anchor:square:4" && n.name !== "slot:tavern:1",
      )
      .map((n) => (n.name === "door:tavern" ? { ...n, at: { x: 18, y: 0 } } : n));
    broken.push({
      ...broken[0]!,
      name: "anchor:moon:1",
      kind: "anchor",
      parts: ["moon", "1"],
      area: null,
    });
    const problems = checkScene(broken, tinyContent);
    expect(problems).toContain("zone:tavern is missing");
    expect(problems).toContain("square: 3 anchors, needs at least 4");
    expect(problems).toContain("tavern: 0 slots, needs at least 1");
    expect(problems).toContain("door:tavern: inside block:tavern, not walkable");
    expect(problems).toContain('anchor:moon:1: no location "loc:moon" in content');
  });

  it("catches overlapping zones, crowded anchors, bad facings and Blender duplicate names", () => {
    const nodes = tinyScene().map((n) => {
      if (n.name === "zone:square") return { ...n, area: { x0: -10, y0: -10, x1: 13, y1: 10 } };
      if (n.name === "anchor:square:2") return { ...n, at: { x: -3.5, y: 0 } };
      if (n.name === "anchor:tavern:1") return { ...n, extras: { facing: "west" } };
      return n;
    });
    nodes.push({ ...nodes[4]!, name: "spawn:player-start.001", parts: ["player-start.001"] });
    const problems = checkScene(nodes, tinyContent);
    expect(problems).toContain("zone:square and zone:tavern overlap");
    expect(problems).toContain("anchor:square:1 and anchor:square:2 are closer than 1.2 m");
    expect(problems).toContain('anchor:tavern:1: facing must be compass degrees 0-359, got "west"');
    expect(problems).toContain(
      'spawn:player-start.001: a Blender duplicate name (".NNN"); rename it',
    );
  });

  it("the built village follows the conventions for all 10 starter locations", () => {
    const nodes = sceneNodes(readGlbJson(readFileSync("assets/maps/village.glb")));
    const content = villageContent();
    expect(content.locations.size).toBe(10);
    expect(checkScene(nodes, content)).toEqual([]);
    // Spot checks on where things ended up (x east, y north, metres).
    const square = nodes.find((n) => n.name === "zone:square");
    expect(square?.area?.x0).toBeCloseTo(-10, 1);
    expect(square?.area?.y1).toBeCloseTo(8, 1);
    const door = nodes.find((n) => n.name === "door:chapel");
    expect(door?.extras["facing"]).toBe(180);
    expect(door?.at.y).toBeLessThan(12);
  });
});
