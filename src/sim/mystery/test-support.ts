// Test helper: the starter village with the stolen relic mystery applied, and a small seed for schema tests. Not used
// by production code.

import { factId, locationId, npcId, objectId } from "@shared/ids";
import { STOLEN_RELIC } from "@content/mysteries/stolen-relic";
import { starterWorld } from "../test-world";
import type { WorldState } from "../world";
import { applyMysterySeed } from "./apply";
import type { MysterySeed } from "./types";

/** The starter village with the stolen relic applied, at Day 1, 06:00. */
export function relicWorld(seed = 1): WorldState {
  return applyMysterySeed(starterWorld(seed), STOLEN_RELIC);
}

/** A copy of a world with the clock set (no time passes, nothing finishes). For setting up a scene in a test. */
export function at(world: WorldState, day: number, minute: number): WorldState {
  return { ...world, time: { day, minute } };
}

/** A small valid seed for the starter village: one true clue Tom knows, and Mara as the culprit. */
export function tinySeed(overrides: Partial<MysterySeed> = {}): MysterySeed {
  const clue = factId("fact:tiny-clue");
  return {
    id: "tiny",
    title: "A Tiny Mystery",
    premise: "Something small went missing.",
    facts: [
      {
        id: clue,
        statement: "Tom saw something.",
        subjects: [npcId("npc:tom")],
        truth: true,
        importance: 5,
        clue: true,
      },
    ],
    secrets: [],
    initialKnowledge: [{ actor: npcId("npc:tom"), factId: clue }],
    placements: { [objectId("obj:rope")]: { at: locationId("loc:well") } },
    pinnedGoals: {},
    solution: { culprit: npcId("npc:mara"), requiredFactIds: [clue] },
    timeline: [],
    ...overrides,
  };
}
