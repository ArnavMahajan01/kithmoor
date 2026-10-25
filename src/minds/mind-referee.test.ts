import { describe, expect, it } from "vitest";
import { createMockBrain, mockFailure, type MockHandler } from "@brain/adapters/mock";
import { brainError } from "@brain/errors";
import type { Logger } from "@shared/logger";
import { checkInvariants } from "@sim/invariants";
import { advanceTime, MINUTES_PER_DAY } from "@sim/clock";
import { refereeCallsFor, refereeCallsOn } from "@sim/referee-calls";
import { dueThinkers } from "@sim/scheduler";
import type { WorldState } from "@sim/world";
import { runMindStep } from "./mind-loop";
import type { Decision } from "./decide/schema";
import { DECISION_PURPOSE } from "./decide/decide";
import { CANT_MANAGE_MESSAGE } from "./referee/apply";
import { REFEREE_PURPOSE } from "./referee/referee";
import type { RefereeVerdict } from "./referee/schema";
import { cast, decision, mara, world } from "./test-support";

// The referee inside a mind step: when it is asked, what it costs, and what happens when it is not asked.

const mapped = decision({
  thought: "Time to open up.",
  intent: "open the chapel",
  plan: [{ type: "move_to", place: "the chapel" }],
});
const odd = decision({
  thought: "I could see everything from above.",
  intent: "climb the bell tower",
  plan: [
    { type: "move_to", place: "the chapel" },
    { type: "move_to", place: "the bell tower" },
  ],
});
const yes: RefereeVerdict = {
  possible: true,
  reason: "A person can climb a bell tower.",
  steps: [{ type: "wait", minutes: 15, activity: "climbing the bell tower" }],
  propertyChanges: [],
  narration: "Mara climbs the bell tower.",
};

/** Mara thinks; the others wait, so one villager's calls can be counted. */
const justMara = (w: WorldState): WorldState => ({
  ...w,
  npcs: Object.fromEntries(
    Object.entries(w.npcs).map(([id, npc]) => [
      id,
      id === mara ? npc : { ...npc, nextThinkAt: { day: 9, minute: 0 } },
    ]),
  ),
});

/** Mara has finished what she was doing and is due to think again at the world's current time. */
const dueAgain = (w: WorldState): WorldState => {
  const npc = w.npcs[mara];
  if (!npc) throw new Error("no Mara");
  return {
    ...w,
    npcs: {
      ...w.npcs,
      [mara]: { ...npc, plan: [], busyUntil: null, pending: null, nextThinkAt: w.time },
    },
  };
};

function brainFor(
  decisionToGive: Decision,
  verdict: RefereeVerdict | ReturnType<typeof mockFailure>,
) {
  const handler: MockHandler = (call) => {
    if (call.purpose === DECISION_PURPOSE) return decisionToGive;
    if (call.purpose === REFEREE_PURPOSE) return verdict;
    return undefined;
  };
  return createMockBrain(handler);
}

const quiet = (): Logger & { readonly lines: string[] } => {
  const lines: string[] = [];
  const log = (...args: unknown[]) => void lines.push(args.join(" "));
  return { lines, debug: log, info: log, warn: log, error: log };
};
const referees = (brain: ReturnType<typeof brainFor>) =>
  brain.calls.filter((call) => call.purpose === REFEREE_PURPOSE).length;

describe("the referee in runMindStep", () => {
  it("is never asked about a plan the rules fully settled", async () => {
    const brain = brainFor(mapped, yes);
    const next = await runMindStep(world(), brain, { cast, logger: quiet() });
    expect(referees(brain)).toBe(0);
    expect(refereeCallsOn(next, 1)).toBe(0);
    expect(next.refereeCalls).toEqual({});
  });

  it("asks once about a step the rules could not settle, counts it, and applies the verdict", async () => {
    const brain = brainFor(odd, yes);
    const next = await runMindStep(justMara(world()), brain, { cast, logger: quiet() });

    expect(referees(brain)).toBe(1);
    expect(refereeCallsFor(next, 1, mara)).toBe(1);
    expect(next.npcs[mara]?.plan.map((a) => a.type)).toEqual(["move_to", "wait"]);
    expect(next.events.map((e) => e.type)).toContain("narrated");
    expect(checkInvariants(next)).toEqual([]);
  });

  it("serves the referee call at the priority of the decision", async () => {
    const brain = brainFor(odd, yes);
    const priorities: string[] = [];
    const watching = {
      think: <T>(request: Parameters<typeof brain.think<T>>[0]) => {
        priorities.push(`${request.purpose}:${request.priority}`);
        return brain.think(request);
      },
    };
    await runMindStep(justMara(world()), watching, { cast, priority: "near", logger: quiet() });
    expect(priorities).toEqual(["decision:near", "referee:near"]);
  });

  it("refuses the step without asking once the day's calls are used up", async () => {
    const config = { maxRefereeCallsPerNpcPerDay: 1 };
    const brain = brainFor(odd, yes);
    const first = await runMindStep(justMara(world()), brain, {
      cast,
      referee: config,
      logger: quiet(),
    });
    expect(referees(brain)).toBe(1);

    // Mara thinks again later the same day.
    const ready = dueAgain(first);
    const again = { ...ready, player: { ...ready.player, location: ready.npcs[mara]!.location } };
    expect(dueThinkers(again)).toContain(mara);
    const second = await runMindStep(again, brain, { cast, referee: config, logger: quiet() });

    expect(referees(brain)).toBe(1);
    expect(refereeCallsFor(second, 1, mara)).toBe(1);
    expect(second.events.at(-1)).toMatchObject({
      type: "action_rejected",
      actorId: mara,
      action: "move_to",
      reason: CANT_MANAGE_MESSAGE,
      memorable: true,
    });
  });

  it("starts again with a full budget the next day", async () => {
    const config = { maxRefereeCallsPerNpcPerDay: 1 };
    const brain = brainFor(odd, yes);
    let w = await runMindStep(justMara(world()), brain, { cast, referee: config, logger: quiet() });
    w = dueAgain({ ...w, time: advanceTime(w.time, MINUTES_PER_DAY) });
    expect(w.time.day).toBe(2);
    w = await runMindStep(w, brain, { cast, referee: config, logger: quiet() });

    expect(referees(brain)).toBe(2);
    expect(refereeCallsFor(w, 1, mara)).toBe(1);
    expect(refereeCallsFor(w, 2, mara)).toBe(1);
  });

  it("never asks when the limit is zero", async () => {
    const brain = brainFor(odd, yes);
    const next = await runMindStep(justMara(world()), brain, {
      cast,
      referee: { maxRefereeCallsPerNpcPerDay: 0 },
      logger: quiet(),
    });
    expect(referees(brain)).toBe(0);
    expect(next.events.at(-1)).toMatchObject({
      type: "action_rejected",
      reason: CANT_MANAGE_MESSAGE,
      memorable: true,
    });
  });

  it("treats a failed referee call like a refusal, counts it, and reports it", async () => {
    const log = quiet();
    const brain = brainFor(odd, mockFailure(brainError("timeout", "too slow")));
    const next = await runMindStep(justMara(world()), brain, { cast, logger: log });

    expect(refereeCallsFor(next, 1, mara)).toBe(1);
    expect(next.events.at(-1)).toMatchObject({
      type: "action_rejected",
      reason: CANT_MANAGE_MESSAGE,
      memorable: true,
    });
    expect(next.npcs[mara]?.plan.map((a) => a.type)).toEqual(["move_to"]);
    expect(log.lines.join("\n")).toContain("the referee could not answer (timeout)");
  });

  it("logs a property change it had to ignore", async () => {
    const log = quiet();
    const elsewhere: RefereeVerdict = {
      ...yes,
      propertyChanges: [{ object: "rope", property: "wet", value: true }],
    };
    await runMindStep(justMara(world()), brainFor(odd, elsewhere), { cast, logger: log });
    expect(log.lines.join("\n")).toContain('ignored the referee\'s change to "rope"');
  });
});

it("does not spend the daily referee allowance or apply a refused plan when budget-deferred", async () => {
  const brain = createMockBrain({
    [DECISION_PURPOSE]: [odd],
    [REFEREE_PURPOSE]: [mockFailure(brainError("deferred", "Try next hour"))],
  });
  const after = await runMindStep(justMara(world()), brain, { cast, logger: quiet() });
  expect(refereeCallsFor(after, 1, mara)).toBe(0);
  expect(after.npcs[mara]?.thinking).toBe(false);
  expect(after.events.some((e) => e.type === "action_rejected")).toBe(false);
});
