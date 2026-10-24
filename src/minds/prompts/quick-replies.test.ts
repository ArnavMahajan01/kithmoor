import { expect, it } from "vitest";
import { createMockBrain } from "@brain/adapters/mock";
import { starterWorld } from "@sim/test-world";
import { applyMysterySeed } from "@sim/mystery/apply";
import { STOLEN_RELIC } from "@content/mysteries/stolen-relic";
import { startConversation } from "@sim/conversation/session";
import { npcId } from "@shared/ids";
import { buildQuickRepliesPrompt, generateQuickReplies, QuickRepliesSchema } from "./quick-replies";

it("generates three player-priority options from only player-visible context", async () => {
  const world = applyMysterySeed(starterWorld(42), STOLEN_RELIC);
  expect(Object.keys(world.facts).length).toBeGreaterThan(0);
  const started = startConversation(world, "player", [npcId("npc:mara")], world.player.location);
  const session = started.world.conversations[started.conversationId];
  if (!session) throw new Error("Missing session");
  const prompt = buildQuickRepliesPrompt(started.world, session);
  for (const fact of Object.values(world.facts))
    expect(JSON.stringify(prompt)).not.toContain(fact?.statement ?? "nonexistent fact");
  const brain = createMockBrain((call) => {
    expect(call.purpose).toBe("quick-replies");
    return { options: ["How are you?", "What happened?", "Where should I look?"] };
  });
  expect(await generateQuickReplies(started.world, session, brain)).toHaveLength(3);
  expect(QuickRepliesSchema.safeParse({ options: ["x".repeat(61), "Hi", "Bye"] }).success).toBe(
    false,
  );
});

it("excludes private notes from the suggestion prompt", async () => {
  const { addNote } = await import("@sim/player/journal");
  const started = startConversation(
    starterWorld(42),
    "player",
    [npcId("npc:mara")],
    starterWorld(42).player.location,
  );
  const world = addNote(started.world, "PRIVATE-NOTE-DO-NOT-SEND");
  const session = world.conversations[started.conversationId];
  if (!session) throw new Error("Missing conversation");
  const prompt = buildQuickRepliesPrompt(world, session);
  expect(JSON.stringify(prompt)).not.toContain("PRIVATE-NOTE-DO-NOT-SEND");
  expect(prompt).toMatchSnapshot();
});
