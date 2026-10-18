import { describe, expect, it } from "vitest";
import {
  flatGround,
  GROUND_LAYERS,
  groundHeightAt,
  pointCount,
  type GroundRegion,
} from "@game/map/ground";
import { emptyLayout, type LayoutGround } from "@game/map/layout";
import { copyRegion, dab, falloff, paintPoint, unionRegion, type BrushSettings } from "./brush";
import { changeCommand } from "./commands";
import { EditorStore } from "./store";

const G: LayoutGround = {
  origin: [-10, -10],
  cells: [40, 40],
  cell: 0.5,
  heights: "t.ground/heights.f32",
  paint: "t.ground/paint.u8",
  layers: [...GROUND_LAYERS],
};
const RAISE: BrushSettings = { tool: "raise", size: 3, strength: 1, layer: 4, target: 0 };

describe("ground brushes (spec 220k)", () => {
  it("eases from full in the middle to nothing at the edge", () => {
    expect(falloff(0, 3)).toBe(1);
    expect(falloff(3, 3)).toBe(0);
    expect(falloff(1.5, 3)).toBeCloseTo(0.5);
  });

  it("raises a soft hill and reports the rectangle it changed", () => {
    const data = flatGround(G);
    const region = dab(G, data, 0, 0, RAISE)!;
    expect(groundHeightAt(G, data, 0, 0)).toBeCloseTo(0.25);
    expect(groundHeightAt(G, data, 2, 0)).toBeGreaterThan(0);
    expect(groundHeightAt(G, data, 2, 0)).toBeLessThan(0.25);
    expect(groundHeightAt(G, data, 5, 0)).toBe(0);
    expect(region).toEqual({ i0: 14, j0: 14, i1: 26, j1: 26 });
    expect(dab(G, data, 100, 100, RAISE)).toBeNull();
  });

  it("flattens to a height and smooths a spike", () => {
    const data = flatGround(G);
    for (let n = 0; n < 4; n += 1) dab(G, data, 0, 0, RAISE);
    dab(G, data, 0, 0, { ...RAISE, tool: "flatten", target: 0.2, size: 1 });
    expect(groundHeightAt(G, data, 0, 0)).toBeCloseTo(0.2);
    const spike = flatGround(G);
    spike.heights[20 * 41 + 20] = 2;
    dab(G, spike, 0, 0, { ...RAISE, tool: "smooth", size: 1 });
    expect(spike.heights[20 * 41 + 20]).toBeLessThan(1);
  });

  it("paints a layer so every point's weights still add up to 255", () => {
    const layers = G.layers.length;
    const data = flatGround(G);
    dab(G, data, 0, 0, { ...RAISE, tool: "paint", layer: 4, strength: 0.6 });
    for (let p = 0; p < pointCount(G); p += 1) {
      let sum = 0;
      for (let l = 0; l < layers; l += 1) sum += data.paint[p * layers + l]!;
      expect(sum).toBe(255);
    }
    const middle = (20 * 41 + 20) * layers;
    expect(data.paint[middle + 4]).toBeGreaterThan(100);
    const point = new Uint8Array([200, 55, 0]);
    paintPoint(point, 0, 3, 2, 1);
    expect([...point]).toEqual([0, 0, 255]);
  });

  it("makes one stroke one undoable command, items following the ground", () => {
    const layout = { ...emptyLayout("t"), ground: G };
    layout.items.push({
      id: "rock-1",
      model: "rock",
      position: [0, 0.1, 0],
      yaw: 0,
      pitch: 0,
      roll: 0,
      scale: [1, 1, 1],
      hidden: false,
      locked: false,
      castShadow: true,
      followGround: true,
    });
    const store = new EditorStore(layout);
    store.load(layout, { ground: flatGround(G) });
    const data = store.ground!;
    const start = { heights: data.heights.slice(), paint: data.paint.slice() };
    let region: GroundRegion | null = null;
    for (let n = 0; n < 3; n += 1) region = unionRegion(region, dab(G, data, 0, 0, RAISE));
    if (!region) throw new Error("the strokes changed nothing");
    const changed: GroundRegion = region;
    const height = groundHeightAt(G, data, 0, 0);
    const rock = {
      ...layout.items[0]!,
      position: [0, Math.round((height + 0.1) * 1000) / 1000, 0] as [number, number, number],
    };
    store.run({
      ...changeCommand(store.layout, "Raise ground", { items: [rock] }),
      ground: {
        kind: "region",
        region: changed,
        before: copyRegion(G, start, changed),
        after: copyRegion(G, data, changed),
      },
    });
    expect(store.layout.items[0]!.position[1]).toBeCloseTo(0.85);
    store.undo();
    expect(groundHeightAt(G, store.ground!, 0, 0)).toBe(0);
    expect(store.layout.items[0]!.position[1]).toBe(0.1);
    store.redo();
    expect(groundHeightAt(G, store.ground!, 0, 0)).toBeCloseTo(height);
  });
});
