import { expect, it } from "vitest";
import { factId } from "@shared/ids";
import { learn } from "@sim/knowledge/knowledge";
import { startingWorld } from "./starting-world";
import { getJournal } from "./journal-view";
it("exposes only true clue facts known to the player", () => {
  let world = startingWorld(42, "stolen-relic");
  const trueId = factId("fact:test-true"),
    falseId = factId("fact:test-false");
  world = {
    ...world,
    facts: {
      ...world.facts,
      [trueId]: {
        id: trueId,
        statement: "Tom was by the river.",
        truth: true,
        clue: true,
        importance: 5,
        subjects: ["player"],
      },
      [falseId]: {
        id: falseId,
        statement: "The relic flew away.",
        truth: false,
        clue: true,
        importance: 5,
        subjects: ["player"],
      },
    },
  };
  expect(getJournal(world).clueDetails).toEqual([]);
  world = learn(learn(world, "player", trueId, "witnessed"), "player", falseId, "seed");
  const view = getJournal(world);
  expect(view.clueDetails.map((entry) => entry.factId)).toEqual([trueId]);
  expect(view.clueDetails[0]?.statement).toBe("Tom was by the river.");
  expect(view).not.toHaveProperty("facts");
});

it("keeps heard hallucinations as rumors and reveals disproval only after learning contrary evidence", async () => {
  const { spreadRumor } = await import("@sim/knowledge/rumors");
  const { npcId } = await import("@shared/ids");
  const truth = factId("fact:truth"),
    falsehood = factId("fact:falsehood");
  let world = startingWorld(42, "stolen-relic");
  world = {
    ...world,
    facts: {
      ...world.facts,
      [truth]: {
        id: truth,
        statement: "The relic stayed in the village.",
        truth: true,
        clue: true,
        importance: 5,
        subjects: ["player"],
      },
      [falsehood]: {
        id: falsehood,
        statement: "The relic left the village.",
        truth: false,
        clue: false,
        importance: 5,
        subjects: ["player"],
        contradicts: [truth],
      },
    },
  };
  world = spreadRumor(world, {
    speaker: npcId("npc:tom"),
    statement: "The relic left the village.",
    factId: falsehood,
    category: "hallucinated",
    listeners: ["player"],
  }).world;
  expect(getJournal(world).rumorDetails[0]?.disproved).toBe(false);
  expect(getJournal(world).clueDetails).toEqual([]);
  world = learn(world, "player", truth, "witnessed");
  expect(getJournal(world).rumorDetails[0]?.disproved).toBe(true);
});

it("returns the code-judged suspected result without closing the mystery", async () => {
  const { applyPlayerCommand } = await import("@sim/player/commands");
  const { npcId } = await import("@shared/ids");
  const world = applyPlayerCommand(startingWorld(42, "stolen-relic"), {
    type: "accuse",
    npc: npcId("npc:mara"),
    factIds: [],
  }).world;
  expect(world.outcome).toBeNull();
  expect(getJournal(world).lastAccusation).toBe("suspected");
  expect(getJournal(world).canAccuse).toBe(true);
});
