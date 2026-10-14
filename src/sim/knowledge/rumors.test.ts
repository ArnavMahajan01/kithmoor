import { describe, expect, it } from "vitest";
import { placeActor } from "../actions/test-support";
import { checkInvariants } from "../invariants";
import { starterWorld } from "../test-world";
import type { WorldState } from "../world";
import { applyClaims } from "./claims";
import { knows } from "./knowledge";
import { normalizeStatement, spreadRumor } from "./rumors";
import {
  CHAPEL,
  ELDA,
  LANTERN_AT_WELL,
  MARA,
  NEVER_TOUCHED,
  speak,
  TOM,
  withFacts,
} from "./test-support";

function together(): WorldState {
  let world = withFacts(starterWorld());
  for (const id of [MARA, TOM, ELDA]) world = placeActor(world, id, CHAPEL);
  return world;
}

describe("rumors (spec 149)", () => {
  it("a hallucinated claim is a rumor, not a known fact for listeners", () => {
    const spoken = speak(together(), TOM, "Someone was at the well with a lantern last night.");
    const world = applyClaims(spoken.world, spoken.said, [
      { factId: LANTERN_AT_WELL.id, statement: "Someone had a lantern at the well at midnight." },
    ]);
    expect(world.rumors).toEqual([
      {
        id: "rumor:1",
        statement: "Someone had a lantern at the well at midnight.",
        origin: TOM,
        heardBy: [ELDA, MARA],
        category: "hallucinated",
        factId: LANTERN_AT_WELL.id,
        time: world.time,
      },
    ]);
    for (const id of [TOM, ELDA, MARA]) expect(knows(world, id, LANTERN_AT_WELL.id)).toBe(false);
    expect(world.knowledge).toEqual({});
    expect(checkInvariants(world)).toEqual([]);
  });

  it("mistaken and unverified claims become rumors too", () => {
    const spoken = speak(together(), TOM, "Mara never touched it, and the well is haunted.");
    const world = applyClaims(spoken.world, spoken.said, [
      { factId: NEVER_TOUCHED.id, statement: "Mara never touched the relic." },
      { factId: null, statement: "The well is haunted." },
    ]);
    expect(world.rumors.map((rumor) => [rumor.category, rumor.factId])).toEqual([
      ["mistaken", NEVER_TOUCHED.id],
      ["unverified", null],
    ]);
  });

  it("a repeated rumor is extended, not started again", () => {
    let world = placeActor(together(), ELDA, "loc:square" as never);
    let spoken = speak(world, TOM, "The well is haunted.");
    world = applyClaims(spoken.world, spoken.said, [
      { factId: null, statement: "The well is haunted." },
    ]);
    world = placeActor(world, ELDA, CHAPEL);
    spoken = speak(world, MARA, "They say the well is haunted!");
    world = applyClaims(spoken.world, spoken.said, [
      { factId: null, statement: "the well is  haunted!" },
    ]);
    expect(world.rumors).toHaveLength(1);
    expect(world.rumors[0]?.origin).toBe(TOM);
    expect(world.rumors[0]?.heardBy).toEqual([ELDA, MARA, TOM]);
  });

  it("never lists the speaker as having heard it", () => {
    const { world } = spreadRumor(together(), {
      speaker: TOM,
      statement: "Odd things.",
      factId: null,
      category: "unverified",
      listeners: [TOM, MARA],
    });
    expect(world.rumors[0]?.heardBy).toEqual([MARA]);
  });

  it("normalizes case, spacing, and end punctuation", () => {
    expect(normalizeStatement("  The Well  is haunted!! ")).toBe("the well is haunted");
  });
});
