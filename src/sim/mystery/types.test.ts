import { describe, expect, it } from "vitest";
import { factId, locationId, npcId, objectId } from "@shared/ids";
import { tinySeed } from "./test-support";
import { MysterySeedSchema, TimelineEventSchema } from "./types";

const ok = (value: unknown) => MysterySeedSchema.safeParse(value).success;
const clue = factId("fact:tiny-clue");

describe("MysterySeedSchema (spec 172)", () => {
  it("accepts a whole seed", () => {
    expect(ok(tinySeed())).toBe(true);
  });

  it("rejects a seed whose secrets, knowledge, solution or timeline name a fact it doesn't define", () => {
    const missing = factId("fact:nowhere");
    expect(
      ok(tinySeed({ secrets: [{ npc: npcId("npc:tom"), factId: missing, secrecy: "guarded" }] })),
    ).toBe(false);
    expect(ok(tinySeed({ initialKnowledge: [{ actor: "player", factId: missing }] }))).toBe(false);
    expect(
      ok(tinySeed({ solution: { culprit: npcId("npc:mara"), requiredFactIds: [missing] } })),
    ).toBe(false);
    expect(
      ok(
        tinySeed({
          timeline: [
            {
              id: "x",
              at: { day: 2, minute: 0 },
              kind: "arrive",
              locationId: locationId("loc:square"),
              text: "A cart.",
              teaches: [missing],
            },
          ],
        }),
      ),
    ).toBe(false);
  });

  it("requires the solution's facts to be true clues", () => {
    const seed = tinySeed();
    const [fact] = seed.facts;
    if (!fact) throw new Error("no fact");
    expect(ok({ ...seed, facts: [{ ...fact, clue: false }] })).toBe(false);
    expect(ok({ ...seed, facts: [{ ...fact, truth: false }] })).toBe(false);
  });

  it("rejects duplicate facts, duplicate timeline ids, and unknown fields", () => {
    const seed = tinySeed();
    expect(ok({ ...seed, facts: [...seed.facts, ...seed.facts] })).toBe(false);
    const event = {
      id: "same",
      at: { day: 2, minute: 0 },
      kind: "arrive",
      locationId: locationId("loc:square"),
      text: "A cart.",
    } as const;
    expect(ok({ ...seed, timeline: [event, event] })).toBe(false);
    expect(ok({ ...seed, surprise: true })).toBe(false);
  });

  it("checks properties against the closed vocabulary", () => {
    expect(
      ok(
        tinySeed({
          properties: [{ objectId: objectId("obj:rope"), property: "hidden", value: true }],
        }),
      ),
    ).toBe(true);
    expect(
      ok({
        ...tinySeed(),
        properties: [{ objectId: "obj:rope", property: "glowing", value: true }],
      }),
    ).toBe(false);
    expect(
      ok({ ...tinySeed(), properties: [{ objectId: "obj:rope", property: "hidden", value: 3 }] }),
    ).toBe(false);
  });

  it("keeps the solution's culprit a villager id", () => {
    expect(ok({ ...tinySeed(), solution: { culprit: "player", requiredFactIds: [clue] } })).toBe(
      false,
    );
  });
});

describe("TimelineEventSchema (spec 177)", () => {
  const base = { id: "t", at: { day: 3, minute: 600 }, locationId: "loc:tavern", text: "Hello." };
  it("needs a speaker to say something and a change to reveal something", () => {
    expect(TimelineEventSchema.safeParse({ ...base, kind: "say" }).success).toBe(false);
    expect(
      TimelineEventSchema.safeParse({ ...base, kind: "say", speaker: "A stranger" }).success,
    ).toBe(true);
    expect(TimelineEventSchema.safeParse({ ...base, kind: "reveal" }).success).toBe(false);
    expect(
      TimelineEventSchema.safeParse({
        ...base,
        kind: "reveal",
        change: { objectId: "obj:relic", property: "hidden", value: false },
      }).success,
    ).toBe(true);
  });
});
