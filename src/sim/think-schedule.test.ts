import { describe, expect, it } from "vitest";
import { npcId } from "@shared/ids";
import { dueThinkers, tick } from "./scheduler";
import { starterWorld } from "./test-world";
import { scheduleNextThink, THINK_SCHEDULE } from "./think-schedule";
import type { WorldState } from "./world";

const mara = npcId("npc:mara");
const tom = npcId("npc:tom");
const elda = npcId("npc:elda");
const at = (minute: number, day = 1) => ({ day, minute });

/** Everyone has just thought, so nobody is due. */
function allThought(world: WorldState): WorldState {
  return [mara, tom, elda].reduce((w, id) => scheduleNextThink(w, id, "thought"), world);
}

describe("THINK_SCHEDULE", () => {
  it("keeps every gap in one config object", () => {
    expect(THINK_SCHEDULE.gapMinutes).toEqual({
      thought: 30,
      conversation_ended: 0,
      plan_finished: 0,
      spoken_to: 0,
      interrupted: 0,
    });
  });
});

describe("scheduleNextThink", () => {
  it("waits 30 in-game minutes after a normal think", () => {
    const world = scheduleNextThink(starterWorld(), mara, "thought");
    expect(world.npcs[mara]?.nextThinkAt).toEqual(at(390));
    expect(dueThinkers(world)).toEqual([elda, tom]);
    expect(dueThinkers(tick(world, 29))).not.toContain(mara);
    expect(dueThinkers(tick(world, 30))).toContain(mara);
  });

  it("changes only the next think time", () => {
    const world = starterWorld();
    const next = scheduleNextThink(world, mara, "thought");
    expect({ ...next.npcs[mara], nextThinkAt: world.npcs[mara]?.nextThinkAt }).toEqual(
      world.npcs[mara],
    );
  });

  it("makes a villager due right now when their plan is finished", () => {
    const world = scheduleNextThink(allThought(starterWorld()), tom, "plan_finished");
    expect(world.npcs[tom]?.nextThinkAt).toEqual(at(360));
    expect(dueThinkers(world)).toEqual([tom]);
  });

  it("makes a villager who was spoken to due on the next tick", () => {
    let world = allThought(starterWorld());
    expect(dueThinkers(world)).toEqual([]);
    world = scheduleNextThink(world, elda, "spoken_to");
    expect(dueThinkers(world)).toEqual([elda]);
    expect(dueThinkers(tick(world, 1))).toEqual([elda]);
    expect(dueThinkers(tick(world, 5))).toEqual([elda]);
  });

  it("can be rescheduled: the latest reason wins", () => {
    const thought = scheduleNextThink(starterWorld(), mara, "thought");
    const spoken = scheduleNextThink(thought, mara, "spoken_to");
    expect(thought.npcs[mara]?.nextThinkAt).toEqual(at(390));
    expect(spoken.npcs[mara]?.nextThinkAt).toEqual(at(360));
  });

  it("rolls over midnight", () => {
    const late = { ...starterWorld(), time: at(1430) };
    expect(scheduleNextThink(late, mara, "thought").npcs[mara]?.nextThinkAt).toEqual(at(20, 2));
  });

  it("leaves other villagers and the rest of the world alone", () => {
    const world = starterWorld();
    const next = scheduleNextThink(world, mara, "thought");
    expect(next.npcs[tom]).toBe(world.npcs[tom]);
    expect(next.placements).toBe(world.placements);
    expect(next.time).toBe(world.time);
    expect(world.npcs[mara]?.nextThinkAt).toEqual(at(360));
  });

  it("throws for an unknown villager", () => {
    expect(() => scheduleNextThink(starterWorld(), npcId("npc:nobody"), "thought")).toThrow(
      RangeError,
    );
  });

  it("is deterministic", () => {
    expect(scheduleNextThink(starterWorld(), mara, "thought")).toEqual(
      scheduleNextThink(starterWorld(), mara, "thought"),
    );
  });
});

it("accepts a configured thought gap without delaying interruptions", () => {
  const base = starterWorld();
  expect(scheduleNextThink(base, mara, "thought", 60).npcs[mara]?.nextThinkAt.minute).toBe(420);
  expect(scheduleNextThink(base, mara, "thought", 15).npcs[mara]?.nextThinkAt.minute).toBe(375);
  expect(scheduleNextThink(base, mara, "interrupted", 60).npcs[mara]?.nextThinkAt.minute).toBe(360);
  expect(() => scheduleNextThink(base, mara, "thought", -1)).toThrow("Invalid think gap");
});
