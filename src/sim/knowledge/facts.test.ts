import { describe, expect, it } from "vitest";
import { eventId } from "@shared/ids";
import { WorldEventSchema } from "../events";
import { FactSchema, matchesPattern } from "./facts";
import { HAD_RELIC, NEVER_TOUCHED, SAMPLE_FACTS } from "./test-support";

describe("FactSchema", () => {
  it("accepts the sample facts unchanged", () => {
    for (const fact of SAMPLE_FACTS) expect(FactSchema.parse(fact)).toEqual(fact);
  });

  it("rejects a bad id, no subjects, a blank statement, and importance outside 1–10", () => {
    const bad = [
      { ...HAD_RELIC, id: "mara-had-relic" },
      { ...HAD_RELIC, id: "obj:relic" },
      { ...HAD_RELIC, subjects: [] },
      { ...HAD_RELIC, subjects: ["relic"] },
      { ...HAD_RELIC, statement: "   " },
      { ...HAD_RELIC, importance: 0 },
      { ...HAD_RELIC, importance: 11 },
      { ...HAD_RELIC, importance: 2.5 },
      { ...HAD_RELIC, truth: "yes" },
      { ...HAD_RELIC, clue: undefined },
      { ...HAD_RELIC, extra: 1 },
      { ...NEVER_TOUCHED, contradicts: ["mara-had-relic"] },
      { ...HAD_RELIC, witnessedBy: [{ type: "stole" }] },
      { ...HAD_RELIC, witnessedBy: [{ type: "picked_up", colour: "red" }] },
    ];
    for (const fact of bad)
      expect(FactSchema.safeParse(fact).success, JSON.stringify(fact)).toBe(false);
  });

  it("allows subjects that are villagers, the player, objects, or places", () => {
    const subjects = ["npc:tom", "player", "obj:relic", "loc:well"];
    expect(FactSchema.parse({ ...HAD_RELIC, subjects }).subjects).toEqual(subjects);
  });
});

describe("matchesPattern", () => {
  const pickUp = (actorId: string, objectId: string) =>
    WorldEventSchema.parse({
      type: "picked_up",
      id: eventId("evt:1"),
      time: { day: 1, minute: 400 },
      actorId,
      locationId: "loc:chapel",
      objectId,
      from: { at: "loc:chapel" },
    });

  const pattern = HAD_RELIC.witnessedBy?.[0];
  if (!pattern) throw new Error("the sample fact needs a pattern");

  it("matches the event type and every field it names", () => {
    expect(matchesPattern(pattern, pickUp("npc:mara", "obj:relic"))).toBe(true);
    expect(matchesPattern(pattern, pickUp("npc:tom", "obj:relic"))).toBe(false);
    expect(matchesPattern(pattern, pickUp("npc:mara", "obj:candle"))).toBe(false);
  });

  it("treats fields left out as matching anything", () => {
    expect(matchesPattern({ type: "picked_up" }, pickUp("npc:tom", "obj:candle"))).toBe(true);
    expect(matchesPattern({ type: "dropped" }, pickUp("npc:tom", "obj:candle"))).toBe(false);
  });
});
