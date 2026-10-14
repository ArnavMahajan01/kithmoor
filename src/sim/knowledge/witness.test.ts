import { describe, expect, it } from "vitest";
import { STARTER_NPCS } from "@content/npcs";
import { execPickUp } from "../actions/pick-up";
import { good, placeActor } from "../actions/test-support";
import { recordObservations } from "../memory/observe";
import { buildNames } from "../perception-text";
import { starterWorld } from "../test-world";
import type { WorldState } from "../world";
import { knownFact, knows } from "./knowledge";
import { CHAPEL, ELDA, HAD_RELIC, MARA, RELIC, TOM, TOM_OWES, withFacts } from "./test-support";

const names = buildNames(starterWorld(), STARTER_NPCS);

/** Mara and Tom at the chapel with the relic lying on the floor; Elda elsewhere. */
function chapelScene(): WorldState {
  let world = withFacts(starterWorld());
  world = placeActor(world, MARA, CHAPEL);
  world = placeActor(world, TOM, CHAPEL);
  return { ...world, placements: { ...world.placements, [RELIC]: { at: CHAPEL } } };
}

describe("facts from witnessed events", () => {
  it("Tom learns fact:mara-had-relic when he sees Mara pick it up", () => {
    const picked = good(execPickUp(chapelScene(), MARA, RELIC)).world;
    const world = recordObservations(picked, names);
    expect(knownFact(world, TOM, HAD_RELIC.id)).toEqual({
      learnedAt: world.time,
      source: "witnessed",
      believed: true,
    });
    expect(knows(world, MARA, HAD_RELIC.id)).toBe(true);
    expect(knows(world, ELDA, HAD_RELIC.id)).toBe(false);
  });

  it("nobody learns it when someone else picks the relic up", () => {
    const picked = good(execPickUp(chapelScene(), TOM, RELIC)).world;
    const world = recordObservations(picked, names);
    expect(knows(world, TOM, HAD_RELIC.id)).toBe(false);
    expect(knows(world, MARA, HAD_RELIC.id)).toBe(false);
  });

  it("facts with no pattern are never learned by seeing", () => {
    const picked = good(execPickUp(chapelScene(), MARA, RELIC)).world;
    const world = recordObservations(picked, names);
    expect(knows(world, TOM, TOM_OWES.id)).toBe(false);
  });

  it("is deterministic", () => {
    const run = () => recordObservations(good(execPickUp(chapelScene(), MARA, RELIC)).world, names);
    expect(run()).toEqual(run());
  });
});
