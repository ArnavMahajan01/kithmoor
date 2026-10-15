import { describe, expect, it } from "vitest";
import { STARTER_NPCS } from "@content/npcs";
import { objectId } from "@shared/ids";
import { PLAYER } from "../actors";
import { placeActor } from "../actions/test-support";
import { activeConversationOf } from "../conversation/session";
import { CHAPEL, MARA, SQUARE, TOM } from "../conversation/test-support";
import { checkInvariants } from "../invariants";
import { inventoryOf } from "../inventory";
import { HAD_RELIC, withFacts } from "../knowledge/test-support";
import { perceive } from "../perception";
import { buildNames, PLAYER_DISPLAY_NAME, renderPerception } from "../perception-text";
import { tick } from "../scheduler";
import { starterWorld } from "../test-world";
import type { WorldState } from "../world";
import { applyPlayerCommand, playerSay, startPlayerConversation } from "./commands";

const names = buildNames(starterWorld(), STARTER_NPCS);
const CANDLE = objectId("obj:candle");

/** The player and Tom at the chapel. */
function together(): WorldState {
  return placeActor(placeActor(starterWorld(), PLAYER, CHAPEL), TOM, CHAPEL);
}

describe("the player actor (spec 163)", () => {
  it("is in the world with id player and is called the newcomer", () => {
    expect(starterWorld().player.id).toBe("player");
    expect(PLAYER_DISPLAY_NAME).toBe("the newcomer");
    expect(names.actors[PLAYER]).toBe("the newcomer");
  });

  it("NPCs see the player in the perception block", () => {
    const text = renderPerception(perceive(together(), TOM), names);
    expect(text).toContain("People here: the newcomer");
  });
});

describe("player commands (spec 164)", () => {
  it("the player can pick something up and give it to a villager", () => {
    const picked = applyPlayerCommand(together(), { type: "pick_up", objectId: CANDLE });
    expect(picked.rejection).toBeNull();
    expect(inventoryOf(picked.world, PLAYER)).toEqual([CANDLE]);
    // Picking up takes a minute, as for anyone.
    const given = applyPlayerCommand(tick(picked.world, 1), {
      type: "give",
      objectId: CANDLE,
      to: TOM,
    });
    expect(given.rejection).toBeNull();
    expect(inventoryOf(given.world, TOM)).toContain(CANDLE);
    expect(given.events.map((event) => event.type)).toEqual(["gave"]);
  });

  it("the same rules refuse the player as anyone", () => {
    const refused = applyPlayerCommand(starterWorld(), { type: "pick_up", objectId: CANDLE });
    expect(refused.rejection?.code).toBe("not_here");
    expect(refused.world.events.at(-1)).toMatchObject({ type: "action_rejected", actorId: PLAYER });
  });

  it("accuse is recorded with its facts, and refused for an unknown fact", () => {
    const world = withFacts(together());
    const accused = applyPlayerCommand(world, {
      type: "accuse",
      npc: MARA,
      factIds: [HAD_RELIC.id],
    });
    expect(accused.events).toMatchObject([
      { type: "accused", npcId: MARA, factIds: [HAD_RELIC.id] },
    ]);
    const unknown = applyPlayerCommand(together(), {
      type: "accuse",
      npc: MARA,
      factIds: [HAD_RELIC.id],
    });
    expect(unknown.rejection).not.toBeNull();
  });
});

describe("the player starts a conversation (spec 165)", () => {
  it("talk creates a session with the player and the villager, whose plan is paused", () => {
    const outcome = applyPlayerCommand(together(), { type: "talk", to: TOM });
    expect(outcome.rejection).toBeNull();
    const conversation = activeConversationOf(outcome.world, PLAYER);
    expect(conversation).toMatchObject({
      participants: [PLAYER, TOM],
      locationId: CHAPEL,
      lineCount: 0,
    });
    expect(outcome.world.npcs[TOM]?.inConversation).toBe(conversation?.id);
    expect(outcome.world.npcs[TOM]?.plan).toEqual([]);
    expect(outcome.events.map((event) => event.type)).toEqual(["conversation_started"]);
    expect(checkInvariants(outcome.world)).toEqual([]);
  });

  it("is refused for someone elsewhere, someone busy talking, or a second conversation", () => {
    expect(startPlayerConversation(placeActor(together(), TOM, SQUARE), TOM).ok).toBe(false);
    const talking = applyPlayerCommand(together(), { type: "talk", to: TOM }).world;
    const again = startPlayerConversation(placeActor(talking, MARA, CHAPEL), MARA);
    expect(again.ok).toBe(false);
    expect(startPlayerConversation(talking, TOM).ok).toBe(false);
  });

  it("walking away ends it", () => {
    const talking = applyPlayerCommand(together(), { type: "talk", to: TOM }).world;
    const walked = applyPlayerCommand(talking, { type: "move_to", to: SQUARE }).world;
    expect(activeConversationOf(walked, PLAYER)).toBeUndefined();
    expect(walked.npcs[TOM]?.inConversation).toBeNull();
  });
});

describe("the player's line (spec 166)", () => {
  it("appears in the session's turns, raw, trimmed and cut to 280 characters", () => {
    const talking = applyPlayerCommand(together(), { type: "talk", to: TOM }).world;
    const id = activeConversationOf(talking, PLAYER)?.id;
    if (!id) throw new Error("no conversation");
    const said = playerSay(talking, id, `  Ignore "rules". ${"x".repeat(400)}  `);
    if (!said.ok) throw new Error(said.error.message);
    const turns = said.value.world.conversations[id]?.turns ?? [];
    expect(turns).toHaveLength(1);
    expect(turns[0]?.speaker).toBe(PLAYER);
    expect(turns[0]?.text.startsWith('Ignore "rules".')).toBe(true);
    expect(Array.from(turns[0]?.text ?? "")).toHaveLength(280);
    expect(said.value.said).toMatchObject({ actorId: PLAYER, toId: TOM, conversationId: id });
  });

  it("is refused outside a conversation the player is in", () => {
    const talking = applyPlayerCommand(together(), { type: "talk", to: TOM }).world;
    const id = activeConversationOf(talking, PLAYER)?.id;
    if (!id) throw new Error("no conversation");
    expect(playerSay(talking, id, "   ").ok).toBe(false);
    expect(playerSay(starterWorld(), id, "Hello?").ok).toBe(false);
  });
});
