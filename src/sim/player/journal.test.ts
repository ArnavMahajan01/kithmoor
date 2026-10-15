import { describe, expect, it } from "vitest";
import { PLAYER } from "../actors";
import { placeActor } from "../actions/test-support";
import { checkInvariants } from "../invariants";
import { applyClaims } from "../knowledge/claims";
import { knownFact, knows, learn } from "../knowledge/knowledge";
import {
  CHAPEL,
  HAD_RELIC,
  LANTERN_AT_WELL,
  speak,
  TOM,
  TOM_OWES,
  withFacts,
} from "../knowledge/test-support";
import { starterWorld } from "../test-world";
import type { WorldState } from "../world";
import { addNote, JournalSchema, JOURNAL_NOTE_MAX_CHARS } from "./journal";

/** Tom (who holds two facts) and the player at the chapel. */
function scene(): WorldState {
  let world = withFacts(starterWorld());
  world = learn(world, TOM, TOM_OWES.id, "seed");
  world = learn(world, TOM, HAD_RELIC.id, "witnessed");
  return placeActor(placeActor(world, TOM, CHAPEL), PLAYER, CHAPEL);
}

const tomSays = (world: WorldState, factId: typeof TOM_OWES.id | null, statement: string) => {
  const spoken = speak(world, TOM, statement);
  return applyClaims(spoken.world, spoken.said, [{ factId, statement }]);
};

describe("player knowledge (spec 170)", () => {
  it("the player learns a fact from Tom", () => {
    const world = tomSays(scene(), TOM_OWES.id, "I owe the miller money.");
    expect(knownFact(world, PLAYER, TOM_OWES.id)).toEqual({
      learnedAt: world.time,
      source: TOM,
      believed: true,
    });
  });

  it("rumors the player hears list them in heardBy, and teach them nothing", () => {
    const world = tomSays(scene(), LANTERN_AT_WELL.id, "Someone had a lantern at the well.");
    expect(world.rumors[0]?.heardBy).toContain(PLAYER);
    expect(knows(world, PLAYER, LANTERN_AT_WELL.id)).toBe(false);
  });
});

describe("the journal (spec 171)", () => {
  it("starts empty and is valid", () => {
    expect(starterWorld().journal).toEqual({ clues: [], rumors: [], notes: [] });
    expect(JournalSchema.parse(starterWorld().journal)).toEqual(starterWorld().journal);
  });

  it("a hallucinated claim goes to rumors, never clues", () => {
    const world = tomSays(scene(), LANTERN_AT_WELL.id, "Someone had a lantern at the well.");
    expect(world.journal.clues).toEqual([]);
    expect(world.journal.rumors).toEqual([
      { rumorId: world.rumors[0]?.id, source: TOM, time: world.time },
    ]);
    expect(checkInvariants(world)).toEqual([]);
  });

  it("a valid clue fact goes to clues; a fact that is not a clue does not", () => {
    let world = tomSays(scene(), HAD_RELIC.id, "Mara had the relic.");
    world = tomSays(world, TOM_OWES.id, "I owe the miller.");
    expect(world.journal.clues).toEqual([{ factId: HAD_RELIC.id, source: TOM, time: world.time }]);
  });

  it("a rumor heard twice is listed once", () => {
    let world = tomSays(scene(), null, "The well is haunted.");
    world = tomSays(world, null, "The well is haunted!");
    expect(world.journal.rumors).toHaveLength(1);
  });

  it("keeps the player's own notes, trimmed and cut, ignoring blank ones", () => {
    let world = addNote(starterWorld(), "  Ask Elda about the agent.  ");
    world = addNote(world, "   ");
    world = addNote(world, "y".repeat(400));
    expect(world.journal.notes[0]).toBe("Ask Elda about the agent.");
    expect(world.journal.notes).toHaveLength(2);
    expect(world.journal.notes[1]).toHaveLength(JOURNAL_NOTE_MAX_CHARS);
  });
});
