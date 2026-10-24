import { startingWorld } from "@bridge/starting-world";
import { getJournal } from "@bridge/journal-view";
import { buildEndingView } from "@bridge/ending-view";
import { LANTERN_AT_MIDNIGHT } from "@content/mysteries/stolen-relic";
import { learn } from "@sim/knowledge/knowledge";
import { spreadRumor } from "@sim/knowledge/rumors";
import { applyPlayerCommand } from "@sim/player/commands";
import { npcId } from "@shared/ids";
import type { Walkthroughs, WalkStep } from "./types";
export const JOURNAL: Walkthroughs = {
  "24-journal/00-overview.md": {
    intro:
      "Build a player's investigation book with real visits, conversations, clues, rumors, private notes and code-judged accusations.",
    run() {
      let world = startingWorld(42, "stolen-relic");
      const tom = npcId("npc:tom"),
        mara = npcId("npc:mara"),
        steps: WalkStep[] = [];
      const show = (title: string, text: string, code: string) =>
        steps.push({ title, text, code: [code], show: JSON.stringify(getJournal(world)), world });
      show(
        "The player's book",
        "Only player records are returned. The spawn is already a visited place.",
        "src/bridge/journal-view.ts#getJournal",
      );
      const home = world.npcs[tom]?.location;
      if (!home) throw new Error("Missing Tom");
      world = applyPlayerCommand(world, { type: "setPlayerLocation", locationId: home }).world;
      world = applyPlayerCommand(world, { type: "talk", to: tom }).world;
      show(
        "Visit and meet",
        "A confirmed talk records Tom once, independently of the capped event log.",
        "src/sim/player/commands.ts#startPlayerConversation",
      );
      world = learn(world, "player", LANTERN_AT_MIDNIGHT, tom);
      show(
        "A verified clue",
        "Learning a true clue supplies its statement and first source.",
        "src/sim/knowledge/knowledge.ts#learn",
      );
      world = spreadRumor(world, {
        speaker: tom,
        statement: "The old well glows at night.",
        factId: null,
        category: "unverified",
        listeners: ["player"],
      }).world;
      show(
        "An unverified rumor",
        "Heard rumors remain separate from known facts.",
        "src/sim/knowledge/rumors.ts#spreadRumor",
      );
      world = applyPlayerCommand(world, {
        type: "addNote",
        text: "Ask Elda about the lantern.",
      }).world;
      show(
        "A private note",
        "Note content remains in the journal and is excluded from prompts.",
        "src/sim/player/journal.ts#addNote",
      );
      world = applyPlayerCommand(world, {
        type: "accuse",
        npc: mara,
        factIds: [LANTERN_AT_MIDNIGHT],
      }).world;
      show(
        "A suspicion",
        "Code returns suspected while required evidence is missing. The investigation remains open.",
        "src/sim/mystery/accusation.ts#judgeAccusation",
      );
      world = applyPlayerCommand(world, {
        type: "accuse",
        npc: tom,
        factIds: [LANTERN_AT_MIDNIGHT],
      }).world;
      steps.push({
        title: "A final ending",
        text: "A wrong accusation ends the run. Only now is the solution exposed.",
        code: ["src/bridge/ending-view.ts#buildEndingView"],
        show: JSON.stringify(buildEndingView(world)),
        world,
      });
      return steps;
    },
    questions: [
      {
        q: "Can a rumor become a verified clue just by being repeated?",
        options: [
          "No, code checks true known facts",
          "Yes, after three repeats",
          "Yes, when the player selects it",
        ],
        answer: 0,
        why: "The bridge filters clues through truth and player knowledge.",
      },
      {
        q: "Does suspected end the run?",
        options: ["No, keep gathering evidence", "Yes, it always ends", "Only after a model votes"],
        answer: 0,
        why: "Only final code outcomes expose the ending.",
      },
      {
        q: "Where do private notes go?",
        options: ["Journal state and future saves", "Every NPC's prompt", "The quick-reply prompt"],
        answer: 0,
        why: "Notes are explicitly excluded from model prompts.",
      },
    ],
  },
};
