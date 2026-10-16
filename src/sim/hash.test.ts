import { describe, expect, it } from "vitest";
import { hashWorld, stableJson } from "./hash";
import { relicWorld } from "./mystery/test-support";
import { tick } from "./scheduler";

describe("stableJson", () => {
  it("writes keys in sorted order at every depth", () => {
    expect(stableJson({ b: 1, a: { d: [3, { z: 1, y: 2 }], c: null } })).toBe(
      '{"a":{"c":null,"d":[3,{"y":2,"z":1}]},"b":1}',
    );
  });

  it("gives the same text whatever order the keys were added in", () => {
    expect(stableJson({ x: 1, y: 2 })).toBe(stableJson({ y: 2, x: 1 }));
  });

  it("leaves out undefined fields", () => {
    expect(stableJson({ a: undefined, b: 1 })).toBe('{"b":1}');
  });
});

describe("hashWorld", () => {
  const world = () => relicWorld(42);

  it("hashes identical worlds the same", () => {
    expect(hashWorld(world())).toBe(hashWorld(world()));
    expect(hashWorld(tick(world(), 90))).toBe(hashWorld(tick(world(), 90)));
  });

  it("hashes different worlds differently", () => {
    expect(hashWorld(world())).not.toBe(hashWorld(tick(world(), 10)));
    expect(hashWorld(world())).not.toBe(hashWorld(relicWorld(7)));
  });

  it("is 14 hex characters", () => {
    expect(hashWorld(world())).toMatch(/^[0-9a-f]{14}$/);
  });
});
