// Test helper: a few facts about the starter village, and a world that has them. Not used by production code.

import { factId, locationId, npcId, objectId } from "@shared/ids";
import type { ActorId } from "../actors";
import { execSay } from "../actions/say";
import { good } from "../actions/test-support";
import type { WorldEvent } from "../events";
import type { WorldState } from "../world";
import type { Fact } from "./facts";
import { addFact } from "./registry";

export const MARA = npcId("npc:mara");
export const TOM = npcId("npc:tom");
export const ELDA = npcId("npc:elda");
export const RELIC = objectId("obj:relic");
export const CHAPEL = locationId("loc:chapel");
export const WELL = locationId("loc:well");

/** True, a clue, and shown to anyone who sees Mara pick up the relic. */
export const HAD_RELIC: Fact = {
  id: factId("fact:mara-had-relic"),
  statement: "Mara had the relic.",
  subjects: [MARA, RELIC],
  truth: true,
  importance: 9,
  clue: true,
  witnessedBy: [{ type: "picked_up", actorId: MARA, objectId: RELIC }],
};

/** False: the denial a guilty Mara might make. */
export const NEVER_TOUCHED: Fact = {
  id: factId("fact:mara-never-touched-relic"),
  statement: "Mara never touched the relic.",
  subjects: [MARA, RELIC],
  truth: false,
  importance: 6,
  clue: false,
  contradicts: [HAD_RELIC.id],
};

export const TOM_OWES: Fact = {
  id: factId("fact:tom-owes-money"),
  statement: "Tom owes money to the miller.",
  subjects: [TOM],
  truth: true,
  importance: 4,
  clue: false,
};

export const LANTERN_AT_WELL: Fact = {
  id: factId("fact:lantern-at-well"),
  statement: "Someone carried a lantern near the old well at midnight.",
  subjects: [objectId("obj:lantern"), WELL],
  truth: true,
  importance: 7,
  clue: true,
};

export const SAMPLE_FACTS: readonly Fact[] = [HAD_RELIC, NEVER_TOUCHED, TOM_OWES, LANTERN_AT_WELL];

/** Adds facts to a world (all the sample facts by default). */
export function withFacts(world: WorldState, facts: readonly Fact[] = SAMPLE_FACTS): WorldState {
  return facts.reduce(addFact, world);
}

/** Has `speaker` say `text` where they are, and returns the world and the `said` event. */
export function speak(
  world: WorldState,
  speaker: ActorId,
  text: string,
): { world: WorldState; said: Extract<WorldEvent, { type: "said" }> } {
  const outcome = good(execSay(world, speaker, text));
  const said = outcome.events.find((event) => event.type === "said");
  if (said?.type !== "said") throw new Error("no said event");
  return { world: outcome.world, said };
}
