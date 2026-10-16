import { npcId, locationId } from "@shared/ids";
import { PLAYER } from "@sim/actors";
import { activeConversationOf } from "@sim/conversation/session";
import { memoriesOf } from "@sim/memory/store";
import { describe, expect, it } from "vitest";
import {
  act,
  advance,
  askWithRetry,
  createLab,
  gather,
  night,
  nextTurn,
  playerCommand,
  playerLine,
  queueOrder,
  sayAndCheck,
  similarity,
  startTalk,
  thinkAll,
  thinkBroken,
  thinkOdd,
  skipTo,
  waitTwoDays,
  accuseVillager,
  giveUp,
} from "./lab";

const MARA = npcId("npc:mara");
const TOM = npcId("npc:tom");
const WELL = locationId("loc:well");

describe("the guide map lab", () => {
  it("starts at 06:00 with everyone at home and the stolen relic applied", () => {
    const lab = createLab();
    expect(lab.world.npcs[MARA]?.location).toBe("loc:cottage-mara");
    expect(Object.keys(lab.world.facts)).toHaveLength(11);
    expect(lab.world.mystery?.seedId).toBe("stolen-relic");
  });

  it("walks through the one front door, and reports refusals in words", () => {
    const walked = act(createLab(), MARA, { type: "move_to", to: WELL });
    expect(walked.note).toMatch(/^✓/);
    const refused = act(walked, MARA, { type: "move_to", to: WELL });
    expect(refused.note).toMatch(/^✗ Refused/);
    expect(advance(walked, 30).world.npcs[MARA]?.location).toBe(WELL);
  });

  it("lets everyone due think with scripted decisions, and records each call", async () => {
    const lab = await thinkAll(createLab());
    expect(lab.calls.filter((c) => c.purpose === "decision")).toHaveLength(3);
    expect(lab.world.events.some((e) => e.type === "thought")).toBe(true);
    expect(lab.calls[0]?.system).toContain("You are");
  });

  it("falls back when the model's replies are broken twice", async () => {
    const lab = await thinkBroken(createLab());
    expect(lab.calls[0]?.ok).toBe(false);
    expect(lab.calls[0]?.replies).toHaveLength(2);
  });

  it("asks the referee about a step the rules can't settle", async () => {
    const lab = await thinkOdd(createLab());
    expect(lab.calls.some((c) => c.purpose === "referee" && c.ok)).toBe(true);
  });

  it("retries once after a reply that isn't JSON", async () => {
    const lab = await askWithRetry(createLab());
    expect(lab.calls[0]?.ok).toBe(true);
    expect(lab.calls[0]?.replies).toHaveLength(2);
  });

  it("serves the player first in the queue", async () => {
    const order = await queueOrder();
    expect(order[0]).toBe("villager 1 (far)");
    expect(order[1]).toBe("you (player)");
  });

  it("measures similarity between texts", async () => {
    expect(await similarity("the old well", "the old well")).toBeCloseTo(1);
  });

  it("checks claims: a witness's line becomes a fact for listeners, a guess a rumour", async () => {
    let lab = gather(createLab(), WELL);
    lab = await sayAndCheck(
      lab,
      npcId("npc:elda"),
      "Someone had a lantern by the well last night, I'd bet.",
    );
    expect(lab.world.rumors).toHaveLength(1);
    lab = await sayAndCheck(advance(lab, 1), TOM, "I saw a lantern by the old well at midnight.");
    expect(lab.world.knowledge[MARA]?.["fact:lantern-at-well" as never]).toBeDefined();
    expect(lab.world.journal.clues).toHaveLength(1);
  });

  it("runs a conversation turn by turn, and leaves one memory each", async () => {
    let lab = startTalk(gather(createLab(), WELL), MARA, TOM);
    expect(activeConversationOf(lab.world, TOM)).toBeDefined();
    for (let i = 0; i < 6 && activeConversationOf(lab.world, TOM); i++) lab = await nextTurn(lab);
    expect(activeConversationOf(lab.world, TOM)).toBeUndefined();
    expect(memoriesOf(lab.world, TOM).some((m) => m.kind === "conversation")).toBe(true);
  });

  it("lets the player talk, get a reply, and be handed something", async () => {
    let lab = gather(createLab(), locationId("loc:river"));
    lab = playerCommand(lab, { type: "talk", to: TOM });
    expect(activeConversationOf(lab.world, PLAYER)).toBeDefined();
    lab = await playerLine(lab, "Could I borrow your rod?");
    expect(lab.calls.some((c) => c.purpose === "reply" && c.priority === "player")).toBe(true);
  });

  it("reflects at night", async () => {
    const lab = await night(await thinkAll(createLab()));
    expect(lab.world.npcs[MARA]?.goals).toContain("Start early tomorrow");
  });

  it("plays the mystery: the agent on day 3, a nudge when stuck, an accusation that ends it", () => {
    let lab = skipTo(createLab(), 3, 10 * 60 + 10);
    expect(lab.world.mystery?.timelineDone).toEqual(["agent-arrives", "agent-asks"]);
    expect(lab.world.mystery?.nudgeLog).toHaveLength(1);
    lab = accuseVillager(lab, MARA);
    expect(lab.note).toBe("You accused Mara: suspected.");
    lab = accuseVillager(lab, TOM);
    expect(lab.world.outcome).toBe("wrong");
    expect(giveUp(createLab()).world.outcome).toBe("abandoned");
  });

  it("lets the player get stuck for two days so the director nudges", () => {
    const lab = waitTwoDays(skipTo(createLab(), 2, 9 * 60));
    expect(lab.world.mystery?.nudgeLog.length).toBeGreaterThan(0);
  });
});
