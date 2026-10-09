import { afterEach, describe, expect, it, vi } from "vitest";
import { npcId } from "@shared/ids";
import { deepFreeze, snapshotWorld } from "./snapshot";
import { starterWorld } from "./test-world";
import type { WorldState } from "./world";

type DeepMutable<T> = T extends object ? { -readonly [K in keyof T]: DeepMutable<T[K]> } : T;

/** A writable view of a world, so tests can try to change it. */
const writable = (world: WorldState) => world as unknown as DeepMutable<WorldState>;

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("snapshotWorld", () => {
  it("returns a deep clone equal to the world", () => {
    const world = starterWorld();
    const snapshot = snapshotWorld(world);
    expect(snapshot).toEqual(world);
    expect(snapshot).not.toBe(world);
    expect(snapshot.npcs).not.toBe(world.npcs);
    expect(snapshot.graph.locations).not.toBe(world.graph.locations);
    expect(snapshot.rngState).not.toBe(world.rngState);
  });

  it("throws when a snapshot is mutated in dev, at any depth", () => {
    const snapshot = writable(snapshotWorld(starterWorld()));
    expect(() => {
      snapshot.time.day = 99;
    }).toThrow(TypeError);
    expect(() => {
      const mara = snapshot.npcs[npcId("npc:mara")];
      if (mara) mara.energy = 0;
    }).toThrow(TypeError);
    expect(() => {
      snapshot.events.push(undefined as never);
    }).toThrow(TypeError);
    expect(() => {
      snapshot.rngState[0] = 0;
    }).toThrow(TypeError);
  });

  it("is frozen under test, which counts as dev", () => {
    const snapshot = snapshotWorld(starterWorld());
    expect(Object.isFrozen(snapshot)).toBe(true);
    expect(Object.isFrozen(snapshot.graph.neighbors)).toBe(true);
  });

  it("does not freeze or change the live world", () => {
    const world = starterWorld();
    const before = structuredClone(world);
    snapshotWorld(world);
    expect(Object.isFrozen(world)).toBe(false);
    expect(world).toEqual(before);
    writable(world).time.day = 2;
    expect(world.time.day).toBe(2);
  });

  it("gives a plain, mutable clone in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    const snapshot = snapshotWorld(starterWorld());
    expect(Object.isFrozen(snapshot)).toBe(false);
    writable(snapshot).time.day = 5;
    expect(snapshot.time.day).toBe(5);
  });

  it("lets the caller choose to freeze or not", () => {
    expect(Object.isFrozen(snapshotWorld(starterWorld(), { freeze: false }))).toBe(false);
    vi.stubEnv("NODE_ENV", "production");
    expect(Object.isFrozen(snapshotWorld(starterWorld(), { freeze: true }))).toBe(true);
  });

  it("is unaffected by later changes to the live world", () => {
    const world = starterWorld();
    const snapshot = snapshotWorld(world);
    writable(world).time.minute = 700;
    expect(snapshot.time.minute).toBe(360);
  });
});

describe("deepFreeze", () => {
  it("freezes nested objects and arrays and returns the same value", () => {
    const value = { a: { b: [1, { c: 2 }] } };
    expect(deepFreeze(value)).toBe(value);
    expect(Object.isFrozen(value.a.b[1])).toBe(true);
    expect(Object.isFrozen(value.a.b)).toBe(true);
  });

  it("leaves primitives alone", () => {
    expect(deepFreeze(5)).toBe(5);
    expect(deepFreeze(null)).toBeNull();
    expect(deepFreeze("x")).toBe("x");
  });
});
