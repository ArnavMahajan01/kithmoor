import { describe, expect, it } from "vitest";
import { ConversationSchema, END_REASONS } from "./types";

const active = {
  id: "conv:1",
  participants: ["npc:mara", "npc:tom"],
  locationId: "loc:chapel",
  startedAt: { day: 1, minute: 400 },
  turns: [
    { speaker: "npc:mara", text: "Morning, Tom.", time: { day: 1, minute: 400 }, eventId: "evt:3" },
  ],
  lineCount: 1,
  status: "active",
  onYourMind: { "npc:mara": ["Elda argued with the bishop's agent."] },
};

describe("ConversationSchema (spec 155)", () => {
  it("accepts an active conversation and an ended one", () => {
    expect(ConversationSchema.parse(active)).toEqual(active);
    const ended = {
      ...active,
      turns: [],
      status: "ended",
      endReason: "max_turns",
      endedAt: { day: 1, minute: 410 },
    };
    expect(ConversationSchema.parse(ended)).toEqual(ended);
  });

  it("accepts the player as a participant", () => {
    expect(
      ConversationSchema.safeParse({ ...active, participants: ["player", "npc:tom"] }).success,
    ).toBe(true);
  });

  it("rejects fewer than two people, bad ids, an unknown status or reason, and extra fields", () => {
    for (const bad of [
      { ...active, participants: ["npc:mara"] },
      { ...active, id: "mem:1" },
      { ...active, locationId: "chapel" },
      { ...active, status: "paused" },
      { ...active, endReason: "bored" },
      { ...active, lineCount: -1 },
      { ...active, turns: [{ ...active.turns[0], text: "" }] },
      { ...active, extra: 1 },
    ]) {
      expect(ConversationSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it("lists every end reason", () => {
    expect(END_REASONS).toEqual([
      "finished",
      "max_turns",
      "left",
      "interrupted",
      "idle",
      "no_reply",
    ]);
  });
});
