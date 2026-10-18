import { describe, expect, it } from "vitest";
import { createRng } from "@shared/rng";
import type { LayoutItem, LayoutMarker } from "@game/map/layout";
import {
  align,
  distribute,
  faceTowards,
  jitter,
  minutesPerMetre,
  snap,
  wrapDegrees,
  yawTowards,
} from "./arrange";

const item = (id: string, x: number, z: number): LayoutItem => ({
  id,
  model: "fence",
  position: [x, 0, z],
  yaw: 0,
  pitch: 0,
  roll: 0,
  scale: [1, 1, 1],
  hidden: false,
  locked: false,
  castShadow: true,
  followGround: true,
});

describe("snapping and arranging (spec 220g)", () => {
  it("snaps to the grid and wraps angles", () => {
    expect(snap(1.26, 0.25)).toBe(1.25);
    expect(snap(-0.12, 0.25)).toBe(0);
    expect(snap(3.333, 0)).toBe(3.333);
    expect(snap(7.4, 2)).toBe(8);
    expect(wrapDegrees(-90)).toBe(270);
    expect(wrapDegrees(720)).toBe(0);
    expect(wrapDegrees(365)).toBe(5);
  });

  it("lines a row up on one axis, at the middle", () => {
    const row = align([item("a", 0, 1), item("b", 5, 4), item("c", 9, 2)], "z");
    expect(row.map((i) => i.position)).toEqual([
      [0, 0, 2.5],
      [5, 0, 2.5],
      [9, 0, 2.5],
    ]);
  });

  it("spaces five fences evenly between the first and the last", () => {
    const fences = [
      item("a", 0, 0),
      item("b", 1, 0),
      item("c", 7, 0),
      item("d", 3.5, 0),
      item("e", 12, 0),
    ];
    const spaced = distribute(fences, "x");
    expect(spaced.map((i) => [i.id, i.position[0]])).toEqual([
      ["a", 0],
      ["b", 3],
      ["d", 6],
      ["c", 9],
      ["e", 12],
    ]);
    expect(distribute(fences.slice(0, 2), "x")).toEqual(fences.slice(0, 2));
  });

  it("turns a model's front to face a point", () => {
    // The front faces south at yaw 0: to face a point to the south, no turn; north, half a turn.
    expect(yawTowards([0, 0], [0, -5])).toBe(0);
    expect(yawTowards([0, 0], [0, 5])).toBe(180);
    expect(yawTowards([0, 0], [-5, 0])).toBe(90);
    expect(yawTowards([0, 0], [5, 0])).toBe(270);
    expect(faceTowards([item("house", 10, 0)], [0, 0])[0]!.yaw).toBe(90);
  });

  it("jitters the same way for the same seed", () => {
    const trees = [item("a", 0, 0), item("b", 1, 1)];
    const one = jitter(trees, createRng(4));
    expect(jitter(trees, createRng(4))).toEqual(one);
    for (const t of one) {
      expect(t.yaw).toBeGreaterThanOrEqual(0);
      expect(t.yaw).toBeLessThan(360);
      expect(t.scale[0]).toBeGreaterThanOrEqual(0.85);
      expect(t.scale[0]).toBeLessThanOrEqual(1.15);
      expect(t.scale[0]).toBe(t.scale[2]);
    }
  });

  it("works out game minutes per metre from the sim's edges and the zones", () => {
    const zone = (location: string, x: number, z: number): LayoutMarker => ({
      id: `zone-${location}`,
      kind: "zone",
      location,
      position: [x, 0, z],
      size: [4, 3, 4],
      yaw: 0,
    });
    const markers = [zone("square", 0, 0), zone("well", 10, 0), zone("tavern", 0, 20)];
    const rate = minutesPerMetre(markers, [
      { from: "square", to: "well", minutes: 5 },
      { from: "square", to: "tavern", minutes: 5 },
      { from: "square", to: "nowhere", minutes: 9 },
    ]);
    expect(rate).toBeCloseTo((0.5 + 0.25) / 2);
    expect(minutesPerMetre([], [])).toBeNull();
  });
});
