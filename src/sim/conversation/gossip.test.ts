import { describe, expect, it } from "vitest";
import { factId } from "@shared/ids";
import { advanceTime } from "../clock";
import { addFact } from "../knowledge/registry";
import { addSecret } from "../knowledge/secrets";
import { addMemory } from "../memory/store";
import type { WorldState } from "../world";
import { pickGossip } from "./gossip";
import { startConversation } from "./session";
import { atChapel, CHAPEL, ELDA, MARA, TOM } from "./test-support";

function remembering(world: WorldState, entries: [string, string[], number][]): WorldState {
  return entries.reduce(
    (next, [text, subjects, importance]) =>
      addMemory(next, {
        npcId: MARA,
        time: next.time,
        kind: "observation",
        text,
        importance,
        subjects,
        sourceEventIds: [],
      }),
    world,
  );
}

describe("gossip topics (spec 161)", () => {
  const world = remembering(atChapel(MARA, TOM), [
    ["Elda argued with a stranger.", [ELDA], 7],
    ["Tom dropped his rod.", [TOM], 8],
    ["Elda sold the last loaf.", [ELDA, "obj:bread"], 5],
    ["The newcomer asked about the keys.", ["player"], 6],
    ["Elda yawned.", [ELDA], 2],
  ]);

  it("picks up to two important recent memories about people not in the conversation", () => {
    expect(pickGossip(world, MARA, [MARA, TOM])).toEqual([
      "Elda argued with a stranger.",
      "The newcomer asked about the keys.",
    ]);
  });

  it("skips old memories", () => {
    const later = { ...world, time: advanceTime(world.time, 24 * 60 + 1) };
    expect(pickGossip(later, MARA, [MARA, TOM])).toEqual([]);
  });

  it("skips anything touching a secret", () => {
    const secret = addSecret(
      addFact(world, {
        id: factId("fact:elda-argued"),
        statement: "Elda argued with the bishop's agent.",
        subjects: [ELDA],
        truth: true,
        importance: 6,
        clue: true,
      }),
      MARA,
      factId("fact:elda-argued"),
      "guarded",
    );
    expect(pickGossip(secret, MARA, [MARA, TOM])).toEqual(["The newcomer asked about the keys."]);
  });

  it("is stored for each villager when the conversation starts", () => {
    const started = startConversation(world, MARA, [TOM], CHAPEL);
    expect(started.world.conversations[started.conversationId]?.onYourMind[MARA]).toEqual([
      "Elda argued with a stranger.",
      "The newcomer asked about the keys.",
    ]);
  });
});
