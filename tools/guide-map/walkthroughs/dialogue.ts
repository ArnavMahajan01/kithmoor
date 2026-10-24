import { createMockBrain } from "@brain/adapters/mock";
import { startingWorld } from "@bridge/starting-world";
import { createDialogueState } from "@bridge/dialogue-state";
import { STARTER_NPCS } from "@content/npcs";
import { createCast } from "@minds/cast";
import { replyToPlayer } from "@minds/conversation/player";
import { npcId, objectId } from "@shared/ids";
import { activeConversationOf } from "@sim/conversation/session";
import { applyPlayerCommand, playerSay } from "@sim/player/commands";
import type { Walkthroughs, WalkStep } from "./types";

export const DIALOGUE: Walkthroughs = {
  "22-dialogue/00-overview.md": {
    intro:
      "Tom offers his fishing rod. The same simulation used by the game waits for the player's acceptance.",
    async run() {
      const tom = npcId("npc:tom"),
        rod = objectId("obj:fishing-rod");
      let world = startingWorld(42, "stolen-relic");
      const npc = world.npcs[tom];
      if (!npc) throw new Error("Missing Tom");
      world = {
        ...world,
        npcs: { ...world.npcs, [tom]: { ...npc, location: world.player.location } },
        placements: { ...world.placements, [rod]: { heldBy: tom } },
      };
      const display = createDialogueState();
      const steps: WalkStep[] = [];
      const show = (title: string, text: string, code: string) => {
        display.observe(world, []);
        steps.push({
          title,
          text,
          code: [code],
          show: JSON.stringify({
            dialogue: display.snapshot(world).dialogue,
            rod: world.placements[rod],
          }),
          world,
        });
      };
      world = applyPlayerCommand(world, { type: "talk", to: tom }).world;
      const session = activeConversationOf(world, "player");
      if (!session) throw new Error("Missing session");
      show(
        "Confirmed conversation",
        "Only a session accepted by the simulation opens the panel.",
        "src/sim/player/commands.ts#startPlayerConversation",
      );
      const spoken = playerSay(world, session.id, "Could I borrow your rod?");
      if (!spoken.ok) throw new Error(spoken.error.message);
      world = spoken.value.world;
      show(
        "Player's line",
        "The raw line is recorded; prompt builders quote it as speech.",
        "src/sim/player/commands.ts#playerSay",
      );
      const brain = createMockBrain(() => ({
        say: "You can borrow it.",
        thought: "A helpful newcomer.",
        endConversation: true,
        offer: "fishing rod",
      }));
      world = (
        await replyToPlayer(world, session.id, brain, {
          cast: createCast(STARTER_NPCS),
          deferOffers: true,
        })
      ).world;
      show(
        "An offer, not a transfer",
        "Tom still holds the rod. His final line waits for an offer decision.",
        "src/minds/conversation/player.ts#replyToPlayer",
      );
      world = applyPlayerCommand(world, {
        type: "resolveOffer",
        conversationId: session.id,
        accept: true,
      }).world;
      show(
        "Accept",
        "The ordinary give validates the transfer. The session ends and Tom is released.",
        "src/sim/player/offers.ts#resolvePlayerOffer",
      );
      return steps;
    },
    questions: [
      {
        q: "When does an offered item move?",
        options: [
          "After Accept passes the sim checks",
          "While the model streams its name",
          "When the panel opens",
        ],
        answer: 0,
        why: "An offer proposes a transfer; the simulation validates it on acceptance.",
      },
      {
        q: "What can quick replies use?",
        options: [
          "The conversation and player's journal",
          "Every NPC's private memories",
          "The hidden mystery solution",
        ],
        answer: 0,
        why: "Suggestions must use only information available to the player.",
      },
    ],
  },
};
