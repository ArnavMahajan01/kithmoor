import { describe, expect, it } from "vitest";
import { locationId, objectId } from "@shared/ids";
import { checkInvariants } from "@sim/invariants";
import { eventsAfter } from "@sim/event-log";
import { MAX_PLAN_STEPS } from "@sim/actions/plan-state";
import { advanceTime } from "@sim/clock";
import { tick } from "@sim/scheduler";
import { THINK_SCHEDULE } from "@sim/think-schedule";
import { cast, decision, elda, mara, tom, world } from "../test-support";
import { applyDecision, NO_ROOM_REASON, SKIPPED_REASON } from "./apply";
import type { ProposedStep } from "./schema";

const chapel = locationId("loc:chapel");
const candle = objectId("obj:candle");

const thoughtOf = (w: ReturnType<typeof world>) => {
  const event = w.events.find((e) => e.type === "thought");
  if (event?.type !== "thought") throw new Error("no thought event");
  return event;
};

describe("applyDecision: what the villager now thinks", () => {
  it("stores the last thought and the current intent, and remembers the intent", () => {
    const next = applyDecision(
      world(),
      mara,
      decision({ thought: "  A quiet morning. ", intent: " open up " }),
      cast,
    );
    expect(next.npcs[mara]).toMatchObject({
      lastThought: "A quiet morning.",
      currentIntent: "open up",
      recentIntents: ["open up"],
    });
  });

  it("emits a thought event for the villager, at their place and the current time", () => {
    const w = world();
    const event = thoughtOf(
      applyDecision(w, mara, decision({ thought: "Hm.", intent: "wait" }), cast),
    );
    expect(event).toMatchObject({
      type: "thought",
      actorId: mara,
      locationId: locationId("loc:cottage-mara"),
      time: w.time,
      text: "Hm.",
      intent: "wait",
      steps: [],
    });
  });

  it("leaves everyone else alone", () => {
    const w = world();
    const next = applyDecision(w, mara, decision({ plan: [{ type: "wait", minutes: 10 }] }), cast);
    expect(next.npcs[tom]).toBe(w.npcs[tom]);
    expect(next.npcs[elda]).toBe(w.npcs[elda]);
  });

  it("keeps the world sound and does not change the world it was given", () => {
    const w = world();
    const copy = structuredClone(w);
    const next = applyDecision(
      w,
      mara,
      decision({
        say: "Morning.",
        plan: [
          { type: "move_to", place: "chapel" },
          { type: "pick_up", object: "candle" },
        ],
      }),
      cast,
    );
    expect(w).toEqual(copy);
    expect(checkInvariants(next)).toEqual([]);
  });
});

describe("applyDecision: the plan", () => {
  it("sets the whole plan when every step maps and passes the pre-check", () => {
    const steps: ProposedStep[] = [
      { type: "move_to", place: "the chapel" },
      { type: "pick_up", object: "candle" },
      { type: "wait", minutes: 20, activity: "praying" },
    ];
    const next = applyDecision(world(), mara, decision({ plan: steps }), cast);
    expect(next.npcs[mara]?.plan).toEqual([
      { type: "move_to", to: chapel },
      { type: "pick_up", objectId: candle },
      { type: "wait", minutes: 20, activity: "praying" },
    ]);
    expect(thoughtOf(next).steps).toEqual([
      { text: "walk to the chapel", ok: true },
      { text: "pick up candle", ok: true },
      { text: "wait 20 minutes, praying", ok: true },
    ]);
  });

  it("keeps only the valid prefix and records why the rest was dropped (unmapped steps are ignored)", () => {
    const next = applyDecision(
      world(),
      mara,
      decision({
        plan: [
          { type: "move_to", place: "chapel" },
          { type: "pick_up", object: "sword" },
          { type: "wait", minutes: 10 },
        ],
      }),
      cast,
    );
    expect(next.npcs[mara]?.plan).toEqual([{ type: "move_to", to: chapel }]);
    expect(thoughtOf(next).steps).toEqual([
      { text: "walk to chapel", ok: true },
      { text: "pick up sword", ok: false, reason: 'nothing called "sword"' },
      { text: "wait 10 minutes", ok: false, reason: SKIPPED_REASON },
    ]);
  });

  it("cuts the plan at a step the world would refuse, with the world's own words", () => {
    const next = applyDecision(
      world(),
      mara,
      decision({
        plan: [
          { type: "pick_up", object: "rope" },
          { type: "wait", minutes: 10 },
        ],
      }),
      cast,
    );
    expect(next.npcs[mara]?.plan).toEqual([]);
    expect(thoughtOf(next).steps).toEqual([
      { text: "pick up rope", ok: false, reason: "The rope isn't here." },
      { text: "wait 10 minutes", ok: false, reason: SKIPPED_REASON },
    ]);
  });

  it("puts a say first, and its said event appears on the next advance of the clock", () => {
    const w = applyDecision(
      world(),
      mara,
      decision({ say: "Good morning, all.", plan: [{ type: "wait", minutes: 10 }] }),
      cast,
    );
    expect(w.npcs[mara]?.plan).toEqual([
      { type: "say", text: "Good morning, all." },
      { type: "wait", minutes: 10 },
    ]);
    expect(w.events.some((e) => e.type === "said")).toBe(false);

    const marker = w.counters.evt ?? 0;
    const later = tick(w, 1);
    const said = eventsAfter(later, marker).find((e) => e.type === "said");
    expect(said).toMatchObject({
      type: "said",
      actorId: mara,
      text: "Good morning, all.",
      toId: null,
    });
  });

  it("makes a said event even when the plan is empty", () => {
    const w = applyDecision(world(), mara, decision({ say: "Hello?" }), cast);
    const later = tick(w, 1);
    expect(later.events.some((e) => e.type === "said")).toBe(true);
  });

  it("ignores a say that is blank", () => {
    for (const say of [null, "", "   "]) {
      expect(applyDecision(world(), mara, decision({ say }), cast).npcs[mara]?.plan).toEqual([]);
    }
  });

  it("holds five steps in all, so a say leaves room for four", () => {
    const five: ProposedStep[] = Array.from({ length: MAX_PLAN_STEPS }, (_, i) => ({
      type: "wait",
      minutes: 10 + i,
    }));
    const silent = applyDecision(world(), mara, decision({ plan: five }), cast);
    expect(silent.npcs[mara]?.plan).toHaveLength(5);

    const speaking = applyDecision(world(), mara, decision({ say: "Hi", plan: five }), cast);
    expect(speaking.npcs[mara]?.plan).toHaveLength(5);
    const steps = thoughtOf(speaking).steps ?? [];
    expect(steps.map((s) => s.ok)).toEqual([true, true, true, true, false]);
    expect(steps[4]?.reason).toBe(NO_ROOM_REASON);
    expect(checkInvariants(speaking)).toEqual([]);
  });
});

describe("applyDecision: when to think next", () => {
  it("thinks again after the usual gap when nothing was planned or said", () => {
    const w = world();
    const next = applyDecision(w, mara, decision(), cast);
    expect(next.npcs[mara]?.nextThinkAt).toEqual(
      advanceTime(w.time, THINK_SCHEDULE.gapMinutes.thought),
    );
  });

  it("leaves it to the plan to schedule the next think when there is one", () => {
    const w = world();
    const next = applyDecision(w, mara, decision({ plan: [{ type: "wait", minutes: 10 }] }), cast);
    expect(next.npcs[mara]?.nextThinkAt).toEqual(w.npcs[mara]?.nextThinkAt);
  });

  it("is not due again while the plan runs, and is due when it ends", () => {
    let w = applyDecision(world(), mara, decision({ plan: [{ type: "wait", minutes: 10 }] }), cast);
    w = tick(w, 1);
    expect(w.npcs[mara]?.plan).toEqual([]);
    w = tick(w, 20);
    expect(w.npcs[mara]?.nextThinkAt).toBeDefined();
    expect(checkInvariants(w)).toEqual([]);
  });
});

describe("applyDecision: remembering intents", () => {
  it("keeps the last three", () => {
    let w = world();
    for (const intent of ["a", "b", "c", "d"])
      w = applyDecision(w, mara, decision({ intent }), cast);
    expect(w.npcs[mara]?.recentIntents).toEqual(["b", "c", "d"]);
  });
});
