import { describe, expect, it } from "vitest";
import { placeActor } from "../actions/test-support";
import { adjustRelationship } from "../relationships";
import { starterWorld } from "../test-world";
import { applyClaims } from "./claims";
import { knownFact, knows, learn } from "./knowledge";
import { listenersAt } from "./transfer";
import { CHAPEL, ELDA, MARA, speak, TOM, TOM_OWES, WELL, withFacts } from "./test-support";

/** Tom knows he owes money, and he and Elda are at the chapel; Mara is at the well. */
function scene() {
  let world = learn(withFacts(starterWorld()), TOM, TOM_OWES.id, "seed");
  world = placeActor(world, TOM, CHAPEL);
  world = placeActor(world, ELDA, CHAPEL);
  return placeActor(world, MARA, WELL);
}

const tells = (world: ReturnType<typeof scene>) => {
  const spoken = speak(world, TOM, "I owe the miller money, Elda.");
  return applyClaims(spoken.world, spoken.said, [
    { factId: TOM_OWES.id, statement: "Tom owes the miller money." },
  ]);
};

describe("fact transfer by speech (spec 150)", () => {
  it("Elda learns a fact when Tom tells her", () => {
    const world = tells(scene());
    expect(knownFact(world, ELDA, TOM_OWES.id)).toEqual({
      learnedAt: world.time,
      source: TOM,
      believed: true,
    });
  });

  it("only listeners at the place learn it", () => {
    expect(knows(tells(scene()), MARA, TOM_OWES.id)).toBe(false);
  });

  it("a listener who distrusts the speaker holds it without believing it", () => {
    const world = tells(adjustRelationship(scene(), ELDA, TOM, { trust: -20 }));
    expect(knownFact(world, ELDA, TOM_OWES.id)?.believed).toBe(false);
  });

  it("listeners are everyone at the place but the speaker, in id order", () => {
    const world = placeActor(scene(), MARA, CHAPEL);
    expect(listenersAt(world, CHAPEL, TOM)).toEqual([ELDA, MARA]);
  });
});
