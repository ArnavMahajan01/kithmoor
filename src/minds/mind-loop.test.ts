import { describe, expect, it } from "vitest";
import { brainError } from "@brain/errors";
import { createMockBrain, mockFailure } from "@brain/adapters/mock";
import type { Brain, ThinkRequest, ThinkResult } from "@brain/types";
import { ok } from "@shared/result";
import { checkInvariants } from "@sim/invariants";
import { tick } from "@sim/scheduler";
import { dueThinkers } from "@sim/scheduler";
import { eventsAfter } from "@sim/event-log";
import {
  answerByName,
  cast,
  CHAPEL,
  decision,
  elda,
  mara,
  recording,
  tom,
  world,
} from "./test-support";
import { runMindStep } from "./mind-loop";
import type { Decision } from "./decide/schema";

const answers = {
  Mara: decision({ thought: "Open up.", intent: "open the chapel", say: "Good morning." }),
  Tom: decision({
    thought: "Fish are biting.",
    intent: "go fishing",
    plan: [{ type: "wait", minutes: 60, activity: "fishing" }],
  }),
  Elda: decision({
    thought: "Fire first.",
    intent: "light the fire",
    plan: [{ type: "wait", minutes: 30, activity: "baking" }],
  }),
};

/** A brain whose answers arrive in the order given by `finishOrder` (names), not the order they were asked. */
function outOfOrderBrain(finishOrder: string[]): Brain {
  const waiting = new Map<string, () => void>();
  let asked = 0;
  return {
    think: <T>(request: ThinkRequest<T>) => {
      const name = /You are (\w+), a villager/.exec(request.system)?.[1] ?? "?";
      asked += 1;
      return new Promise<ThinkResult<T>>((resolve) => {
        waiting.set(name, () =>
          resolve(
            ok({
              value: answers[name as keyof typeof answers] as unknown as T,
              raw: "",
              latencyMs: 1,
              tokens: { prompt: 0, completion: 0 },
              model: "test",
              attempts: 1,
            }),
          ),
        );
        // Once every question is out, answer them in the chosen order.
        if (asked === finishOrder.length) {
          setTimeout(() => {
            for (const who of finishOrder) waiting.get(who)?.();
          }, 0);
        }
      });
    },
  };
}

describe("runMindStep", () => {
  it("gives every due villager one decision and applies them", async () => {
    const brain = recording(createMockBrain(answerByName(answers)));
    const next = await runMindStep(world(), brain, { cast });
    expect(brain.requests).toHaveLength(3);
    expect(next.npcs[mara]).toMatchObject({
      currentIntent: "open the chapel",
      lastThought: "Open up.",
    });
    expect(next.npcs[tom]).toMatchObject({ currentIntent: "go fishing" });
    expect(next.npcs[elda]).toMatchObject({ currentIntent: "light the fire" });
    expect(checkInvariants(next)).toEqual([]);
  });

  it("asks only villagers who are due", async () => {
    const w = world();
    const notDue = {
      ...w,
      npcs: { ...w.npcs, [tom]: { ...w.npcs[tom]!, nextThinkAt: { day: 1, minute: 9 * 60 } } },
    };
    const brain = recording(createMockBrain(answerByName(answers)));
    const next = await runMindStep(notDue, brain, { cast });
    expect(brain.requests).toHaveLength(2);
    expect(next.npcs[tom]?.currentIntent).toBeNull();
  });

  it("changes nothing when nobody is due", async () => {
    const w = world();
    const later = { ...w, time: { day: 1, minute: 5 * 60 } };
    const quiet = {
      ...later,
      npcs: Object.fromEntries(
        Object.entries(w.npcs).map(([id, npc]) => [
          id,
          { ...npc, nextThinkAt: { day: 1, minute: 9 * 60 } },
        ]),
      ),
    } as typeof w;
    const brain = recording(createMockBrain(answerByName(answers)));
    expect(await runMindStep(quiet, brain, { cast })).toBe(quiet);
    expect(brain.requests).toHaveLength(0);
  });

  it("keeps explicit priority overrides and classifies the distant starter cottages as far", async () => {
    const byDefault = recording(createMockBrain(answerByName(answers)));
    await runMindStep(world(), byDefault, { cast });
    expect(new Set(byDefault.requests.map((r) => r.priority))).toEqual(new Set(["far"]));

    const near = recording(createMockBrain(answerByName(answers)));
    await runMindStep(world(), near, { cast, priority: "near" });
    expect(new Set(near.requests.map((r) => r.priority))).toEqual(new Set(["near"]));
  });

  it("does not change the world it was given", async () => {
    const w = world();
    const copy = structuredClone(w);
    await runMindStep(w, createMockBrain(answerByName(answers)), { cast });
    expect(w).toEqual(copy);
  });

  describe("thinking while the model works", () => {
    it("marks every due villager as thinking before any answer is back, with think_started events", async () => {
      let during: ReturnType<typeof world> | undefined;
      await runMindStep(world(), createMockBrain(answerByName(answers)), {
        cast,
        onThinking: (w) => {
          during = w;
        },
      });
      expect(during).toBeDefined();
      for (const id of [mara, tom, elda]) {
        expect(during?.npcs[id]).toMatchObject({ thinking: true, thinkingSince: world().time });
      }
      expect(during?.events.map((e) => e.type)).toEqual([
        "think_started",
        "think_started",
        "think_started",
      ]);
      expect(dueThinkers(during ?? world())).toEqual([]); // nobody is scheduled twice
    });

    it("clears the mark when the answers are applied, with think_finished events", async () => {
      const next = await runMindStep(world(), createMockBrain(answerByName(answers)), { cast });
      for (const id of [mara, tom, elda]) {
        expect(next.npcs[id]).toMatchObject({ thinking: false, thinkingSince: null });
      }
      const finished = next.events.filter((e) => e.type === "think_finished");
      expect(finished).toHaveLength(3);
      expect(finished.every((e) => e.type === "think_finished" && e.ok)).toBe(true);
    });

    it("shows the events in the transcript text", async () => {
      const next = await runMindStep(world(), createMockBrain(answerByName(answers)), { cast });
      expect(next.events.map((e) => e.type)).toContain("think_started");
    });
  });

  describe("order", () => {
    it("applies answers in villager id order even when they come back out of order", async () => {
      const next = await runMindStep(
        world(),
        outOfOrderBrain(["tom", "mara", "elda"].map((n) => n[0]!.toUpperCase() + n.slice(1))),
        { cast },
      );
      const thoughts = next.events.filter((e) => e.type === "thought").map((e) => e.actorId);
      expect(thoughts).toEqual([elda, mara, tom]);
    });

    it("gives the same world however the calls happen to finish", async () => {
      const orders = [
        ["Mara", "Tom", "Elda"],
        ["Elda", "Mara", "Tom"],
        ["Tom", "Elda", "Mara"],
      ];
      const worlds = await Promise.all(
        orders.map((order) => runMindStep(world(), outOfOrderBrain(order), { cast })),
      );
      expect(worlds[1]).toEqual(worlds[0]);
      expect(worlds[2]).toEqual(worlds[0]);
    });

    it("gives the same world for the same answers every time", async () => {
      const a = await runMindStep(world(), createMockBrain(answerByName(answers)), { cast });
      const b = await runMindStep(world(), createMockBrain(answerByName(answers)), { cast });
      expect(a).toEqual(b);
    });
  });

  describe("speech", () => {
    it("marks what each villager heard as heard, so it is not heard again", async () => {
      const w = world();
      let setup = {
        ...w,
        npcs: {
          ...w.npcs,
          [mara]: { ...w.npcs[mara]!, location: CHAPEL },
          [tom]: { ...w.npcs[tom]!, location: CHAPEL },
        },
      };
      setup = {
        ...setup,
        events: [
          {
            id: "evt:1" as never,
            type: "said",
            time: w.time,
            actorId: tom,
            locationId: CHAPEL,
            text: "Is it open?",
            toId: null,
          },
        ],
        counters: { ...setup.counters, evt: 1 },
      };
      const brain = recording(createMockBrain(answerByName(answers)));
      const next = await runMindStep(setup, brain, { cast });
      const maraPrompt =
        brain.requests.find((r) => r.system.includes("You are Mara"))?.messages[0]?.content ?? "";
      expect(maraPrompt).toContain('Tom said "Is it open?"');
      expect(next.npcs[mara]!.heardUpTo).toBeGreaterThanOrEqual(1);
    });
  });

  describe("when the model fails", () => {
    it("falls back for the villager who got no answer, and still handles the others", async () => {
      const partial = { Mara: answers.Mara, Tom: undefined, Elda: answers.Elda } as Record<
        string,
        Decision | undefined
      >;
      const next = await runMindStep(world(), createMockBrain(answerByName(partial)), { cast });
      expect(next.npcs[tom]).toMatchObject({ fallbacks: 1, thinking: false });
      expect(next.npcs[tom]?.plan).toEqual([{ type: "wait", minutes: 20, activity: "fishing" }]);
      expect(next.npcs[mara]).toMatchObject({ fallbacks: 0, currentIntent: "open the chapel" });
      const finished = next.events.filter((e) => e.type === "think_finished");
      expect(finished.map((e) => e.type === "think_finished" && e.ok)).toEqual([true, true, false]);
    });

    it("keeps the sim running when every call fails", async () => {
      let w = world();
      const brain = createMockBrain({});
      for (let i = 0; i < 24; i += 1) {
        w = await runMindStep(w, brain, { cast });
        for (let m = 0; m < 30; m += 5) w = tick(w, 5);
        expect(checkInvariants(w)).toEqual([]);
      }
      expect(w.time.day * 1440 + w.time.minute).toBeGreaterThan(1440 + 6 * 60 + 11 * 60);
      expect(w.npcs[mara]!.fallbacks).toBeGreaterThan(5);
      expect(Object.values(w.npcs).every((npc) => !npc.thinking)).toBe(true);
    });

    it("has most villagers asleep at night when every call fails", async () => {
      let w = { ...world(), time: { day: 1, minute: 21 * 60 + 30 } };
      const brain = createMockBrain({});
      w = await runMindStep(w, brain, { cast });
      w = tick(w, 5);
      // Everyone starts the night at home, so every villager goes to sleep.
      expect(Object.values(w.npcs).map((npc) => npc.activity)).toEqual([
        "sleeping",
        "sleeping",
        "sleeping",
      ]);
      expect(eventsAfter(w, 0).filter((e) => e.type === "waited")).toHaveLength(3);
    });
  });
});

it("does not invent fallback actions when a decision is budget-deferred", async () => {
  const brain = createMockBrain(() => mockFailure(brainError("deferred", "Try next hour")));
  const initial = world();
  const after = await runMindStep(initial, brain, { cast });
  expect(Object.values(after.npcs).every((npc) => !npc.thinking)).toBe(true);
  expect(
    after.events.filter((event) => event.type === "thought" || event.type === "waited"),
  ).toEqual([]);
});
