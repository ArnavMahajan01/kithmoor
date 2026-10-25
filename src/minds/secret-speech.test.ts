import { expect, it } from "vitest";
import { createMockBrain } from "@brain/adapters/mock";
import {
  STOLEN_RELIC,
  LANTERN_AT_MIDNIGHT,
  MARA_ARGUED_AGENT,
  RELIC_UNDER_WELL,
} from "@content/mysteries/stolen-relic";
import { applyMysterySeed } from "@sim/mystery/apply";
import { learn } from "@sim/knowledge/knowledge";
import { addSecret } from "@sim/knowledge/secrets";
import { startConversation } from "@sim/conversation/session";
import { playerSay } from "@sim/player/commands";
import { applyDecision } from "./decide/apply";
import { askReply, askTurn } from "./conversation/turns";
import { guardSecretSpeech } from "./secret-speech";
import { cast, mara, tom, world, decision } from "./test-support";

const leak = "The relic is hidden under the loose stone of the old well.";
const seeded = () => applyMysterySeed(world(), STOLEN_RELIC);
const evidence = () => {
  const w = learn(
    learn(seeded(), "player", LANTERN_AT_MIDNIGHT, "witnessed"),
    "player",
    MARA_ARGUED_AGENT,
    "witnessed",
  );
  return { ...w, time: { day: 3, minute: 600 } };
};
it("deflects spontaneous secret assertions and planned speech for any secret holder, while keeping ordinary lines/denials", () => {
  const w = seeded();
  expect(guardSecretSpeech(w, mara, leak, cast)).not.toBe(leak);
  expect(guardSecretSpeech(w, mara, "I never took the relic.", cast)).toBe(
    "I never took the relic.",
  );
  expect(guardSecretSpeech(w, tom, leak, cast)).toBe(leak);
  expect(
    guardSecretSpeech(addSecret(w, tom, RELIC_UNDER_WELL, "will_lie"), tom, leak, cast),
  ).not.toBe(leak);
  const applied = applyDecision(
    w,
    mara,
    decision({ say: leak, plan: [{ type: "say", text: leak }] }),
    cast,
  );
  expect(
    applied.npcs[mara]!.plan.filter((step) => step.type === "say").every(
      (step) => step.text !== leak,
    ),
  ).toBe(true);
});
it("permits only a day3+ direct relevant question with two nonsecret clues and nonnegative trust", () => {
  const w = evidence();
  expect(guardSecretSpeech(w, mara, leak, cast, "Where is the relic?")).toBe(leak);
  expect(guardSecretSpeech(w, mara, leak, cast)).not.toBe(leak);
  expect(guardSecretSpeech(w, mara, leak, cast, "How are you?")).not.toBe(leak);
  expect(
    guardSecretSpeech(
      { ...w, time: { ...w.time, day: 2 } },
      mara,
      leak,
      cast,
      "Where is the relic?",
    ),
  ).not.toBe(leak);
  expect(guardSecretSpeech(seeded(), mara, leak, cast, "Where is the relic?")).not.toBe(leak);
  const distrust = {
    ...w,
    relationships: {
      ...w.relationships,
      [mara]: { ...w.relationships[mara], player: { trust: -1, affection: 0, note: "" } },
    },
  };
  expect(guardSecretSpeech(distrust, mara, leak, cast, "Where is the relic?")).not.toBe(leak);
});
it("guards NPC turns and buffered player publication before either can expose a secret", async () => {
  let w = seeded();
  w = { ...w, player: { ...w.player, location: w.npcs[mara]!.location } };
  const started = startConversation(w, "player", [mara], w.player.location);
  const said = playerSay(started.world, started.conversationId, "Where is the relic?");
  if (!said.ok) throw Error(said.error.message);
  w = said.value.world;
  const conversation = w.conversations[started.conversationId]!;
  const reply = { say: leak, thought: "A quiet moment.", endConversation: false };
  const published: string[] = [];
  const result = await askReply(w, conversation, mara, createMockBrain({ reply: [reply] }), {
    cast,
    onSay: (text) => published.push(text),
  });
  expect(result.ok).toBe(true);
  expect(published).toHaveLength(1);
  expect(published[0]).not.toBe(leak);
  const turn = await askTurn(w, conversation, mara, createMockBrain({ turn: [reply] }), { cast });
  if (!turn.ok) throw Error(turn.error.message);
  expect(turn.value.say).not.toBe(leak);
});
