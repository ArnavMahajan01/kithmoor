import { describe, expect, it } from "vitest";
import { locationId, npcId } from "@shared/ids";
import { AGENT_CAME_TO_VALUE } from "@content/mysteries/stolen-relic";
import { PLAYER } from "../actors";
import { placeActor } from "../actions/test-support";
import { describeEvent } from "../event-text";
import { knows } from "../knowledge/knowledge";
import { recordObservations } from "../memory/observe";
import { memoriesOf } from "../memory/store";
import { buildNames } from "../perception-text";
import { tick } from "../scheduler";
import { STARTER_NPCS } from "@content/npcs";
import { at, relicWorld } from "./test-support";
import { dueTimelineEvents } from "./timeline";

const ELDA = npcId("npc:elda");
const TAVERN = locationId("loc:tavern");
const names = buildNames(relicWorld(), STARTER_NPCS);
const scenes = (world: ReturnType<typeof relicWorld>) =>
  world.events.filter((e) => e.type === "scene");

describe("timeline events (spec 177)", () => {
  // Elda and the player wait in the tavern from 09:50 on day 3.
  const before = placeActor(
    placeActor(at(relicWorld(), 3, 9 * 60 + 50), ELDA, TAVERN),
    PLAYER,
    TAVERN,
  );

  it("don't happen before their time", () => {
    expect(scenes(tick(before, 5))).toEqual([]);
    expect(dueTimelineEvents(before)).toEqual([]);
  });

  it("happen once, at the first tick at or after their time, in order", () => {
    const after = tick(before, 20);
    expect(scenes(after).map((e) => (e.type === "scene" ? e.kind : ""))).toEqual(["arrive", "say"]);
    expect(after.mystery?.timelineDone).toEqual(["agent-arrives", "agent-asks"]);
    expect(scenes(tick(after, 60))).toHaveLength(2);
  });

  it("are seen by everyone there, who learn what they teach, and remember it", () => {
    const after = recordObservations(tick(before, 20), names);
    expect(knows(after, ELDA, AGENT_CAME_TO_VALUE)).toBe(true);
    expect(knows(after, PLAYER, AGENT_CAME_TO_VALUE)).toBe(true);
    expect(knows(after, npcId("npc:tom"), AGENT_CAME_TO_VALUE)).toBe(false);
    expect(memoriesOf(after, ELDA).map((m) => m.text)).toContain(
      "The bishop's agent said: \"I've come about the chapel's relic. The bishop wants it valued before the sale. Where is the keeper?\"",
    );
  });

  it("are told without anyone in the village as the actor", () => {
    const [arrive] = scenes(tick(before, 20));
    if (arrive?.type !== "scene") throw new Error("no scene");
    expect(arrive.actorId).toBeUndefined();
    expect(describeEvent(arrive, names, ELDA)).toMatch(/^A stranger in the grey coat/);
  });

  it("still happen if the clock jumps past them", () => {
    const later = tick(at(relicWorld(), 3, 9 * 60), 6 * 60);
    expect(later.mystery?.timelineDone).toEqual(["agent-arrives", "agent-asks"]);
  });
});
