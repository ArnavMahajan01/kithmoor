import { describe, expect, it } from "vitest";
import { createMockBrain } from "@brain/adapters/mock";
import { STARTER_NPCS } from "@content/npcs";
import { locationId, npcId } from "@shared/ids";
import { PLAYER } from "@sim/actors";
import { placeActor } from "@sim/actions/test-support";
import { activeConversationOf } from "@sim/conversation/session";
import { relicWorld } from "@sim/mystery/test-support";
import { applyPlayerCommand, playerSay } from "@sim/player/commands";
import { createCast } from "../cast";
import { replyToPlayer } from "../conversation/player";
import { decide } from "../decide/decide";
import { SECRET_MARKS } from "./blocks/known-facts";

// Spec 175: the culprit doesn't confess or act randomly guilty. Mara's prompts carry what she hides with the
// deny-or-deflect mark, the guilt that weighs on her, and her pinned goal. Nothing here forces a line on her.

const cast = createCast(STARTER_NPCS);
const MARA = npcId("npc:mara");
const CHAPEL = locationId("loc:chapel");

/** The "Who you are", "What you want to do today" and "What you know" blocks of a prompt. */
function culpritBlocks(text: string): string {
  return text
    .split("\n\n")
    .filter((part) => /^## (Who you are|What you want to do today|What you know)/.test(part))
    .join("\n\n");
}

describe("the culprit's prompts (spec 175)", () => {
  it("Mara's decision prompt says she may deny the relic, feels the guilt, and keeps it safe", async () => {
    let user = "";
    const brain = createMockBrain((call) => {
      user = call.messages.map((m) => m.content).join("\n\n");
      return { thought: "Quiet.", intent: "wait", say: null, plan: [] };
    });
    await decide(relicWorld(), MARA, brain, { cast });
    expect(user).toContain(`Mara took the relic from the chapel. ${SECRET_MARKS.will_lie}`);
    expect(user).toContain("the guilt sits heavy on you");
    expect(user).toContain("Keep the relic safe until you decide what's right");
    expect(culpritBlocks(user)).toMatchSnapshot();
  });

  it("Mara's reply to the player carries the same mark and guilt", async () => {
    let world = placeActor(placeActor(relicWorld(), MARA, CHAPEL), PLAYER, CHAPEL);
    world = applyPlayerCommand(world, { type: "talk", to: MARA }).world;
    const conversation = activeConversationOf(world, PLAYER);
    if (!conversation) throw new Error("no conversation");
    const said = playerSay(world, conversation.id, "Did you take the relic?");
    if (!said.ok) throw new Error(said.error.message);
    let user = "";
    const brain = createMockBrain((call) => {
      user = call.messages.map((m) => m.content).join("\n\n");
      return {
        say: "I keep the chapel. That is all.",
        endConversation: false,
        thought: "Careful.",
        offer: null,
      };
    });
    await replyToPlayer(said.value.world, conversation.id, brain, { cast });
    expect(user).toContain(`Mara took the relic from the chapel. ${SECRET_MARKS.will_lie}`);
    expect(user).toContain("the guilt sits heavy on you");
    expect(culpritBlocks(user)).toMatchSnapshot();
  });

  it("only the culprit gets a note", async () => {
    let user = "";
    const brain = createMockBrain((call) => {
      user = call.messages.map((m) => m.content).join("\n\n");
      return { thought: "Quiet.", intent: "wait", say: null, plan: [] };
    });
    await decide(relicWorld(), npcId("npc:tom"), brain, { cast });
    expect(user).not.toContain("guilt");
  });
});
