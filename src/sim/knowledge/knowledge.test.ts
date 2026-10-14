import { describe, expect, it } from "vitest";
import { factId } from "@shared/ids";
import { PLAYER } from "../actors";
import { checkInvariants } from "../invariants";
import { starterWorld } from "../test-world";
import { believedFacts, believes, knownFact, knows, learn } from "./knowledge";
import { ELDA, HAD_RELIC, LANTERN_AT_WELL, MARA, TOM, TOM_OWES, withFacts } from "./test-support";

const later = (world: ReturnType<typeof starterWorld>, minutes: number) => ({
  ...world,
  time: { ...world.time, minute: world.time.minute + minutes },
});

describe("the knowledge map", () => {
  it("starts empty: nobody knows anything", () => {
    const world = withFacts(starterWorld());
    expect(world.knowledge).toEqual({});
    expect(knows(world, MARA, HAD_RELIC.id)).toBe(false);
  });

  it("learn records when, from whom, and whether it is believed", () => {
    const world = learn(withFacts(starterWorld()), TOM, TOM_OWES.id, "seed");
    expect(knownFact(world, TOM, TOM_OWES.id)).toEqual({
      learnedAt: world.time,
      source: "seed",
      believed: true,
    });
    expect(knows(world, TOM, TOM_OWES.id)).toBe(true);
    expect(knows(world, ELDA, TOM_OWES.id)).toBe(false);
    expect(checkInvariants(world)).toEqual([]);
  });

  it("learning twice keeps the first time, source, and belief", () => {
    const first = learn(withFacts(starterWorld()), ELDA, TOM_OWES.id, TOM, false);
    const second = learn(later(first, 30), ELDA, TOM_OWES.id, "witnessed", true);
    expect(knownFact(second, ELDA, TOM_OWES.id)).toEqual(knownFact(first, ELDA, TOM_OWES.id));
    expect(second.knowledge).toBe(first.knowledge);
  });

  it("knows a fact held without belief, but does not believe it", () => {
    const world = learn(withFacts(starterWorld()), ELDA, TOM_OWES.id, TOM, false);
    expect(knows(world, ELDA, TOM_OWES.id)).toBe(true);
    expect(believes(world, ELDA, TOM_OWES.id)).toBe(false);
  });

  it("the player can hold facts too", () => {
    const world = learn(withFacts(starterWorld()), PLAYER, LANTERN_AT_WELL.id, TOM);
    expect(knows(world, PLAYER, LANTERN_AT_WELL.id)).toBe(true);
    expect(checkInvariants(world)).toEqual([]);
  });

  it("throws for a fact the world does not have", () => {
    expect(() => learn(starterWorld(), TOM, factId("fact:nothing"), "seed")).toThrow(
      /Unknown fact/,
    );
  });

  it("lists believed facts most important first", () => {
    let world = withFacts(starterWorld());
    world = learn(world, MARA, TOM_OWES.id, "seed");
    world = learn(world, MARA, HAD_RELIC.id, "witnessed");
    world = learn(world, MARA, LANTERN_AT_WELL.id, TOM, false);
    expect(believedFacts(world, MARA).map(({ fact }) => fact.id)).toEqual([
      HAD_RELIC.id,
      TOM_OWES.id,
    ]);
  });

  it("invariants catch knowledge of a missing fact", () => {
    const world = learn(withFacts(starterWorld()), TOM, TOM_OWES.id, "seed");
    const broken = { ...world, facts: {} };
    expect(checkInvariants(broken)).toContain(`npc:tom knows unknown fact ${TOM_OWES.id}`);
  });
});
