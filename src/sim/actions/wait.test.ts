import { describe, expect, it } from "vitest";
import { locationId, npcId } from "@shared/ids";
import { PLAYER } from "../actors";
import { perceive } from "../perception";
import { buildNames, renderPerception } from "../perception-text";
import { dueThinkers, tick } from "../scheduler";
import { starterWorld } from "../test-world";
import { STARTER_NPCS } from "@content/npcs";
import { execMoveTo } from "./move-to";
import { good, placeActor } from "./test-support";
import { ACTIVITY_MAX_CHARS, execWait, WAIT_MINUTES } from "./wait";

const tom = npcId("npc:tom");
const elda = npcId("npc:elda");
const tavern = locationId("loc:tavern");
const at = (minute: number) => ({ day: 1, minute });
const world = starterWorld();

/** The minutes a wait actually used. */
const used = (asked: number) => {
  const { events } = good(execWait(world, tom, asked, "fishing"));
  return events[0] && events[0].type === "waited" ? events[0].minutes : undefined;
};

describe("clamping", () => {
  it("uses a range of 5 to 240 minutes", () => {
    expect(WAIT_MINUTES).toEqual({ min: 5, max: 240 });
  });

  it("raises a short wait to 5 minutes", () => {
    for (const asked of [1, 2, 4, 5, 0, -10]) expect(used(asked), String(asked)).toBe(5);
  });

  it("keeps a wait inside the range as it is", () => {
    for (const asked of [6, 30, 120, 239, 240]) expect(used(asked), String(asked)).toBe(asked);
  });

  it("lowers a long wait to 240 minutes", () => {
    for (const asked of [241, 300, 10_000]) expect(used(asked), String(asked)).toBe(240);
  });

  it("makes the actor busy for the minutes used, not the minutes asked", () => {
    expect(good(execWait(world, tom, 1, "x")).world.npcs[tom]?.busyUntil).toEqual(at(365));
    expect(good(execWait(world, tom, 999, "x")).world.npcs[tom]?.busyUntil).toEqual({
      day: 1,
      minute: 600,
    });
  });

  it("throws on a number of minutes that isn't whole, which would be a bug in the caller", () => {
    expect(() => execWait(world, tom, 7.5, "x")).toThrow(RangeError);
    expect(() => execWait(world, tom, NaN, "x")).toThrow(RangeError);
  });
});

describe("execWait", () => {
  it("makes the actor busy, doing the activity", () => {
    const { world: after } = good(execWait(world, tom, 30, "fishing"));
    expect(after.npcs[tom]).toMatchObject({
      busyUntil: at(390),
      activity: "fishing",
      pending: null,
    });
    expect(after.npcs[tom]?.location).toBe(world.npcs[tom]?.location);
  });

  it("emits waited with the minutes and the label", () => {
    const { events } = good(execWait(world, tom, 30, "fishing"));
    expect(events).toEqual([
      {
        id: "evt:1",
        type: "waited",
        time: at(360),
        actorId: tom,
        locationId: world.npcs[tom]?.location,
        minutes: 30,
        activity: "fishing",
      },
    ]);
  });

  it("uses the label it is given: fishing, sleeping, and so on", () => {
    for (const label of ["fishing", "sleeping", "resting"]) {
      expect(good(execWait(world, tom, 10, label)).world.npcs[tom]?.activity).toBe(label);
    }
  });

  it("calls it waiting when there is no label, or only spaces", () => {
    expect(good(execWait(world, tom, 10)).world.npcs[tom]?.activity).toBe("waiting");
    expect(good(execWait(world, tom, 10, "   ")).world.npcs[tom]?.activity).toBe("waiting");
  });

  it("trims the label and cuts a long one", () => {
    expect(good(execWait(world, tom, 10, "  sleeping  ")).world.npcs[tom]?.activity).toBe(
      "sleeping",
    );
    const long = good(execWait(world, tom, 10, "z".repeat(100))).world.npcs[tom]?.activity;
    expect(long).toBe("z".repeat(ACTIVITY_MAX_CHARS));
  });

  it("works for the player", () => {
    const { world: after } = good(execWait(world, PLAYER, 15, "resting"));
    expect(after.player).toMatchObject({ busyUntil: at(375), activity: "resting" });
  });

  it("leaves everyone else alone and does not change the world it was given", () => {
    const before = structuredClone(world);
    const { world: after } = good(execWait(world, tom, 30, "fishing"));
    expect(after.npcs[elda]).toBe(world.npcs[elda]);
    expect(world).toEqual(before);
  });
});

describe("waiting with the scheduler", () => {
  const waiting = good(execWait(world, tom, 30, "fishing")).world;

  it("keeps the actor busy until the time is up, then frees them as idle", () => {
    expect(tick(waiting, 29).npcs[tom]).toMatchObject({ busyUntil: at(390), activity: "fishing" });
    expect(tick(waiting, 30).npcs[tom]).toMatchObject({ busyUntil: null, activity: "idle" });
  });

  it("keeps them out of the due-to-think list while they wait", () => {
    expect(dueThinkers(waiting)).not.toContain(tom);
    expect(dueThinkers(tick(waiting, 29))).not.toContain(tom);
    expect(dueThinkers(tick(waiting, 30))).toContain(tom);
  });

  it("shows other villagers what they are doing", () => {
    const together = placeActor(waiting, elda, waiting.npcs[tom]?.location ?? tavern);
    const text = renderPerception(perceive(together, elda), buildNames(together, STARTER_NPCS));
    expect(text).toContain("Here with you: Tom (fishing)");
  });
});

describe("rejections", () => {
  it("is refused with busy while the actor is already busy", () => {
    const waiting = good(execWait(world, tom, 30, "fishing")).world;
    expect(execWait(waiting, tom, 10, "napping")).toEqual({
      ok: false,
      error: { code: "busy", message: "You are still busy with something else." },
    });
    const walking = good(execMoveTo(world, tom, tavern)).world;
    expect(execWait(walking, tom, 10, "x").ok).toBe(false);
  });

  it("leaves the world untouched when refused", () => {
    const waiting = good(execWait(world, tom, 30, "fishing")).world;
    execWait(waiting, tom, 10);
    expect(waiting.events).toHaveLength(1);
  });
});
