import { describe, expect, expectTypeOf, it } from "vitest";
import { assertNever } from "@shared/assert-never";
import { eventId, locationId, type EventId } from "@shared/ids";
import { PLAYER } from "./actors";
import {
  EVENT_TYPES,
  WorldEventSchema,
  type EventType,
  type NewEvent,
  type WorldEvent,
} from "./events";

const common = {
  id: "evt:1",
  time: { day: 1, minute: 400 },
  actorId: "npc:mara",
  locationId: "loc:chapel",
};

/** One valid example of every event type. */
const examples: Record<EventType, Record<string, unknown>> = {
  filter_blocked: { type: "filter_blocked", ...common, direction: "input", category: "explicit" },
  moved: { type: "moved", ...common, to: "loc:square", minutes: 8 },
  arrived: { type: "arrived", ...common, from: "loc:chapel" },
  picked_up: { type: "picked_up", ...common, objectId: "obj:candle", from: { at: "loc:chapel" } },
  dropped: { type: "dropped", ...common, objectId: "obj:candle", to: { at: "loc:chapel" } },
  gave: { type: "gave", ...common, objectId: "obj:candle", recipientId: "npc:tom" },
  said: { type: "said", ...common, text: "Good morning.", toId: "npc:tom" },
  used: {
    type: "used",
    ...common,
    objectId: "obj:chapel-key",
    targetId: "obj:reliquary",
    result: "You turn the key.",
  },
  consumed: { type: "consumed", ...common, objectId: "obj:bread" },
  property_changed: {
    type: "property_changed",
    ...common,
    objectId: "obj:reliquary",
    property: "locked",
    from: true,
    to: false,
  },
  narrated: { type: "narrated", ...common, text: "The water soaks the basket." },
  waited: { type: "waited", ...common, minutes: 10, activity: "fishing" },
  action_rejected: {
    type: "action_rejected",
    ...common,
    action: "pick_up",
    reason: "too far",
    memorable: true,
  },
  thought: { type: "thought", ...common, text: "Someone has been in here." },
  think_started: { type: "think_started", ...common },
  think_finished: { type: "think_finished", ...common, ok: true },
  conversation_started: {
    type: "conversation_started",
    ...common,
    conversationId: "conv:1",
    participants: ["npc:mara", "npc:tom"],
  },
  conversation_ended: {
    type: "conversation_ended",
    ...common,
    conversationId: "conv:1",
    participants: ["npc:mara", "npc:tom"],
    reason: "finished",
    lineCount: 2,
    lineEventIds: ["evt:1", "evt:2"],
    playerLines: [],
    claims: { valid: 0, hallucinated: 0, lie: 0, mistaken: 0, unverified: 0 },
  },
  accused: {
    type: "accused",
    ...common,
    actorId: "player",
    npcId: "npc:mara",
    factIds: ["fact:a"],
  },
  scene: {
    type: "scene",
    id: "evt:2",
    time: { day: 3, minute: 600 },
    locationId: "loc:tavern",
    kind: "say",
    text: "I've come about the relic.",
    speaker: "The bishop's agent",
    source: "timeline",
  },
  claim_checked: {
    type: "claim_checked",
    ...common,
    saidEventId: "evt:1",
    category: "unverified",
    factId: null,
    rumorId: "rumor:1",
    statement: "The well is haunted.",
  },
};

/** Exhaustive by construction: adding an event type without handling it here is a compile error. */
function describeEvent(event: WorldEvent): string {
  switch (event.type) {
    case "filter_blocked":
      return `blocked ${event.direction} (${event.category})`;
    case "moved":
      return `moved to ${event.to}`;
    case "arrived":
      return `arrived from ${event.from}`;
    case "picked_up":
      return `picked up ${event.objectId}`;
    case "dropped":
      return `dropped ${event.objectId}`;
    case "gave":
      return `gave ${event.objectId} to ${event.recipientId}`;
    case "said":
      return `said ${event.text}`;
    case "used":
      return `used ${event.objectId}`;
    case "consumed":
      return `used up ${event.objectId}`;
    case "property_changed":
      return `changed ${event.property}`;
    case "narrated":
      return `narrated ${event.text}`;
    case "waited":
      return `waited ${event.minutes}`;
    case "action_rejected":
      return `was refused: ${event.reason}`;
    case "thought":
      return `thought ${event.text}`;
    case "think_started":
      return "began to think";
    case "think_finished":
      return event.ok ? "finished thinking" : "failed to think";
    case "claim_checked":
      return `checked a claim: ${event.category}`;
    case "conversation_started":
      return `started ${event.conversationId}`;
    case "conversation_ended":
      return `ended ${event.conversationId}: ${event.reason}`;
    case "accused":
      return `accused ${event.npcId}`;
    case "scene":
      return `scene: ${event.kind}`;
    default:
      return assertNever(event);
  }
}

describe("WorldEventSchema", () => {
  it("accepts a valid example of every event type", () => {
    for (const type of EVENT_TYPES) {
      const result = WorldEventSchema.safeParse(examples[type]);
      expect(result.error, type).toBeUndefined();
      expect(result.data, type).toEqual(examples[type]);
    }
  });

  it("covers the event types the specs list, plus consumed, the thinking events, narrated, claim checks and scenes", () => {
    expect([...EVENT_TYPES]).toEqual([
      "moved",
      "arrived",
      "picked_up",
      "dropped",
      "gave",
      "said",
      "used",
      "consumed",
      "property_changed",
      "narrated",
      "waited",
      "action_rejected",
      "thought",
      "think_started",
      "think_finished",
      "claim_checked",
      "conversation_started",
      "conversation_ended",
      "accused",
      "scene",
      "filter_blocked",
    ]);
    expectTypeOf<(typeof EVENT_TYPES)[number]>().toEqualTypeOf<EventType>();
  });

  it("gives every event an id, time, actor, and location (a scene has no actor: nobody in the village did it)", () => {
    for (const type of EVENT_TYPES) {
      for (const field of ["id", "time", "actorId", "locationId"]) {
        if (type === "scene" && field === "actorId") continue;
        const incomplete = { ...examples[type] };
        delete incomplete[field];
        expect(WorldEventSchema.safeParse(incomplete).success, `${type} without ${field}`).toBe(
          false,
        );
      }
    }
  });

  it("never gives a scene an actor", () => {
    expect(WorldEventSchema.safeParse({ ...examples.scene, actorId: "npc:mara" }).success).toBe(
      false,
    );
  });

  it("rejects unknown types, bad ids and times, and extra fields", () => {
    expect(WorldEventSchema.safeParse({ ...examples.said, type: "shouted" }).success).toBe(false);
    expect(WorldEventSchema.safeParse({ ...examples.said, id: "mem:1" }).success).toBe(false);
    expect(WorldEventSchema.safeParse({ ...examples.said, actorId: "mara" }).success).toBe(false);
    expect(WorldEventSchema.safeParse({ ...examples.said, locationId: "obj:x" }).success).toBe(
      false,
    );
    expect(
      WorldEventSchema.safeParse({ ...examples.said, time: { day: 0, minute: 0 } }).success,
    ).toBe(false);
    expect(
      WorldEventSchema.safeParse({ ...examples.said, time: { day: 1, minute: 1440 } }).success,
    ).toBe(false);
    expect(WorldEventSchema.safeParse({ ...examples.said, extra: true }).success).toBe(false);
    expect(WorldEventSchema.safeParse({ ...examples.said, text: "" }).success).toBe(false);
  });

  it("only lets properties from the closed vocabulary change", () => {
    const changed = examples.property_changed;
    expect(WorldEventSchema.safeParse({ ...changed, property: "shiny" }).success).toBe(false);
    expect(WorldEventSchema.safeParse({ ...changed, from: null, to: 3 }).success).toBe(true);
  });

  it("allows the player as an actor and an unaddressed line of speech", () => {
    expect(
      WorldEventSchema.safeParse({ ...examples.said, actorId: "player", toId: null }).success,
    ).toBe(true);
  });
});

describe("WorldEvent", () => {
  it("is an exhaustive union: a switch with a never check handles every type", () => {
    for (const type of EVENT_TYPES) {
      const event = WorldEventSchema.parse(examples[type]);
      expect(describeEvent(event)).toEqual(expect.any(String));
    }
  });

  it("narrows by type", () => {
    const event = WorldEventSchema.parse(examples.said);
    if (event.type === "said") expectTypeOf(event.text).toEqualTypeOf<string>();
    expectTypeOf<WorldEvent["id"]>().toEqualTypeOf<EventId>();
  });

  it("has a NewEvent form without the id that keeps each variant's fields", () => {
    const draft: NewEvent = {
      type: "waited",
      time: { day: 1, minute: 5 },
      actorId: PLAYER,
      locationId: locationId("loc:square"),
      minutes: 5,
      activity: "waiting",
    };
    expect(draft.type).toBe("waited");
    // @ts-expect-error a draft has no id; the event log assigns it
    const withId: NewEvent = { ...draft, id: eventId("evt:1") };
    expect(withId).toBeDefined();
    expectTypeOf<NewEvent<Extract<WorldEvent, { type: "said" }>>>().toHaveProperty("text");
  });
});

describe("thought events", () => {
  it("may carry the intent and how each planned step fared", () => {
    const decided = {
      ...examples.thought,
      intent: "bake bread",
      steps: [
        { text: "walk to The Tavern", ok: true },
        { text: "pick up the candle", ok: false, reason: "The candle isn't here." },
      ],
    };
    expect(WorldEventSchema.safeParse(decided).data).toEqual(decided);
  });

  it("rejects an empty intent, a step with no text, or an unknown step field", () => {
    expect(WorldEventSchema.safeParse({ ...examples.thought, intent: "" }).success).toBe(false);
    expect(
      WorldEventSchema.safeParse({ ...examples.thought, steps: [{ text: "", ok: true }] }).success,
    ).toBe(false);
    expect(
      WorldEventSchema.safeParse({ ...examples.thought, steps: [{ text: "x", ok: true, why: 1 }] })
        .success,
    ).toBe(false);
  });

  it("lets action_rejected carry a memorable flag, which must be true or false if present", () => {
    const rejected = examples.action_rejected;
    expect(WorldEventSchema.safeParse(rejected).success).toBe(true);
    const unmarked = { ...rejected };
    delete unmarked["memorable"];
    expect(WorldEventSchema.safeParse(unmarked).success).toBe(true);
    expect(WorldEventSchema.safeParse({ ...rejected, memorable: "yes" }).success).toBe(false);
  });

  it("needs ok on think_finished", () => {
    const withoutOk = { ...examples.think_finished };
    delete withoutOk.ok;
    expect(WorldEventSchema.safeParse(withoutOk).success).toBe(false);
  });
});
