import { expect, it } from "vitest";
import { ALL_NPCS, LUNE } from "@content/npcs";
import { ALL_LOCATIONS, ALL_LOCATION_EDGES } from "@content/locations";
import { ALL_OBJECTS, ALL_PLACEMENTS } from "@content/objects";
import { STOLEN_RELIC_FULL } from "@content/mysteries/stolen-relic";
import { createWorld } from "@sim/world";
import { applyMysterySeed } from "@sim/mystery/apply";
import { tick } from "@sim/scheduler";
import { hashWorld } from "@sim/hash";
import { WorldSchema } from "@persistence/world-schema";
import { buildRenderSnapshot } from "./render-snapshot";
it("omits the staged actor from rendering, restores the arrival through save validation and preserves old absent fields", () => {
  const base = createWorld({
    seed: 42,
    locations: ALL_LOCATIONS,
    edges: ALL_LOCATION_EDGES,
    npcs: ALL_NPCS,
    objects: ALL_OBJECTS,
    placements: ALL_PLACEMENTS,
  });
  const world = applyMysterySeed(base, STOLEN_RELIC_FULL),
    loop = { speed: 1, paused: false };
  expect(buildRenderSnapshot(world, loop).actors).toHaveLength(9);
  const saved = WorldSchema.parse(JSON.parse(JSON.stringify(world)));
  expect(hashWorld(saved)).toBe(hashWorld(world));
  const arrived = tick(saved, 26 * 60);
  expect(buildRenderSnapshot(arrived, loop).actors.map((a) => a.id)).toContain(LUNE);
  expect(buildRenderSnapshot(arrived, loop).actors).toHaveLength(10);
  expect(hashWorld(WorldSchema.parse(JSON.parse(JSON.stringify(base))))).toBe(hashWorld(base));
  expect(Object.hasOwn(WorldSchema.parse(base).npcs[LUNE]!, "offMap")).toBe(false);
});
