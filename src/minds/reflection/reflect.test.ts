import { describe, expect, it } from "vitest";
import { createMockBrain, mockFailure } from "@brain/adapters/mock";
import { brainError } from "@brain/errors";
import { PLAYER } from "@sim/actors";
import { pinGoals } from "@sim/goals";
import { checkInvariants } from "@sim/invariants";
import { queueDueReflections } from "@sim/memory/reflection-jobs";
import { memoriesOf } from "@sim/memory/store";
import { relationshipOf } from "@sim/relationships";
import type { WorldState } from "@sim/world";
import { decide } from "../decide/decide";
import { remembering } from "../memory/test-support";
import { captureLogger, cast, elda, mara, QUIET, recording, tom, world } from "../test-support";
import {
  applyReflection,
  dayMemories,
  reflect,
  REFLECTION_PURPOSES,
  runReflections,
  runBackgroundWork,
  type ReflectionOutcome,
} from "./reflect";

/** Day 1, 23:00: everyone due to reflect; Mara remembers a few things from today. */
function night(): WorldState {
  let w: WorldState = { ...world(), time: { day: 1, minute: 23 * 60 } };
  w = remembering(w, mara, [
    ["You picked up the chapel key.", { day: 1, minute: 400 }],
    ["Tom waited 20 minutes, fishing.", { day: 1, minute: 700 }, { count: 4 }],
    ['The newcomer said to you: "Who keeps the keys?"', { day: 1, minute: 900 }, { importance: 7 }],
  ]);
  return queueDueReflections(w);
}

const QUESTIONS = {
  questions: ["Why does the newcomer care about the keys?", "Is Tom watching the chapel?"],
};
const INSIGHTS = {
  insights: [
    {
      text: "Tom keeps a close eye on the chapel and the relic.",
      about: ["Tom", "the relic", "the moon"],
    },
  ],
  relationshipChanges: [
    { person: "Tom", trust: -5, affection: 1, note: "Watches the chapel too closely." },
    { person: "the fisherman", trust: -1 },
    { person: "Bob", trust: 1 },
  ],
};
const PLAN = {
  goals: ["Keep an eye on Tom", "Open the chapel and tend its candles"],
  opinionOfPlayer: "Polite, but asks about the keys.",
};

const script = () =>
  createMockBrain({
    [REFLECTION_PURPOSES.questions]: [QUESTIONS],
    [REFLECTION_PURPOSES.insights]: [INSIGHTS],
    [REFLECTION_PURPOSES.planDay]: [PLAN],
  });

describe("dayMemories", () => {
  it("is the reflection day's memories that matter most, oldest first, without reflections", () => {
    const w = remembering({ ...world(), time: { day: 2, minute: 23 * 60 } }, mara, [
      ["Yesterday's news.", { day: 1, minute: 600 }],
      ["Small hours, still last night.", { day: 2, minute: 100 }],
      ["Today, dull.", { day: 2, minute: 400 }, { importance: 1 }],
      ["Today, big.", { day: 2, minute: 500 }, { importance: 9 }],
      ["An old belief.", { day: 2, minute: 600 }, { kind: "reflection" }],
    ]);
    expect(dayMemories(w, mara, 2).map((m) => m.text)).toEqual(["Today, dull.", "Today, big."]);
    expect(dayMemories(w, mara, 1).map((m) => m.text)).toEqual([
      "Yesterday's news.",
      "Small hours, still last night.",
    ]);
  });
});

describe("reflect", () => {
  it("asks questions, then insights, then tomorrow's plan, all at background priority, without changing the world", async () => {
    const w = night();
    const brain = recording(script());
    const job = w.reflections[mara];
    if (!job) throw new Error("no job");
    const outcome = await reflect(w, job, brain, { cast });
    expect(brain.requests.map((r) => [r.purpose, r.priority, r.promptVersion])).toEqual([
      ["reflect-questions", "background", "reflect-questions@4"],
      ["reflect-insights", "background", "reflect-insights@5"],
      ["plan-day", "background", "plan-day@5"],
    ]);
    expect(outcome).toMatchObject({ questions: QUESTIONS.questions, plan: PLAN, failedAt: null });
    expect(brain.requests[1]?.messages[0]?.content).toContain(
      "## Question 2: Is Tom watching the chapel?",
    );
    expect(brain.requests[2]?.messages[0]?.content).toContain(
      "Tom keeps a close eye on the chapel and the relic.",
    );
  });

  it("skips the questions and insights when the day left no memories, but still plans tomorrow", async () => {
    const w = night();
    const brain = recording(script());
    const job = w.reflections[tom];
    if (!job) throw new Error("no job");
    const outcome = await reflect(w, job, brain, { cast });
    expect(brain.requests.map((r) => r.purpose)).toEqual(["plan-day"]);
    expect(outcome).toMatchObject({ questions: [], insights: [], failedAt: null });
  });

  it("stops at a failed step and keeps what came before", async () => {
    const w = night();
    const job = w.reflections[mara];
    if (!job) throw new Error("no job");
    const brain = createMockBrain({
      [REFLECTION_PURPOSES.questions]: [QUESTIONS],
      [REFLECTION_PURPOSES.insights]: [mockFailure(brainError("timeout", "slow"))],
    });
    const logger = captureLogger();
    const outcome = await reflect(w, job, brain, { cast, logger });
    expect(outcome).toMatchObject({
      questions: QUESTIONS.questions,
      insights: null,
      plan: null,
      failedAt: "insights",
    });
    expect(logger.warnings.join("\n")).toMatch(/reflect-insights failed \(timeout\)/);
  });
});

describe("applyReflection", () => {
  async function reflected(start: WorldState = night()) {
    const job = start.reflections[mara];
    if (!job) throw new Error("no job");
    const outcome = await reflect(start, job, script(), { cast });
    const ignored: string[] = [];
    return { world: applyReflection(start, outcome, cast, (m) => ignored.push(m)), ignored };
  }

  it("stores the questions on the job and finishes it", async () => {
    const { world: w } = await reflected();
    expect(w.reflections[mara]).toMatchObject({ status: "done", questions: QUESTIONS.questions });
    expect(checkInvariants(w)).toEqual([]);
  });

  it("stores each insight as a reflection memory with importance 7, about what it names that exists", async () => {
    const { world: w } = await reflected();
    expect(memoriesOf(w, mara).at(-1)).toMatchObject({
      kind: "reflection",
      text: "Tom keeps a close eye on the chapel and the relic.",
      importance: 7,
      subjects: ["npc:tom", "obj:relic"],
      sourceEventIds: [],
      time: w.time,
    });
  });

  it("reflections appear in memories and later prompts", async () => {
    const { world: w } = await reflected();
    const brain = recording(createMockBrain({ decision: [QUIET] }));
    await decide(w, mara, brain, { cast });
    expect(brain.requests[0]?.messages[0]?.content).toContain(
      "- Just now: Tom keeps a close eye on the chapel and the relic.",
    );
  });

  it("nudges relationships by at most 2 per person, adds up names for the same person, and skips unknown people", async () => {
    const before = relationshipOf(night(), mara, tom);
    const { world: w, ignored } = await reflected();
    expect(relationshipOf(w, mara, tom)).toEqual({
      trust: before.trust - 2,
      affection: before.affection + 1,
      note: "Watches the chapel too closely.",
    });
    expect(ignored).toEqual(['npc:mara: no one called "Bob" to feel differently about']);
  });

  it("replaces the goals, and pinned goals survive", async () => {
    const pinned = pinGoals(night(), mara, ["Keep the relic safe until you decide what's right"]);
    const { world: w } = await reflected(pinned);
    expect(w.npcs[mara]?.goals).toEqual([
      "Keep the relic safe until you decide what's right",
      "Keep an eye on Tom",
      "Open the chapel and tend its candles",
    ]);
  });

  it("sets the line on the newcomer, or falls back to the note on them when reflection failed", async () => {
    const { world: w } = await reflected();
    expect(w.npcs[mara]?.opinionOfPlayer).toBe("Polite, but asks about the keys.");

    const start = night();
    const job = start.reflections[elda];
    if (!job) throw new Error("no job");
    const failing = createMockBrain({
      [REFLECTION_PURPOSES.planDay]: [mockFailure(brainError("timeout", "slow"))],
    });
    const outcome = await reflect(start, job, failing, { cast, logger: captureLogger() });
    const after = applyReflection(start, outcome, cast);
    expect(after.reflections[elda]?.status).toBe("failed");
    expect(after.npcs[elda]?.goals).toEqual(start.npcs[elda]?.goals);
    expect(after.npcs[elda]?.opinionOfPlayer).toBe(relationshipOf(start, elda, PLAYER).note);
  });
});

describe("runReflections", () => {
  it("runs every queued job, in id order, and leaves none queued", async () => {
    const brain = recording(
      createMockBrain((call) => {
        if (call.purpose === "plan-day") return PLAN;
        if (call.purpose === "reflect-questions") return QUESTIONS;
        return INSIGHTS;
      }),
    );
    const after = await runReflections(night(), brain, { cast, logger: captureLogger() });
    const order = brain.requests
      .filter((r) => r.purpose === "plan-day")
      .map((r) => /You are (\w+)/.exec(r.system)?.[1]);
    expect(order).toEqual(["Elda", "Mara", "Tom"]);
    for (const id of [elda, mara, tom]) {
      expect(after.reflections[id]?.status, id).toBe("done");
      expect(after.npcs[id]?.opinionOfPlayer, id).not.toBe("");
    }
    expect(checkInvariants(after)).toEqual([]);
  });
});

it("does not store a blocked reflection or future goal", async () => {
  const brain = createMockBrain((call) =>
    call.purpose === REFLECTION_PURPOSES.questions ? { questions: ["p0rn"] } : PLAN,
  );
  const result = await runReflections(night(), brain, { cast, logger: captureLogger() });
  expect(JSON.stringify(result.memories)).not.toContain("p0rn");
  expect(JSON.stringify(result.npcs)).not.toContain("p0rn");
});

it("resumes deferred reflection stages without spending each new hour repeating questions", async () => {
  const { createCallBudget } = await import("@brain/call-budget");
  const { createQueuedBrain } = await import("@brain/queue");
  let minute = 1380;
  const budget = createCallBudget(() => minute, { maxCallsPerGameHour: 1 });
  const brain = createQueuedBrain(script(), { admission: budget });
  const continuations = new Map<import("@shared/ids").NpcId, ReflectionOutcome>();
  const initial = night();
  let w: WorldState = { ...initial, reflections: { [mara]: initial.reflections[mara]! } };
  const options = { cast, logger: captureLogger(), continuations };
  w = await runReflections(w, brain, options);
  expect(w.reflections[mara]?.status).toBe("queued");
  expect(continuations.get(mara)?.questions).toEqual(QUESTIONS.questions);
  expect(continuations.get(mara)?.insights).toBeNull();
  minute += 60;
  w = await runReflections(w, brain, options);
  expect(w.reflections[mara]?.status).toBe("queued");
  expect(continuations.get(mara)?.insights).toEqual(INSIGHTS.insights);
  minute += 60;
  w = await runReflections(w, brain, options);
  expect(w.reflections[mara]?.status).toBe("done");
  expect(w.npcs[mara]?.opinionOfPlayer).toBe(PLAN.opinionOfPlayer);
  expect(continuations.size).toBe(0);
  expect(memoriesOf(w, mara).filter((m) => m.kind === "reflection")).toHaveLength(1);
});

it("keeps heavy background work out of daytime and allows the sleep transition", async () => {
  const initial = night();
  const day: WorldState = {
    ...initial,
    time: { day: 1, minute: 12 * 60 },
    reflections: { [mara]: initial.reflections[mara]! },
  };
  const brain = createMockBrain({
    [REFLECTION_PURPOSES.questions]: [QUESTIONS],
    [REFLECTION_PURPOSES.insights]: [INSIGHTS],
    [REFLECTION_PURPOSES.planDay]: [PLAN],
    importance: [{ importance: [7] }],
  });
  const deferred = await runBackgroundWork(day, brain, { cast, logger: captureLogger() });
  expect(brain.calls).toHaveLength(0);
  expect(deferred.reflections[mara]?.status).toBe("queued");
  const slept = await runBackgroundWork(deferred, brain, {
    cast,
    logger: captureLogger(),
    sleepTransition: true,
  });
  expect(slept.reflections[mara]?.status).toBe("done");
  expect(brain.calls.map((call) => call.purpose)).toContain("importance");
});

it("admits nightly work at midnight but leaves it pending at 05:00", async () => {
  const initial = night();
  const morning = {
    ...initial,
    time: { day: 2, minute: 300 },
    reflections: { [mara]: initial.reflections[mara]! },
  };
  const brain = script();
  await runBackgroundWork(morning, brain, { cast, logger: captureLogger() });
  expect(brain.calls).toHaveLength(0);
  const midnight = await runBackgroundWork({ ...morning, time: { day: 2, minute: 0 } }, brain, {
    cast,
    logger: captureLogger(),
  });
  expect(midnight.reflections[mara]?.status).toBe("done");
  expect(brain.calls.map((call) => call.purpose)).toContain(REFLECTION_PURPOSES.questions);
});
