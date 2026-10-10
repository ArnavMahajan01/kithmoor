import { describe, expect, it } from "vitest";
import { locationId, npcId } from "@shared/ids";
import { STARTER_NPCS } from "@content/npcs";
import { buildNames } from "@sim/perception-text";
import { checkInvariants } from "@sim/invariants";
import { createStarterWorld } from "../shared/starter-world";
import { execSay } from "@sim/actions/say";
import { look, moveVillager } from "./dev-actions";

const mara = npcId("npc:mara");
const tom = npcId("npc:tom");
const chapel = locationId("loc:chapel");

const good = <T extends { world: unknown }>(
  result: { ok: true; value: T } | { ok: false; error: { message: string } },
): T => {
  if (!result.ok) throw new Error(result.error.message);
  return result.value;
};

const ok = <T>(result: { ok: true; value: T } | { ok: false; error: string }): T => {
  if (!result.ok) throw new Error(result.error);
  return result.value;
};

const world = createStarterWorld(42);
const names = buildNames(world, STARTER_NPCS);

describe("moveVillager", () => {
  it("puts the villager at the location and leaves everyone else alone", () => {
    const moved = ok(moveVillager(world, mara, chapel));
    expect(moved.npcs[mara]?.location).toBe(chapel);
    expect(moved.npcs[tom]).toBe(world.npcs[tom]);
    expect(checkInvariants(moved)).toEqual([]);
  });

  it("refuses unknown villagers and locations, so it can't break the world", () => {
    expect(moveVillager(world, npcId("npc:nobody"), chapel)).toEqual({
      ok: false,
      error: "unknown villager npc:nobody",
    });
    expect(moveVillager(world, mara, locationId("loc:atlantis"))).toEqual({
      ok: false,
      error: "unknown location loc:atlantis",
    });
  });
});

describe("look", () => {
  it("returns what the villager saw and heard, then stops repeating it", () => {
    let w = ok(moveVillager(ok(moveVillager(world, mara, chapel)), tom, chapel));
    w = good(execSay(w, tom, "Morning, Mara.")).world;
    const first = ok(look(w, mara, names));
    expect(first.text).toContain('Tom said "Morning, Mara."');
    const second = ok(look(first.world, mara, names));
    expect(second.text).toContain("You heard: nothing");
  });

  it("refuses an unknown villager and does not change the world it was given", () => {
    expect(look(world, npcId("npc:nobody"), names).ok).toBe(false);
    const before = structuredClone(world);
    look(world, mara, names);
    expect(world).toEqual(before);
  });
});
