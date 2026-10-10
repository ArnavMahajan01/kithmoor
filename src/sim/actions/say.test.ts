import { describe, expect, it } from "vitest";
import { locationId, npcId } from "@shared/ids";
import { PLAYER } from "../actors";
import { perceive, markPerceived } from "../perception";
import { dueThinkers, tick } from "../scheduler";
import { starterWorld } from "../test-world";
import { execMoveTo } from "./move-to";
import { execSay, SAY_MAX_CHARS } from "./say";
import { good, placeActor } from "./test-support";

const mara = npcId("npc:mara");
const tom = npcId("npc:tom");
const elda = npcId("npc:elda");
const chapel = locationId("loc:chapel");
const tavern = locationId("loc:tavern");
const at = (minute: number) => ({ day: 1, minute });

/** Mara and Tom at the chapel; Elda still at home. */
const together = placeActor(placeActor(starterWorld(), mara, chapel), tom, chapel);
const heard = (world: typeof together, who: typeof mara) =>
  perceive(world, who).heard.map((line) => line.text);

describe("execSay", () => {
  it("emits a said event with the text, where the speaker is, and no addressee by default", () => {
    const { events } = good(execSay(together, tom, "Morning, Mara."));
    expect(events).toEqual([
      {
        id: "evt:1",
        type: "said",
        time: at(360),
        actorId: tom,
        locationId: chapel,
        text: "Morning, Mara.",
        toId: null,
      },
    ]);
  });

  it("records who it is addressed to", () => {
    const { events } = good(execSay(together, tom, "Morning, Mara.", mara));
    expect(events[0]).toMatchObject({ type: "said", toId: mara });
  });

  it("is perceived by everyone at the location on their next look, and by nobody elsewhere", () => {
    const { world } = good(execSay(together, tom, "Morning, Mara."));
    expect(heard(world, mara)).toEqual(["Morning, Mara."]);
    expect(heard(world, elda)).toEqual([]);
    expect(heard(world, tom)).toEqual([]);
  });

  it("is heard by everyone there, not only by the person it is addressed to", () => {
    const crowd = placeActor(placeActor(together, PLAYER, chapel), elda, chapel);
    const { world } = good(execSay(crowd, tom, "Hello, Mara.", mara));
    expect(perceive(world, mara).heard[0]).toMatchObject({ speakerId: tom, text: "Hello, Mara." });
    expect(heard(world, elda)).toEqual(["Hello, Mara."]);
  });

  it("is heard once: after the listener looks, they don't hear it again", () => {
    const { world } = good(execSay(together, tom, "Morning, Mara."));
    const looked = markPerceived(world, mara, perceive(world, mara));
    expect(heard(looked, mara)).toEqual([]);
  });

  it("takes a minute, showing the speaker as talking", () => {
    const { world } = good(execSay(together, tom, "Hi."));
    expect(world.npcs[tom]).toMatchObject({
      busyUntil: at(361),
      activity: "talking",
      pending: null,
    });
    expect(dueThinkers(world)).not.toContain(tom);
    expect(tick(world, 1).npcs[tom]).toMatchObject({ busyUntil: null, activity: "idle" });
  });

  it("works for the player", () => {
    const { world, events } = good(execSay(starterWorld(), PLAYER, "Hello, everyone."));
    expect(events[0]).toMatchObject({ actorId: PLAYER, locationId: world.player.location });
    expect(world.player.busyUntil).toEqual(at(361));
  });
});

describe("trimming and the length limit", () => {
  const textOf = (text: string) => {
    const { events } = good(execSay(together, tom, text));
    return events[0] && events[0].type === "said" ? events[0].text : undefined;
  };

  it("uses a limit of 280 characters", () => {
    expect(SAY_MAX_CHARS).toBe(280);
  });

  it("cuts a longer line to 280 characters", () => {
    expect(textOf("a".repeat(300))).toBe("a".repeat(280));
    expect(textOf("a".repeat(281))).toBe("a".repeat(280));
  });

  it("keeps a line of exactly 280 characters as it is", () => {
    expect(textOf("b".repeat(280))).toBe("b".repeat(280));
  });

  it("trims spaces around the line, before counting", () => {
    expect(textOf("   hello   ")).toBe("hello");
    expect(textOf(` ${"c".repeat(280)} `)).toBe("c".repeat(280));
  });

  it("drops a space left dangling at the cut", () => {
    expect(textOf(`${"d".repeat(279)} tail`)).toBe("d".repeat(279));
  });

  it("never cuts a character in half", () => {
    const cut = textOf("😀".repeat(281));
    expect(Array.from(cut ?? "")).toHaveLength(280);
    expect(cut).toBe("😀".repeat(280));
  });
});

describe("always allowed", () => {
  it("refuses only a line that is blank once trimmed", () => {
    for (const blank of ["", "   ", "\n\t "]) {
      expect(execSay(together, tom, blank)).toEqual({
        ok: false,
        error: { code: "nothing_happens", message: "Nothing happens." },
      });
    }
    expect(together.events).toEqual([]);
  });

  it("lets a busy actor speak without disturbing what they are doing", () => {
    const walking = good(execMoveTo(together, mara, tavern)).world;
    const before = walking.npcs[mara];
    const { world } = good(execSay(walking, mara, "On my way!"));
    expect(world.npcs[mara]).toEqual(before);
    expect(world.events.at(-1)).toMatchObject({ type: "said", actorId: mara });
  });

  it("lets someone talk to an absent person; nobody addressed hears it, only those present do", () => {
    const { world } = good(execSay(together, tom, "Where is Elda?", elda));
    expect(heard(world, elda)).toEqual([]);
    expect(heard(world, mara)).toEqual(["Where is Elda?"]);
  });

  it("does not change the world it was given", () => {
    const before = structuredClone(together);
    execSay(together, tom, "Hi");
    expect(together).toEqual(before);
  });
});
