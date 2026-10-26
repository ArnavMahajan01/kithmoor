import { expect, it } from "vitest";
import { ALL_NPCS } from "@content/npcs";
import { ALL_LOCATIONS, ALL_LOCATION_EDGES, TAVERN, SQUARE } from "@content/locations";
import { ALL_OBJECTS, ALL_PLACEMENTS, INN_BED, HAMMER } from "@content/objects";
import { createWorld } from "../world";
import { tick } from "../scheduler";
import { checkInvariants } from "../invariants";
import { beginPlayerSleep } from "./sleep";
const fresh = () =>
  createWorld({
    seed: 42,
    locations: ALL_LOCATIONS,
    edges: ALL_LOCATION_EDGES,
    npcs: ALL_NPCS,
    objects: ALL_OBJECTS,
    placements: ALL_PLACEMENTS,
  });
const night = () => {
  const world = fresh();
  return {
    ...world,
    time: { day: 1, minute: 22 * 60 },
    player: { ...world.player, location: TAVERN },
  };
};
it("validates a nearby bed at night and records rest with ordinary events, without player stamina", () => {
  const before = night(),
    result = beginPlayerSleep(before, INN_BED);
  if (!result.ok) throw Error(result.error);
  expect(result.value.until).toEqual({ day: 2, minute: 360 });
  expect(result.value.world.events.map((e) => e.type)).toEqual(["used", "waited"]);
  const morning = tick(result.value.world, 8 * 60);
  expect(morning.time).toEqual({ day: 2, minute: 360 });
  expect(morning.player.busyUntil).toBeNull();
  expect(morning.player.activity).toBe("idle");
  expect("energy" in morning.player).toBe(false);
  expect(checkInvariants(morning)).toEqual([]);
  expect(before.events).toEqual([]);
});
it("rejects daytime, distant/non-bed objects and busy players without mutating the world", () => {
  const world = night();
  expect(beginPlayerSleep({ ...world, time: { day: 1, minute: 12 * 60 } }, INN_BED).ok).toBe(false);
  expect(
    beginPlayerSleep({ ...world, player: { ...world.player, location: SQUARE } }, INN_BED).ok,
  ).toBe(false);
  expect(beginPlayerSleep(world, HAMMER).ok).toBe(false);
  expect(
    beginPlayerSleep(
      { ...world, player: { ...world.player, busyUntil: { day: 1, minute: 1400 } } },
      INN_BED,
    ).ok,
  ).toBe(false);
  expect(world.events).toEqual([]);
});
it("uses this morning for the small hours", () => {
  const world = night(),
    result = beginPlayerSleep({ ...world, time: { day: 2, minute: 120 } }, INN_BED);
  expect(result.ok && result.value.until).toEqual({ day: 2, minute: 360 });
});
