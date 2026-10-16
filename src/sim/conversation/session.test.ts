import { describe, expect, it } from "vitest";
import { STARTER_NPCS } from "@content/npcs";
import { objectId } from "@shared/ids";
import { performAction } from "../actions/executor";
import { setPlan } from "../actions/plan-state";
import { good, holding, placeActor } from "../actions/test-support";
import { checkInvariants } from "../invariants";
import { memoriesOf } from "../memory/store";
import { recordObservations } from "../memory/observe";
import { buildNames } from "../perception-text";
import { dueThinkers, tick } from "../scheduler";
import type { WorldState } from "../world";
import { cooledDown } from "./cooldown";
import {
  activeConversationOf,
  endConversation,
  speakInConversation,
  startConversation,
} from "./session";
import { atChapel, CHAPEL, ELDA, MARA, SQUARE, TOM } from "./test-support";

const names = buildNames(atChapel(), STARTER_NPCS);

const say = (world: WorldState, who: typeof MARA, text: string, to?: typeof MARA) =>
  performAction(world, who, { type: "say", text, ...(to === undefined ? {} : { to }) }).world;

describe("starting a conversation (spec 156)", () => {
  it("a say to Tom starts a session, with that line first", () => {
    const world = say(atChapel(MARA, TOM), MARA, "Morning, Tom.", TOM);
    const conversation = activeConversationOf(world, TOM);
    expect(conversation).toMatchObject({
      participants: [MARA, TOM],
      locationId: CHAPEL,
      status: "active",
      lineCount: 1,
    });
    expect(conversation?.turns.map((turn) => [turn.speaker, turn.text])).toEqual([
      [MARA, "Morning, Tom."],
    ]);
    expect(world.npcs[MARA]?.inConversation).toBe(conversation?.id);
    expect(world.npcs[TOM]?.inConversation).toBe(conversation?.id);
    expect(world.events.at(-1)).toMatchObject({ type: "conversation_started", actorId: MARA });
    expect(checkInvariants(world)).toEqual([]);
  });

  it("pauses both plans", () => {
    let world = atChapel(MARA, TOM);
    world = setPlan(world, TOM, [{ type: "wait", minutes: 60, activity: "praying" }]);
    world = setPlan(world, MARA, [
      { type: "say", text: "Tom?", to: TOM },
      { type: "move_to", to: SQUARE },
    ]);
    world = tick(world, 0);
    expect(world.npcs[MARA]?.inConversation).not.toBeNull();
    expect(world.npcs[MARA]?.plan).toEqual([]);
    expect(world.npcs[TOM]?.plan).toEqual([]);
    expect(world.npcs[TOM]?.busyUntil).toBeNull();
  });

  it("speech to nobody in particular, or to the player, starts nothing", () => {
    expect(
      activeConversationOf(say(atChapel(MARA, TOM), MARA, "Lovely day."), MARA),
    ).toBeUndefined();
    const withPlayer = placeActor(atChapel(MARA), "player", CHAPEL);
    expect(
      activeConversationOf(say(withPlayer, MARA, "Hello.", "player" as never), MARA),
    ).toBeUndefined();
  });

  it("starts nothing with someone who is walking, elsewhere, or talked to them recently", () => {
    const walking = performAction(atChapel(MARA, TOM), TOM, { type: "move_to", to: SQUARE }).world;
    expect(activeConversationOf(say(walking, MARA, "Tom!", TOM), MARA)).toBeUndefined();
    const apart = placeActor(atChapel(MARA, TOM), TOM, SQUARE);
    expect(activeConversationOf(say(apart, MARA, "Tom!", TOM), MARA)).toBeUndefined();
    const recent = {
      ...atChapel(MARA, TOM),
      conversationCooldowns: { "npc:mara|npc:tom": atChapel().time },
    };
    expect(activeConversationOf(say(recent, MARA, "Tom!", TOM), MARA)).toBeUndefined();
  });

  it("joins a conversation already going on there", () => {
    let world = say(atChapel(MARA, TOM, ELDA), MARA, "Morning, Tom.", TOM);
    world = say(world, ELDA, "Tom, a word?", TOM);
    const conversation = activeConversationOf(world, ELDA);
    expect(conversation?.participants).toEqual([MARA, TOM, ELDA]);
    expect(world.npcs[ELDA]?.inConversation).toBe(conversation?.id);
    expect(checkInvariants(world)).toEqual([]);
  });
});

describe("speaking in a conversation (spec 158)", () => {
  it("adds a line marked with the conversation, to the other person", () => {
    const started = startConversation(atChapel(MARA, TOM), MARA, [TOM], CHAPEL);
    const spoken = good(
      speakInConversation(started.world, started.conversationId, TOM, "  Morning.  "),
    );
    expect(spoken.said).toMatchObject({
      text: "Morning.",
      toId: MARA,
      conversationId: started.conversationId,
    });
    expect(spoken.world.conversations[started.conversationId]?.lineCount).toBe(1);
  });

  it("refuses someone not in it, or a conversation that has ended", () => {
    const started = startConversation(atChapel(MARA, TOM, ELDA), MARA, [TOM], CHAPEL);
    expect(speakInConversation(started.world, started.conversationId, ELDA, "Hi").ok).toBe(false);
    const ended = endConversation(started.world, started.conversationId, "finished");
    expect(speakInConversation(ended, started.conversationId, TOM, "Hi").ok).toBe(false);
  });
});

describe("ending a conversation (spec 159)", () => {
  function talking() {
    const started = startConversation(atChapel(MARA, TOM, ELDA), MARA, [TOM], CHAPEL);
    const world = good(
      speakInConversation(started.world, started.conversationId, MARA, "Tom."),
    ).world;
    return { world, id: started.conversationId };
  }

  it("releases both, who think straight away, and starts their cooldown", () => {
    const { world, id } = talking();
    const ended = endConversation(world, id, "finished");
    expect(ended.conversations[id]).toMatchObject({
      status: "ended",
      endReason: "finished",
      turns: [],
      lineCount: 1,
    });
    expect(ended.npcs[MARA]?.inConversation).toBeNull();
    // Mara is still busy for the minute her line takes; then both are due.
    expect(dueThinkers(ended)).toContain(TOM);
    expect(dueThinkers(tick(ended, 1))).toEqual(expect.arrayContaining([MARA, TOM]));
    expect(cooledDown(ended, MARA, TOM)).toBe(false);
    expect(ended.events.at(-1)).toMatchObject({
      type: "conversation_ended",
      reason: "finished",
      lineCount: 1,
    });
    expect(checkInvariants(ended)).toEqual([]);
  });

  it("ends when one leaves", () => {
    const { world, id } = talking();
    const moved = placeActor(world, TOM, SQUARE);
    expect(tick(moved, 0, { checkInvariants: false }).conversations[id]?.endReason).toBe("left");
  });

  it("ends when the player speaks to one of them, or someone hands one of them something", () => {
    const { world, id } = talking();
    const withPlayer = placeActor(world, "player", CHAPEL);
    const spoken = performAction(withPlayer, "player", {
      type: "say",
      text: "Excuse me, Tom.",
      to: TOM,
    }).world;
    expect(spoken.conversations[id]?.endReason).toBe("interrupted");
    const gifted = performAction(holding(world, ELDA, objectId("obj:candle")), ELDA, {
      type: "give",
      objectId: objectId("obj:candle"),
      to: MARA,
    }).world;
    expect(gifted.conversations[id]?.endReason).toBe("interrupted");
  });

  it("ends when nobody has said anything for 30 minutes", () => {
    const { world, id } = talking();
    expect(tick(world, 29).conversations[id]?.status).toBe("active");
    expect(tick(world, 30).conversations[id]?.endReason).toBe("idle");
  });
});

describe("conversation memory (spec 160) and overhearing (spec 162)", () => {
  function fullConversation() {
    let world = say(atChapel(MARA, TOM, ELDA), MARA, "Morning, Tom.", TOM);
    const id = activeConversationOf(world, MARA)?.id;
    if (!id) throw new Error("no conversation");
    for (const [who, text] of [
      [TOM, "Morning, Mara."],
      [MARA, "Have you seen the relic?"],
      [TOM, "Not since Sunday."],
    ] as const) {
      world = good(speakInConversation(tick(world, 1), id, who, text)).world;
    }
    return { world: endConversation(world, id, "finished"), id };
  }

  it("each participant gets exactly one memory of the conversation", () => {
    const { world, id } = fullConversation();
    const after = recordObservations(world, names);
    for (const villager of [MARA, TOM]) {
      const about = memoriesOf(after, villager).filter((memory) => memory.conversationId === id);
      expect(about, villager).toHaveLength(1);
      expect(about[0]?.kind).toBe("conversation");
    }
    expect(memoriesOf(after, MARA).find((m) => m.kind === "conversation")?.text).toBe(
      "You talked with Tom at The Chapel (4 lines).",
    );
  });

  it("participants don't remember each line; the overhearer keeps one memory of the whole conversation", () => {
    const { world, id } = fullConversation();
    const after = recordObservations(world, names);
    const lines = (villager: typeof MARA) =>
      memoriesOf(after, villager).filter((memory) => memory.text.includes("Not since Sunday"));
    expect(lines(MARA)).toEqual([]);
    expect(lines(TOM)).toEqual([]);
    const overheard = memoriesOf(after, ELDA).filter((memory) => memory.conversationId === id);
    expect(overheard).toHaveLength(1);
    expect(overheard[0]?.text).toBe('Overheard Tom telling Mara: "Morning, Mara."');
    expect(overheard[0]?.sourceEventIds).toHaveLength(3);
  });

  it("keeps the overhearer's memories in time order when they do something between two lines", () => {
    // Found by a harness run: the overheard memory took the later line's time but stayed where it was in the stream.
    let world = say(atChapel(MARA, TOM, ELDA), MARA, "Morning, Tom.", TOM);
    const id = activeConversationOf(world, MARA)?.id;
    if (!id) throw new Error("no conversation");
    world = good(speakInConversation(tick(world, 1), id, TOM, "Morning, Mara.")).world;
    world = recordObservations(world, names);
    world = performAction(tick(world, 1), ELDA, {
      type: "pick_up",
      objectId: objectId("obj:candle"),
    }).world;
    world = recordObservations(tick(world, 1), names);
    world = good(speakInConversation(tick(world, 1), id, MARA, "Have you seen the relic?")).world;
    world = recordObservations(world, names);
    expect(checkInvariants(world)).toEqual([]);
    const elda = memoriesOf(world, ELDA);
    expect(elda.at(-1)?.conversationId).toBe(id);
    expect(elda.filter((memory) => memory.conversationId === id)).toHaveLength(1);
  });
});
