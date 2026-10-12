import { describe, expect, it } from "vitest";
import { createMockBrain, type MockHandler } from "@brain/adapters/mock";
import { createReplayBrain } from "@brain/adapters/replay";
import { createMemoryCallLog, withCallLog } from "@brain/call-log";
import { createMockEmbedder } from "@brain/embeddings/mock";
import type { Brain } from "@brain/types";
import { hashNumber } from "@shared/hash";
import { sortedKeys } from "@shared/records";
import { checkInvariants } from "@sim/invariants";
import { MEMORY_CONFIG } from "@sim/memory/config";
import { recordObservations } from "@sim/memory/observe";
import { queuedReflections } from "@sim/memory/reflection-jobs";
import { memoriesOf } from "@sim/memory/store";
import { buildNames } from "@sim/perception-text";
import { tick } from "@sim/scheduler";
import type { WorldState } from "@sim/world";
import { castList } from "./cast";
import type { Decision } from "./decide/schema";
import { createMemoryVectors, type MemoryVectors } from "./memory/vectors";
import { runMindStep } from "./mind-loop";
import { runBackgroundWork } from "./reflection/reflect";
import { captureLogger, cast, world } from "./test-support";

// Days of village life with memory switched on: villagers witness and remember, recall memories into each decision,
// reflect each night into beliefs, goals and an opinion of the newcomer, and the memory cap holds. The scripted brain
// picks among a few fixed answers by hashing the prompt, so a run is the same every time.

const DECISIONS: Decision[] = [
  {
    thought: "A walk.",
    intent: "go to the square",
    say: null,
    plan: [{ type: "move_to", place: "village square" }],
  },
  {
    thought: "To the chapel.",
    intent: "visit the chapel",
    say: "Good morning.",
    plan: [{ type: "move_to", place: "the chapel" }],
  },
  {
    thought: "Fish.",
    intent: "fish",
    say: null,
    plan: [{ type: "wait", minutes: 20, activity: "fishing" }],
  },
  {
    thought: "A drink.",
    intent: "go to the pub",
    say: null,
    plan: [
      { type: "move_to", place: "the pub" },
      { type: "wait", minutes: 30, activity: "chatting" },
    ],
  },
  { thought: "Anyone?", intent: "look around", say: "Hello?", plan: [] },
  { thought: "Home.", intent: "go home", say: null, plan: [{ type: "move_to", place: "home" }] },
];

const handler: MockHandler = (call) => {
  const text = call.messages.map((m) => m.content).join("|");
  switch (call.purpose) {
    case "decision":
      return DECISIONS[hashNumber(text) % DECISIONS.length];
    case "reflect-questions":
      return { questions: ["What did I see today?"] };
    case "reflect-insights":
      return {
        insights: [{ text: `Day thoughts ${hashNumber(text) % 97}.`, about: ["Tom"] }],
        relationshipChanges: [{ person: "Tom", trust: 1 }],
      };
    case "plan-day":
      return { goals: ["Get through tomorrow"], opinionOfPlayer: "Hard to read, but polite." };
    case "importance": {
      const count = Number(/## Memories \((\d+)\)/.exec(text)?.[1] ?? "1");
      return { importance: Array.from({ length: count }, () => 9) };
    }
    default:
      return undefined;
  }
};

interface Run {
  readonly world: WorldState;
  /** The most memories any villager had at any point. */
  readonly peak: number;
}

/** Runs `days` days in half-hour rounds, observing after every 5-minute tick and doing background work each round. */
async function live(
  start: WorldState,
  brain: Brain,
  days: number,
  vectors?: MemoryVectors,
): Promise<Run> {
  const names = buildNames(start, castList(cast));
  const logger = captureLogger();
  let w = start;
  let peak = 0;
  for (let round = 0; round < days * 48; round += 1) {
    w = await runMindStep(w, brain, { cast, logger, memory: { vectors } });
    for (let minute = 0; minute < 30; minute += 5) w = recordObservations(tick(w, 5), names);
    if (queuedReflections(w).length > 0) {
      w = await runBackgroundWork(w, brain, { cast, vectors, logger });
    }
    for (const id of sortedKeys(w.npcs)) peak = Math.max(peak, memoriesOf(w, id).length);
    if (round % 48 === 47) expect(checkInvariants(w), `after day ${w.time.day - 1}`).toEqual([]);
  }
  return { world: w, peak };
}

describe("villagers with memory", () => {
  it("remember what they witness, reflect at night, and have an opinion of the newcomer after day 1", async () => {
    const { world: w } = await live(
      world(),
      createMockBrain(handler),
      1,
      createMemoryVectors(createMockEmbedder()),
    );
    expect(w.time.day).toBe(2);
    for (const id of sortedKeys(w.npcs)) {
      const memories = memoriesOf(w, id);
      expect(
        memories.some((m) => m.kind === "observation"),
        id,
      ).toBe(true);
      expect(
        memories.some((m) => m.kind === "reflection" && m.scoredBy === "model"),
        id,
      ).toBe(true);
      expect(w.reflections[id]).toMatchObject({ day: 1, status: "done" });
      expect(w.npcs[id]?.opinionOfPlayer, id).toBe("Hard to read, but polite.");
      expect(w.npcs[id]?.goals, id).toEqual(["Get through tomorrow"]);
    }
  });

  it("bring memories, including last night's reflections, into the next day's decisions", async () => {
    const calls: string[] = [];
    const brain = createMockBrain((call) => {
      if (call.purpose === "decision") calls.push(call.messages.map((m) => m.content).join("\n"));
      return handler(call);
    });
    await live(world(), brain, 2, createMemoryVectors(createMockEmbedder()));
    const dayTwo = calls.slice(-20);
    expect(dayTwo.every((prompt) => prompt.includes("## What you remember"))).toBe(true);
    expect(dayTwo.some((prompt) => /Day thoughts \d+\./.test(prompt))).toBe(true);
  });

  it("is reproduced exactly by replaying its call log", async () => {
    const log = createMemoryCallLog(100_000);
    const original = await live(
      world(),
      withCallLog(createMockBrain(handler), log, { runId: "memory" }),
      2,
    );
    const replay = createReplayBrain(log.entries());
    const replayed = await live(world(), replay, 2);
    expect(replayed.world).toEqual(original.world);
    expect(replay.remaining()).toBe(0);
  });

  it("the cap holds in a 30-day run", async () => {
    const { world: w, peak } = await live(world(), createMockBrain(handler), 30);
    expect(w.time.day).toBe(31);
    expect(peak).toBeLessThanOrEqual(MEMORY_CONFIG.maxMemoriesPerNpc);
    expect(peak).toBe(MEMORY_CONFIG.maxMemoriesPerNpc);
    for (const id of sortedKeys(w.npcs)) {
      expect(
        memoriesOf(w, id).filter((m) => m.kind === "reflection"),
        id,
      ).toHaveLength(30);
    }
  }, 60_000);
});
