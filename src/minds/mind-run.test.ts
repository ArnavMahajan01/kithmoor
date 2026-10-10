import { describe, expect, it } from "vitest";
import { createMockBrain } from "@brain/adapters/mock";
import { createReplayBrain } from "@brain/adapters/replay";
import { createMemoryCallLog, withCallLog } from "@brain/call-log";
import { hashNumber } from "@shared/hash";
import { checkInvariants } from "@sim/invariants";
import { describeEvent } from "@sim/event-text";
import { buildNames } from "@sim/perception-text";
import { tick } from "@sim/scheduler";
import type { WorldState } from "@sim/world";
import { castList } from "./cast";
import type { Decision } from "./decide/schema";
import { runMindStep } from "./mind-loop";
import { cast, world } from "./test-support";

// A day of village life run by the real minds against a scripted brain: prompts, decisions, name mapping, pre-checks,
// plans, and the clock all working together. The scripted brain chooses from a few fixed decisions by hashing the
// prompt, so a run is the same every time but varied enough to walk, pick things up, speak, and sometimes ask for
// the impossible.

const DECISIONS: Decision[] = [
  {
    thought: "A walk will do me good.",
    intent: "go to the square",
    say: null,
    plan: [{ type: "move_to", place: "village square" }],
  },
  {
    thought: "Time to see the chapel.",
    intent: "visit the chapel",
    say: "Good morning.",
    plan: [
      { type: "move_to", place: "the chapel" },
      { type: "pick_up", object: "candle" },
    ],
  },
  {
    thought: "I could use some rope.",
    intent: "fetch rope",
    say: null,
    plan: [
      { type: "pick_up", object: "rope" },
      { type: "wait", minutes: 15 },
    ],
  },
  {
    thought: "A drink would be nice.",
    intent: "go to the pub",
    say: null,
    plan: [
      { type: "move_to", place: "the pub" },
      { type: "wait", minutes: 30, activity: "chatting" },
    ],
  },
  {
    thought: "Nothing to do.",
    intent: "rest",
    say: null,
    plan: [{ type: "wait", minutes: 40, activity: "resting" }],
  },
  { thought: "Is anyone about?", intent: "look around", say: "Hello?", plan: [] },
  {
    thought: "I will go home.",
    intent: "go home",
    say: null,
    plan: [{ type: "move_to", place: "home" }],
  },
];

function scriptedMock() {
  return createMockBrain((call) => {
    const text = call.messages.map((m) => m.content).join("|");
    return DECISIONS[hashNumber(text) % DECISIONS.length];
  });
}

async function liveADay(
  start: WorldState,
  brain: Parameters<typeof runMindStep>[1],
): Promise<WorldState> {
  let w = start;
  for (let step = 0; step < 48; step += 1) {
    w = await runMindStep(w, brain, { cast });
    for (let minute = 0; minute < 30; minute += 5) w = tick(w, 5);
    expect(checkInvariants(w), `after step ${step}`).toEqual([]);
  }
  return w;
}

describe("a day run by the minds", () => {
  it("is lively: villagers walk, speak, and think, and some plans fail", async () => {
    const end = await liveADay(world(), scriptedMock());
    const types = new Set(end.events.map((e) => e.type));
    for (const type of [
      "thought",
      "think_started",
      "think_finished",
      "moved",
      "arrived",
      "said",
      "waited",
    ] as const) {
      expect(types.has(type), type).toBe(true);
    }
    const failedSteps = end.events.flatMap((e) =>
      e.type === "thought" ? (e.steps ?? []).filter((s) => !s.ok) : [],
    );
    expect(failedSteps.length).toBeGreaterThan(0);
    expect(end.time.day).toBe(2);
  });

  it("is reproduced exactly by replaying its call log", async () => {
    const log = createMemoryCallLog(10_000);
    const original = await liveADay(world(), withCallLog(scriptedMock(), log, { runId: "day" }));
    expect(log.entries().length).toBeGreaterThan(30);

    const replay = createReplayBrain(log.entries());
    const replayed = await liveADay(world(), replay);
    expect(replayed).toEqual(original);
    expect(replay.remaining()).toBe(0);
  });

  it("reads as a story in the transcript", async () => {
    const end = await liveADay(world(), scriptedMock());
    const names = buildNames(end, castList(cast));
    const lines = end.events.slice(-60).map((event) => describeEvent(event, names, null));
    expect(lines.some((line) => line.includes("thought:"))).toBe(true);
    expect(lines.join("\n")).not.toMatch(/\b(npc|obj|loc|evt):/);
  });
});
