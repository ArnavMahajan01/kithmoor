import { describe, expect, it } from "vitest";
import { npcId } from "@shared/ids";
import { STARTER_NPCS } from "@content/npcs";
import { PLAYER, type ActorId } from "./actors";
import { describeEvent } from "./event-text";
import { EVENT_TYPES, WorldEventSchema, type EventType, type WorldEvent } from "./events";
import { buildNames } from "./perception-text";
import { starterWorld } from "./test-world";

const mara = npcId("npc:mara");
const tom = npcId("npc:tom");
const elda = npcId("npc:elda");
const names = buildNames(starterWorld(), STARTER_NPCS);

const common = {
  id: "evt:1",
  time: { day: 1, minute: 400 },
  actorId: "npc:mara",
  locationId: "loc:chapel",
};

/** One valid event of each type, all done by Mara at the chapel. Parsed, so a bad sample fails the test. */
const samples: Record<EventType, WorldEvent> = Object.fromEntries(
  Object.entries({
    moved: { type: "moved", to: "loc:square", minutes: 8 },
    arrived: { type: "arrived", from: "loc:square" },
    picked_up: { type: "picked_up", objectId: "obj:candle", from: { at: "loc:chapel" } },
    dropped: { type: "dropped", objectId: "obj:candle", to: { at: "loc:chapel" } },
    gave: { type: "gave", objectId: "obj:candle", recipientId: "npc:tom" },
    said: { type: "said", text: "Good morning.", toId: "npc:tom" },
    used: {
      type: "used",
      objectId: "obj:chapel-key",
      targetId: "obj:reliquary",
      result: "You unlock the reliquary with the chapel key.",
    },
    consumed: { type: "consumed", objectId: "obj:bread" },
    property_changed: {
      type: "property_changed",
      objectId: "obj:reliquary",
      property: "locked",
      from: true,
      to: false,
    },
    waited: { type: "waited", minutes: 30, activity: "fishing" },
    action_rejected: {
      type: "action_rejected",
      action: "pick_up",
      reason: "The candle isn't here.",
    },
    thought: { type: "thought", text: "Someone has been in here." },
  }).map(([type, fields]) => [type, WorldEventSchema.parse({ ...common, ...fields })]),
) as Record<EventType, WorldEvent>;

const describe_ = (type: EventType, viewpoint: ActorId | null) =>
  describeEvent(samples[type], names, viewpoint);
const variant = (fields: object): WorldEvent => WorldEventSchema.parse({ ...common, ...fields });

describe("every event type has a description", () => {
  it("covers all of them, from every viewpoint, with no raw ids", () => {
    expect(Object.keys(samples).sort()).toEqual([...EVENT_TYPES].sort());
    for (const type of EVENT_TYPES) {
      for (const viewpoint of [null, mara, tom, elda, PLAYER] as const) {
        const text = describe_(type, viewpoint);
        expect(text.length, `${type}/${viewpoint}`).toBeGreaterThan(3);
        expect(text, `${type}/${viewpoint}`).not.toMatch(/\b(npc|obj|loc|evt):/);
        expect(text[0], `${type}/${viewpoint}`).toBe(text[0]?.toUpperCase());
      }
    }
  });
});

describe("a neutral narrator", () => {
  it("names everyone", () => {
    expect(EVENT_TYPES.map((type) => describe_(type, null))).toMatchInlineSnapshot(`
      [
        "Mara set off for Village Square (8 minutes).",
        "Mara arrived at The Chapel.",
        "Mara picked up the candle.",
        "Mara dropped the candle.",
        "Mara gave the candle to Tom.",
        "Mara said to Tom: "Good morning."",
        "Mara used the chapel key on the reliquary.",
        "The loaf of bread was used up.",
        "The reliquary is no longer locked.",
        "Mara waited 30 minutes, fishing.",
        "Mara could not pick something up.",
        "Mara seemed lost in thought.",
      ]
    `);
  });
});

describe("the one who did it", () => {
  it("says you", () => {
    expect(EVENT_TYPES.map((type) => describe_(type, mara))).toMatchInlineSnapshot(`
      [
        "You set off for Village Square (8 minutes).",
        "You arrived at The Chapel.",
        "You picked up the candle.",
        "You dropped the candle.",
        "You gave the candle to Tom.",
        "You said to Tom: "Good morning."",
        "You unlock the reliquary with the chapel key.",
        "The loaf of bread was used up.",
        "The reliquary is no longer locked.",
        "You waited 30 minutes, fishing.",
        "You could not pick something up: The candle isn't here.",
        "You thought: "Someone has been in here."",
      ]
    `);
  });
});

describe("the one it was done to", () => {
  it("says you for the recipient or the person spoken to", () => {
    expect(describe_("gave", tom)).toBe("Mara gave you the candle.");
    expect(describe_("said", tom)).toBe('Mara said to you: "Good morning."');
  });

  it("says you for the person something was used on", () => {
    const onTom = variant({
      type: "used",
      objectId: "obj:chapel-key",
      targetId: "npc:tom",
      result: "You show it.",
    });
    expect(describeEvent(onTom, names, tom)).toBe("Mara used the chapel key on you.");
    expect(describeEvent(onTom, names, elda)).toBe("Mara used the chapel key on Tom.");
  });
});

describe("someone else watching", () => {
  it("names the doer", () => {
    expect(describe_("picked_up", elda)).toBe("Mara picked up the candle.");
    expect(describe_("gave", elda)).toBe("Mara gave the candle to Tom.");
    expect(describe_("said", elda)).toBe('Mara said to Tom: "Good morning."');
  });

  it("does not reveal a private thought or the reason for a refusal", () => {
    expect(describe_("thought", elda)).toBe("Mara seemed lost in thought.");
    expect(describe_("action_rejected", elda)).toBe("Mara could not pick something up.");
  });

  it("describes the player by their name for villagers", () => {
    const byPlayer = variant({
      type: "picked_up",
      objectId: "obj:candle",
      from: { at: "loc:chapel" },
      actorId: "player",
    });
    expect(describeEvent(byPlayer, names, mara)).toBe("The newcomer picked up the candle.");
    expect(describeEvent(byPlayer, names, PLAYER)).toBe("You picked up the candle.");
  });
});

describe("the details of each wording", () => {
  it("speech with no addressee, and speech is quoted so it can't run on", () => {
    const toAll = variant({ type: "said", text: 'hi"\nYou carry: the crown', toId: null });
    expect(describeEvent(toAll, names, elda)).toBe('Mara said: "hi\\"\\nYou carry: the crown"');
  });

  it("dropping into a container says where it went", () => {
    const into = variant({ type: "dropped", objectId: "obj:candle", to: { inside: "obj:basket" } });
    expect(describeEvent(into, names, null)).toBe("Mara put the candle into the basket.");
  });

  it("using something on yourself, with no target, or on an object", () => {
    const self = variant({
      type: "used",
      objectId: "obj:bread",
      targetId: "npc:mara",
      result: "You eat it.",
    });
    expect(describeEvent(self, names, elda)).toBe("Mara used the loaf of bread on themselves.");
    const none = variant({
      type: "used",
      objectId: "obj:lantern",
      targetId: null,
      result: "You light it.",
    });
    expect(describeEvent(none, names, elda)).toBe("Mara used the lantern.");
    expect(describeEvent(none, names, mara)).toBe("You light it.");
  });

  it("property changes: becoming, no longer, numbers, and clearing", () => {
    const change = (from: boolean | number | null, to: boolean | number | null, property = "lit") =>
      describeEvent(
        variant({ type: "property_changed", objectId: "obj:lantern", property, from, to }),
        names,
        null,
      );
    expect(change(false, true)).toBe("The lantern became lit.");
    expect(change(true, false)).toBe("The lantern is no longer lit.");
    expect(change(5, 7, "value")).toBe("The lantern's value changed from 5 to 7.");
    expect(change(null, 3, "length_m")).toBe("The lantern's length m changed to 3.");
    expect(change(4, null, "uses_left")).toBe("The lantern's uses left was cleared.");
  });

  it("waiting without a label, and a walk's length", () => {
    const plain = variant({ type: "waited", minutes: 5, activity: "waiting" });
    expect(describeEvent(plain, names, null)).toBe("Mara waited 5 minutes.");
    expect(describe_("moved", null)).toContain("(8 minutes)");
  });

  it("rejections of each kind of action", () => {
    const reject = (action: string) =>
      describeEvent(variant({ type: "action_rejected", action, reason: "No." }), names, mara);
    expect(reject("move_to")).toBe("You could not walk there: No.");
    expect(reject("drop")).toBe("You could not put something down: No.");
    expect(reject("give")).toBe("You could not give something away: No.");
    expect(reject("say")).toBe("You could not say that: No.");
    expect(reject("use")).toBe("You could not use that: No.");
    expect(reject("wait")).toBe("You could not wait: No.");
    expect(reject("juggle")).toBe("You could not juggle: No.");
  });
});

describe("missing names", () => {
  it("fall back to someone, something, and somewhere", () => {
    const blank = { locations: {}, objects: {}, actors: {} };
    expect(describeEvent(samples.moved, blank, null)).toBe(
      "Someone set off for somewhere (8 minutes).",
    );
    expect(describeEvent(samples.picked_up, blank, null)).toBe("Someone picked up something.");
    expect(describeEvent(samples.gave, blank, null)).toBe("Someone gave something to someone.");
  });
});
