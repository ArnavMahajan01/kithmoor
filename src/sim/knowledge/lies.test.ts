import { describe, expect, it } from "vitest";
import { placeActor } from "../actions/test-support";
import { checkInvariants } from "../invariants";
import { relationshipOf } from "../relationships";
import { starterWorld } from "../test-world";
import type { WorldState } from "../world";
import { applyClaims } from "./claims";
import { knows, learn } from "./knowledge";
import { undiscoveredLiesTo } from "./lies";
import {
  CHAPEL,
  ELDA,
  HAD_RELIC,
  MARA,
  NEVER_TOUCHED,
  speak,
  TOM,
  withFacts,
} from "./test-support";

/** Mara saw herself take the relic; she, Tom and Elda are at the chapel. */
function scene(): WorldState {
  let world = learn(withFacts(starterWorld()), MARA, HAD_RELIC.id, "witnessed");
  for (const id of [MARA, TOM, ELDA]) world = placeActor(world, id, CHAPEL);
  return world;
}

function maraDenies(world: WorldState): WorldState {
  const spoken = speak(world, MARA, "I never touched the relic, I swear.");
  return applyClaims(spoken.world, spoken.said, [
    { factId: NEVER_TOUCHED.id, statement: "Mara never touched the relic." },
  ]);
}

describe("intentional lies (spec 151)", () => {
  it("a lie is logged for each listener, and nobody learns anything from it", () => {
    const world = maraDenies(scene());
    expect(
      world.lies.map(({ speaker, listener, factId, discovered }) => ({
        speaker,
        listener,
        factId,
        discovered,
      })),
    ).toEqual([
      { speaker: MARA, listener: ELDA, factId: NEVER_TOUCHED.id, discovered: false },
      { speaker: MARA, listener: TOM, factId: NEVER_TOUCHED.id, discovered: false },
    ]);
    expect(knows(world, TOM, NEVER_TOUCHED.id)).toBe(false);
    expect(world.rumors).toEqual([]);
    expect(checkInvariants(world)).toEqual([]);
  });

  it("the listener's trust does not change until they learn the truth", () => {
    const before = scene();
    const world = maraDenies(before);
    expect(relationshipOf(world, TOM, MARA)).toEqual(relationshipOf(before, TOM, MARA));
  });

  it("scripted: Tom learns the truth later, and his trust in Mara drops by 3", () => {
    const lied = maraDenies(scene());
    const trustBefore = relationshipOf(lied, TOM, MARA).trust;
    const found = learn(lied, TOM, HAD_RELIC.id, "witnessed");
    expect(relationshipOf(found, TOM, MARA).trust).toBe(trustBefore - 3);
    expect(undiscoveredLiesTo(found, TOM)).toEqual([]);
    // Elda has not found out.
    expect(relationshipOf(found, ELDA, MARA)).toEqual(relationshipOf(lied, ELDA, MARA));
    expect(undiscoveredLiesTo(found, ELDA)).toHaveLength(1);
    // Learning it again costs nothing more.
    expect(learn(found, TOM, HAD_RELIC.id, ELDA)).toBe(found);
  });

  it("the same lie told twice is found out once", () => {
    const twice = maraDenies(maraDenies(scene()));
    expect(undiscoveredLiesTo(twice, TOM)).toHaveLength(1);
    const trustBefore = relationshipOf(twice, TOM, MARA).trust;
    const found = learn(twice, TOM, HAD_RELIC.id, "witnessed");
    expect(relationshipOf(found, TOM, MARA).trust).toBe(trustBefore - 3);
  });
});
