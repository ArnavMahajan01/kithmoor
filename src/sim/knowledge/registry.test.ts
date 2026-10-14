import { describe, expect, it } from "vitest";
import { snapshotWorld } from "../snapshot";
import { starterWorld } from "../test-world";
import { addFact, allFacts, factOf } from "./registry";
import { HAD_RELIC, LANTERN_AT_WELL, SAMPLE_FACTS, TOM_OWES, withFacts } from "./test-support";

describe("the fact registry", () => {
  it("starts empty", () => {
    expect(starterWorld().facts).toEqual({});
  });

  it("adds facts by id without changing the world it was given", () => {
    const before = starterWorld();
    const after = addFact(before, HAD_RELIC);
    expect(before.facts).toEqual({});
    expect(factOf(after, HAD_RELIC.id)).toEqual(HAD_RELIC);
    expect(factOf(after, TOM_OWES.id)).toBeUndefined();
  });

  it("lists every fact in id order", () => {
    expect(allFacts(withFacts(starterWorld())).map((fact) => fact.id)).toEqual(
      SAMPLE_FACTS.map((fact) => fact.id).sort(),
    );
  });

  it("never replaces a fact: adding the same id again throws", () => {
    const world = addFact(starterWorld(), HAD_RELIC);
    expect(() => addFact(world, { ...HAD_RELIC, statement: "Changed." })).toThrow(/already exists/);
    expect(factOf(world, HAD_RELIC.id)?.statement).toBe(HAD_RELIC.statement);
  });

  it("rejects an invalid fact", () => {
    expect(() => addFact(starterWorld(), { ...LANTERN_AT_WELL, importance: 0 })).toThrow();
  });

  it("round-trips through a snapshot and JSON", () => {
    const world = withFacts(starterWorld());
    expect(snapshotWorld(world)).toEqual(world);
    expect(JSON.parse(JSON.stringify(world))).toEqual(world);
  });
});
