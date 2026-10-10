import { describe, expect, it } from "vitest";
import { locationId, objectId } from "@shared/ids";
import { checkInvariants } from "@sim/invariants";
import type { WorldState } from "@sim/world";
import { AFTER_JUDGED_REASON, applyDecision, type RefereeAnswer } from "../decide/apply";
import { cast, decision, mara, moveNpc, world } from "../test-support";
import { applyVerdict, CANT_MANAGE_MESSAGE, verdictActions, type IgnoredChange } from "./apply";
import type { RefereeRequest } from "./request";
import type { RefereeVerdict } from "./schema";

const tavern = locationId("loc:tavern");
const basket = objectId("obj:basket");
const lantern = objectId("obj:lantern");
const rope = objectId("obj:rope");
const key = objectId("obj:chapel-key");

const request: RefereeRequest = {
  intent: "soak the basket in the trough",
  step: { type: "use", object: "basket", on: "trough" },
  problem: "Nothing happens.",
};

const yes = (overrides: Partial<RefereeVerdict> = {}): RefereeVerdict => ({
  possible: true,
  reason: "The basket can be dunked.",
  steps: [],
  propertyChanges: [],
  narration: "",
  ...overrides,
});
const no = (reason = "People cannot fly."): RefereeVerdict => ({
  possible: false,
  reason,
  steps: [],
  propertyChanges: [],
  narration: "",
});
const wetBasket = { object: "basket", property: "wet", value: true } as const;

/** Mara is at the tavern, where the basket, lantern, ale mug, and knife are. */
const atTavern = (): WorldState => moveNpc(world(), mara, tavern);
const eventTypes = (w: WorldState, from: number) => w.events.slice(from).map((e) => e.type);

describe("applyVerdict", () => {
  it("narrates, then changes the property with the referee as the source", () => {
    const w = atTavern();
    const { world: next, ignored } = applyVerdict(
      w,
      mara,
      yes({ narration: "The basket sinks and comes up dripping.", propertyChanges: [wetBasket] }),
      request,
      cast,
    );
    const added = next.events.slice(w.events.length);
    expect(added.map((e) => e.type)).toEqual(["narrated", "property_changed"]);
    expect(added[0]).toMatchObject({
      text: "The basket sinks and comes up dripping.",
      actorId: mara,
      locationId: tavern,
    });
    expect(added[1]).toMatchObject({
      objectId: basket,
      property: "wet",
      from: null,
      to: true,
      source: "referee",
    });
    expect(next.objects[basket]?.properties.wet).toBe(true);
    expect(ignored).toEqual([]);
    expect(checkInvariants(next)).toEqual([]);
  });

  it("leaves out the narration line when there is none", () => {
    const w = atTavern();
    const { world: next } = applyVerdict(
      w,
      mara,
      yes({ propertyChanges: [wetBasket] }),
      request,
      cast,
    );
    expect(eventTypes(next, w.events.length)).toEqual(["property_changed"]);
  });

  it("changes something the villager carries, wherever they are", () => {
    // Mara starts out holding the chapel key and is at home.
    const w = world();
    const { world: next, ignored } = applyVerdict(
      w,
      mara,
      yes({ propertyChanges: [{ object: "chapel key", property: "broken", value: true }] }),
      request,
      cast,
    );
    expect(next.objects[key]?.properties.broken).toBe(true);
    expect(ignored).toEqual([]);
  });

  it("ignores a change to a thing that is somewhere else, and reports it", () => {
    const w = atTavern();
    const farAway = { object: "rope", property: "wet", value: true } as const;
    const { world: next, ignored } = applyVerdict(
      w,
      mara,
      yes({ propertyChanges: [farAway, wetBasket] }),
      request,
      cast,
    );
    expect(next.objects[rope]).toEqual(w.objects[rope]);
    expect(next.objects[basket]?.properties.wet).toBe(true);
    expect(ignored).toEqual([{ change: farAway, why: '"rope" is not here or carried' }]);
  });

  it("ignores a change to a thing that does not exist, and reports it", () => {
    const ghost = { object: "unicorn", property: "wet", value: true } as const;
    const w = atTavern();
    const { world: next, ignored } = applyVerdict(
      w,
      mara,
      yes({ propertyChanges: [ghost] }),
      request,
      cast,
    );
    expect(next.events).toEqual(w.events);
    expect(ignored).toEqual([{ change: ghost, why: 'nothing called "unicorn"' }]);
  });

  it("ignores a value of the wrong kind for the property", () => {
    const wrong = { object: "basket", property: "wet", value: 3 } as const;
    const { ignored, world: next } = applyVerdict(
      atTavern(),
      mara,
      yes({ propertyChanges: [wrong] }),
      request,
      cast,
    );
    expect(ignored).toEqual([{ change: wrong, why: "wet cannot be 3" }]);
    expect(next.objects[basket]?.properties.wet).toBeUndefined();
  });

  it("makes no event for a change that changes nothing", () => {
    const w = atTavern();
    const once = applyVerdict(w, mara, yes({ propertyChanges: [wetBasket] }), request, cast).world;
    const twice = applyVerdict(once, mara, yes({ propertyChanges: [wetBasket] }), request, cast);
    expect(twice.world.events).toEqual(once.events);
    const unlit = { object: "lantern", property: "lit", value: false } as const;
    expect(w.objects[lantern]?.properties.lit).toBe(false);
    expect(
      applyVerdict(w, mara, yes({ propertyChanges: [unlit] }), request, cast).world.events,
    ).toEqual(w.events);
  });

  it("turns a no into an action_rejected event with the referee's reason, and changes nothing else", () => {
    const w = atTavern();
    const { world: next } = applyVerdict(
      w,
      mara,
      { ...no("The basket is far too light to sink."), propertyChanges: [wetBasket] },
      request,
      cast,
    );
    expect(next.events.slice(w.events.length)).toMatchObject([
      {
        type: "action_rejected",
        actorId: mara,
        action: "use",
        reason: "The basket is far too light to sink.",
        memorable: true,
      },
    ]);
    expect({ ...next, events: [], counters: w.counters }).toEqual({ ...w, events: [] });
  });

  it("treats no verdict as 'you can't quite manage that'", () => {
    const w = atTavern();
    const { world: next } = applyVerdict(w, mara, null, request, cast);
    expect(next.events.at(-1)).toMatchObject({
      type: "action_rejected",
      action: "use",
      reason: CANT_MANAGE_MESSAGE,
      memorable: true,
    });
    expect(CANT_MANAGE_MESSAGE).toBe("You can't quite manage that.");
  });

  it("never creates, deletes, or moves anything", () => {
    const w = atTavern();
    const { world: next } = applyVerdict(
      w,
      mara,
      yes({
        narration: "Splash.",
        propertyChanges: [wetBasket, { object: "lantern", property: "lit", value: true }],
      }),
      request,
      cast,
    );
    expect(Object.keys(next.objects)).toEqual(Object.keys(w.objects));
    expect(next.placements).toEqual(w.placements);
    expect(next.npcs).toEqual(w.npcs);
    expect(next.player).toEqual(w.player);
  });

  it("does not change the world it is given", () => {
    const w = atTavern();
    const copy = structuredClone(w);
    applyVerdict(w, mara, yes({ propertyChanges: [wetBasket] }), request, cast);
    expect(w).toEqual(copy);
  });

  it("throws for a villager who is not in the world", () => {
    expect(() => applyVerdict(world(), "npc:nobody" as typeof mara, no(), request, cast)).toThrow(
      RangeError,
    );
  });
});

describe("verdictActions", () => {
  it("maps and pre-checks the steps, as if they came after the steps already kept", () => {
    const steps = [
      { type: "move_to", place: "the chapel" },
      { type: "pick_up", object: "candle" },
    ] as const;
    const actions = verdictActions(world(), mara, [], yes({ steps: [...steps] }), cast);
    expect(actions).toEqual([
      { type: "move_to", to: locationId("loc:chapel") },
      { type: "pick_up", objectId: objectId("obj:candle") },
    ]);

    // After already walking to the chapel, walking there again is refused, so nothing is added.
    const before = [{ type: "move_to", to: locationId("loc:chapel") }] as const;
    expect(verdictActions(world(), mara, before, yes({ steps: [steps[0]] }), cast)).toEqual([]);
  });

  it("keeps only the part of the steps that works", () => {
    const steps = [
      { type: "move_to", place: "the chapel" },
      { type: "move_to", place: "the moon" },
      { type: "wait", minutes: 5 },
    ] as const;
    const actions = verdictActions(world(), mara, [], yes({ steps: [...steps] }), cast);
    expect(actions).toHaveLength(1);
  });

  it("adds nothing for a no, and respects the room left in a plan of five", () => {
    const wait = { type: "wait", minutes: 5 } as const;
    expect(verdictActions(world(), mara, [], { ...no(), steps: [wait] }, cast)).toEqual([]);
    const four = Array.from({ length: 4 }, () => ({ type: "wait", minutes: 5 }) as const);
    expect(verdictActions(world(), mara, four, yes({ steps: [wait, wait] }), cast)).toHaveLength(1);
    expect(verdictActions(world(), mara, four, yes({ steps: [wait] }), cast, 1)).toEqual([]);
  });
});

describe("applyDecision with the referee's answer", () => {
  const flying = decision({
    thought: "I could see everything from above.",
    intent: "fly over the chapel",
    plan: [
      { type: "move_to", place: "the chapel" },
      { type: "move_to", place: "above the chapel" },
      { type: "wait", minutes: 10 },
    ],
  });
  const answer = (verdict: RefereeVerdict | null): RefereeAnswer => ({ verdict });
  const thought = (w: WorldState) => {
    const event = w.events.find((e) => e.type === "thought");
    if (event?.type !== "thought") throw new Error("no thought");
    return event;
  };

  it("without an answer, the unknown step is just a ✗ and the rest is skipped", () => {
    const next = applyDecision(world(), mara, flying, cast);
    expect(next.npcs[mara]?.plan).toEqual([{ type: "move_to", to: locationId("loc:chapel") }]);
    expect(thought(next).steps?.map((s) => s.ok)).toEqual([true, false, false]);
    expect(next.events.map((e) => e.type)).not.toContain("action_rejected");
  });

  it("a yes adds its steps after the kept ones, records what happened, and skips the later steps", () => {
    const verdict = yes({
      reason: "A person can climb the bell tower.",
      steps: [{ type: "wait", minutes: 15, activity: "climbing the bell tower" }],
      narration: "Mara climbs the bell tower.",
    });
    const next = applyDecision(world(), mara, flying, cast, { referee: answer(verdict) });
    expect(next.npcs[mara]?.plan).toEqual([
      { type: "move_to", to: locationId("loc:chapel") },
      { type: "wait", minutes: 15, activity: "climbing the bell tower" },
    ]);
    expect(thought(next).steps).toEqual([
      { text: "walk to the chapel", ok: true },
      {
        text: "walk to above the chapel",
        ok: true,
        reason: "judged possible: A person can climb the bell tower.",
      },
      { text: "wait 10 minutes", ok: false, reason: AFTER_JUDGED_REASON },
    ]);
    expect(next.events.map((e) => e.type).slice(-2)).toEqual(["thought", "narrated"]);
    expect(checkInvariants(next)).toEqual([]);
  });

  it("a no keeps the steps before it, says why in the transcript, and records the refusal", () => {
    const next = applyDecision(world(), mara, flying, cast, { referee: answer(no()) });
    expect(next.npcs[mara]?.plan).toEqual([{ type: "move_to", to: locationId("loc:chapel") }]);
    expect(thought(next).steps?.[1]).toEqual({
      text: "walk to above the chapel",
      ok: false,
      reason: "People cannot fly.",
    });
    expect(next.events.at(-1)).toMatchObject({
      type: "action_rejected",
      action: "move_to",
      reason: "People cannot fly.",
    });
  });

  it("no answer (over budget, or the referee failed) is 'you can't quite manage that'", () => {
    const next = applyDecision(world(), mara, flying, cast, { referee: answer(null) });
    expect(thought(next).steps?.[1]).toEqual({
      text: "walk to above the chapel",
      ok: false,
      reason: CANT_MANAGE_MESSAGE,
    });
    expect(next.events.at(-1)).toMatchObject({
      type: "action_rejected",
      reason: CANT_MANAGE_MESSAGE,
    });
  });

  it("an answer is ignored when the plan has nothing for the referee", () => {
    const plain = decision({
      intent: "go to church",
      plan: [{ type: "move_to", place: "the chapel" }],
    });
    const withAnswer = applyDecision(world(), mara, plain, cast, { referee: answer(yes()) });
    expect(withAnswer).toEqual(applyDecision(world(), mara, plain, cast));
  });

  it("applies property changes that are in reach and reports the ones that are not", () => {
    const ignored: IgnoredChange[] = [];
    const soak = decision({
      intent: "soak the basket",
      plan: [{ type: "use", object: "basket", on: "trough" }],
    });
    const verdict = yes({
      propertyChanges: [wetBasket, { object: "rope", property: "wet", value: true }],
    });
    const next = applyDecision(atTavern(), mara, soak, cast, {
      referee: answer(verdict),
      onIgnored: (change) => ignored.push(change),
    });
    expect(next.objects[basket]?.properties.wet).toBe(true);
    expect(next.objects[rope]?.properties.wet).toBeUndefined();
    expect(ignored.map((i) => i.why)).toEqual(['"rope" is not here or carried']);
  });

  it("a say takes a place in the plan, so fewer of the referee's steps fit", () => {
    const talky = decision({
      say: "Watch this!",
      intent: "fly",
      plan: [
        { type: "move_to", place: "the chapel" },
        { type: "move_to", place: "above the chapel" },
      ],
    });
    const verdict = yes({
      steps: Array.from({ length: 3 }, () => ({ type: "wait", minutes: 5 }) as const),
    });
    const next = applyDecision(world(), mara, talky, cast, { referee: answer(verdict) });
    expect(next.npcs[mara]?.plan.map((a) => a.type)).toEqual([
      "say",
      "move_to",
      "wait",
      "wait",
      "wait",
    ]);
  });
});
