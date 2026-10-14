import { describe, expect, it } from "vitest";
import { factId, npcId } from "@shared/ids";
import { checkInvariants } from "../invariants";
import { starterWorld } from "../test-world";
import { addSecret, isSecretFor, secrecyOf } from "./secrets";
import { HAD_RELIC, MARA, TOM, TOM_OWES, withFacts } from "./test-support";

describe("secrets", () => {
  it("start empty", () => {
    expect(starterWorld().secrets).toEqual({});
  });

  it("mark a fact as one villager's secret, with how they guard it", () => {
    let world = withFacts(starterWorld());
    world = addSecret(world, MARA, HAD_RELIC.id, "will_lie");
    world = addSecret(world, TOM, TOM_OWES.id, "shame");
    expect(isSecretFor(world, MARA, HAD_RELIC.id)).toBe(true);
    expect(secrecyOf(world, MARA, HAD_RELIC.id)).toBe("will_lie");
    expect(secrecyOf(world, TOM, TOM_OWES.id)).toBe("shame");
    expect(isSecretFor(world, TOM, HAD_RELIC.id)).toBe(false);
    expect(isSecretFor(world, MARA, TOM_OWES.id)).toBe(false);
    expect(checkInvariants(world)).toEqual([]);
  });

  it("a later level replaces the earlier one", () => {
    let world = addSecret(withFacts(starterWorld()), MARA, HAD_RELIC.id, "guarded");
    world = addSecret(world, MARA, HAD_RELIC.id, "will_lie");
    expect(secrecyOf(world, MARA, HAD_RELIC.id)).toBe("will_lie");
  });

  it("throw for an unknown villager or fact", () => {
    const world = withFacts(starterWorld());
    expect(() => addSecret(world, npcId("npc:nobody"), HAD_RELIC.id, "guarded")).toThrow();
    expect(() => addSecret(world, MARA, factId("fact:nothing"), "guarded")).toThrow();
  });
});
