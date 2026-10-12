import { describe, expect, it } from "vitest";
import { withNpc } from "../actions/test-support";
import { execWait } from "../actions/wait";
import { good } from "../actions/test-support";
import { checkInvariants } from "../invariants";
import { tick } from "../scheduler";
import { starterWorld } from "../test-world";
import type { WorldState } from "../world";
import {
  finishReflection,
  isReflectionTime,
  queueDueReflections,
  queuedReflections,
  reflectionDay,
  setReflectionQuestions,
} from "./reflection-jobs";
import { elda, mara, tom } from "./test-support";

const at = (day: number, hour: number, minute = 0) => ({ day, minute: hour * 60 + minute });
const atTime = (world: WorldState, day: number, hour: number) => ({
  ...world,
  time: at(day, hour),
});

describe("reflectionDay", () => {
  it("runs from dawn to dawn, so the small hours belong to the night before", () => {
    expect(reflectionDay(at(2, 5))).toBe(2);
    expect(reflectionDay(at(2, 23, 59))).toBe(2);
    expect(reflectionDay(at(3, 4, 59))).toBe(2);
    expect(reflectionDay(at(1, 1))).toBe(1);
  });
});

describe("isReflectionTime", () => {
  const npc = starterWorld().npcs[tom];
  if (!npc) throw new Error("setup");
  const asleep = { ...npc, activity: "sleeping", busyUntil: at(2, 5) };

  it("is never during the day, even for a nap", () => {
    expect(isReflectionTime(npc, at(1, 12))).toBe(false);
    expect(isReflectionTime(asleep, at(1, 14))).toBe(false);
  });

  it("is when they are asleep from the evening on", () => {
    expect(isReflectionTime(asleep, at(1, 18))).toBe(true);
    expect(isReflectionTime(npc, at(1, 21))).toBe(false);
  });

  it("is at 23:00 and through the night for anyone still awake", () => {
    expect(isReflectionTime(npc, at(1, 22, 59))).toBe(false);
    expect(isReflectionTime(npc, at(1, 23))).toBe(true);
    expect(isReflectionTime(npc, at(2, 2))).toBe(true);
  });
});

describe("queueDueReflections", () => {
  it("queues a job for a villager who starts sleeping in the evening, at background-job level: data only", () => {
    let world = atTime(starterWorld(), 1, 21);
    world = good(execWait(world, tom, 240, "sleeping")).world;
    world = queueDueReflections(world);
    expect(world.reflections).toEqual({
      [tom]: { npcId: tom, day: 1, status: "queued", questions: [] },
    });
  });

  it("queues everyone still up at 23:00", () => {
    const world = queueDueReflections(atTime(starterWorld(), 1, 23));
    expect(queuedReflections(world).map((job) => job.npcId)).toEqual([elda, mara, tom]);
  });

  it("returns the same world when nothing is due", () => {
    const world = atTime(starterWorld(), 1, 12);
    expect(queueDueReflections(world)).toBe(world);
  });

  it("makes one job per villager per day, even after it has finished", () => {
    let world = queueDueReflections(atTime(starterWorld(), 1, 23));
    world = finishReflection(world, tom, "done");
    world = queueDueReflections(atTime(world, 2, 1));
    expect(world.reflections[tom]?.status).toBe("done");
    expect(queuedReflections(world).map((job) => job.npcId)).toEqual([elda, mara]);
  });

  it("one job per NPC per day over three days of ticking", () => {
    let world = starterWorld();
    const jobs: string[] = [];
    for (let minutes = 0; minutes < 3 * 24 * 60; minutes += 10) {
      world = tick(world, 10);
      for (const job of queuedReflections(world)) {
        jobs.push(`${job.npcId}@${job.day}`);
        world = finishReflection(world, job.npcId, "done");
      }
    }
    expect(jobs.sort()).toEqual(
      [1, 2, 3].flatMap((day) => [elda, mara, tom].map((id) => `${id}@${day}`)).sort(),
    );
    expect(checkInvariants(world)).toEqual([]);
  });
});

describe("job steps", () => {
  it("stores questions on the job, then finishes it", () => {
    let world = queueDueReflections(atTime(starterWorld(), 1, 23));
    world = setReflectionQuestions(world, mara, ["Why was Tom at the chapel?"]);
    expect(world.reflections[mara]).toMatchObject({
      status: "queued",
      questions: ["Why was Tom at the chapel?"],
    });
    world = finishReflection(world, mara, "failed");
    expect(world.reflections[mara]?.status).toBe("failed");
    expect(queuedReflections(world).map((job) => job.npcId)).toEqual([elda, tom]);
  });

  it("throws for a villager with no job", () => {
    expect(() => finishReflection(starterWorld(), mara, "done")).toThrow(/no reflection job/);
  });

  it("the checker catches a job for a day that has not started", () => {
    const world = withNpc(starterWorld(), mara, {});
    const broken = {
      ...world,
      reflections: { [mara]: { npcId: mara, day: 4, status: "queued" as const, questions: [] } },
    };
    expect(checkInvariants(broken).join("\n")).toMatch(/day 4, which has not started/);
  });
});
