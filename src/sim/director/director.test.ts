import { describe, expect, it } from "vitest";
import { locationId, npcId, objectId } from "@shared/ids";
import { createRng } from "@shared/rng";
import {
  KEY_ON_MARAS_BELT,
  LANTERN_AT_MIDNIGHT,
  MARA_ARGUED_AGENT,
  RELIC_UNDER_WELL,
} from "@content/mysteries/stolen-relic";
import { PLAYER } from "../actors";
import { placeActor } from "../actions/test-support";
import { checkInvariants } from "../invariants";
import { knows, learn } from "../knowledge/knowledge";
import { recordProgress } from "../mystery/progress";
import { at, relicWorld } from "../mystery/test-support";
import { tick } from "../scheduler";
import { starterWorld } from "../test-world";
import type { WorldState } from "../world";
import { approachGoal, expireDirectorPins, nudge, possibleNudges, runDirector } from "./nudge";
import { isStalled } from "./stall";

const TOM = npcId("npc:tom");
const ELDA = npcId("npc:elda");
const RELIC = objectId("obj:relic");
const WELL = locationId("loc:well");

/** A relic world whose progress was recorded on days 1 and 2 with nothing found, now at `day`, `minute`. */
function stuck(day = 3, minute = 8 * 60): WorldState {
  let world = recordProgress(relicWorld());
  world = recordProgress(at(world, 2, 12 * 60));
  return at(world, day, minute);
}

describe("stall detection (spec 179)", () => {
  it("is stalled when progress hasn't moved for 2 days, after day 2", () => {
    expect(isStalled(stuck())).toBe(true);
  });

  it("isn't stalled on days 1 and 2, or when the player found something", () => {
    expect(isStalled(at(recordProgress(relicWorld()), 2, 12 * 60))).toBe(false);
    expect(isStalled(learn(stuck(), PLAYER, LANTERN_AT_MIDNIGHT, TOM))).toBe(false);
  });

  it("isn't stalled without a record from 2 days ago, without a mystery, or once the run is over", () => {
    expect(isStalled(at(relicWorld(), 3, 8 * 60))).toBe(false);
    expect(isStalled(at(starterWorld(), 5, 8 * 60))).toBe(false);
    expect(isStalled({ ...stuck(), outcome: "abandoned" })).toBe(false);
  });
});

describe("nudges (spec 180)", () => {
  it("offers only nudges for required facts the player lacks that can be done", () => {
    const facts = possibleNudges(stuck()).map((n) => n.factId);
    expect(facts).toEqual([
      RELIC_UNDER_WELL,
      LANTERN_AT_MIDNIGHT,
      MARA_ARGUED_AGENT,
      KEY_ON_MARAS_BELT,
    ]);
    const knowsLantern = learn(stuck(), PLAYER, LANTERN_AT_MIDNIGHT, TOM);
    expect(possibleNudges(knowsLantern).map((n) => n.factId)).not.toContain(LANTERN_AT_MIDNIGHT);
  });

  it("a reveal brings the relic to light through the world, and whoever is there learns where it was", () => {
    const options = {
      ...stuck(),
      mystery: {
        ...stuck().mystery!,
        nudges: stuck().mystery!.nudges.filter((n) => n.kind === "reveal"),
      },
    };
    const world = nudge(placeActor(options, PLAYER, WELL), createRng(1));
    expect(world.objects[RELIC]?.properties.hidden).toBe(false);
    expect(knows(world, PLAYER, RELIC_UNDER_WELL)).toBe(true);
    const scene = world.events.at(-1);
    expect(scene).toMatchObject({
      type: "scene",
      kind: "reveal",
      source: "director",
      locationId: WELL,
    });
    expect(world.mystery?.nudgeLog).toHaveLength(1);
  });

  it("an approach gives a villager who knows the fact a goal for today: go where the player is. No words", () => {
    const options = {
      ...stuck(),
      mystery: {
        ...stuck().mystery!,
        nudges: stuck().mystery!.nudges.filter((n) => n.kind === "approach" && n.npc === TOM),
      },
    };
    const world = nudge(options, createRng(1));
    const goal = approachGoal("Village Square");
    expect(world.npcs[TOM]?.pinnedGoals).toContain(goal);
    expect(world.npcs[TOM]?.goals[0]).toBe(goal);
    expect(world.mystery?.directorPins).toEqual([{ npc: TOM, goal, day: 3 }]);
    expect(world.events.filter((e) => e.type === "said")).toEqual([]);
    expect(checkInvariants(world)).toEqual([]);

    const nextDay = expireDirectorPins(at(world, 4, 6 * 60));
    expect(nextDay.npcs[TOM]?.pinnedGoals).toEqual(["Pay the miller back before Sunday"]);
    expect(nextDay.npcs[TOM]?.goals).not.toContain(goal);
    expect(nextDay.mystery?.directorPins).toEqual([]);
  });

  it("makes at most one nudge a day", () => {
    const once = nudge(stuck(), createRng(1));
    expect(nudge(once, createRng(2))).toBe(once);
  });

  it("picks the same nudge for the same random state", () => {
    expect(nudge(stuck(), createRng(9))).toEqual(nudge(stuck(), createRng(9)));
  });

  it("a stalled world gets a nudge on the next day, through the tick, from 07:00 on", () => {
    const dawn = stuck(3, 5 * 60);
    expect(tick(dawn, 60).mystery?.nudgeLog).toEqual([]);
    const morning = tick(dawn, 3 * 60);
    expect(morning.mystery?.nudgeLog).toHaveLength(1);
    expect(morning.rngState).not.toEqual(dawn.rngState);
    expect(tick(morning, 60).mystery?.nudgeLog).toHaveLength(1);
  });

  it("does nothing on a world that isn't stuck", () => {
    const busy = learn(stuck(), PLAYER, LANTERN_AT_MIDNIGHT, TOM);
    expect(runDirector(busy)).toBe(busy);
    expect(runDirector(at(relicWorld(), 2, 9 * 60)).mystery?.nudgeLog).toEqual([]);
  });

  it("only approaches villagers who know the fact", () => {
    const world = stuck();
    const forgetful = { ...world, knowledge: { ...world.knowledge, [ELDA]: {} } };
    expect(possibleNudges(forgetful).map((n) => n.factId)).toEqual([
      RELIC_UNDER_WELL,
      LANTERN_AT_MIDNIGHT,
    ]);
  });
});
