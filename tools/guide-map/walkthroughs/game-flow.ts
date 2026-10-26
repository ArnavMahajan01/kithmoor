import { nextControlHint } from "@ui/control-hint-text";
import { newGameOptions, parseGameSeed } from "@bridge/new-game";
import { latestTitleSave } from "@bridge/title-saves";
import type { SaveSlotSummary } from "@bridge/save-slots";
import type { Walkthroughs } from "./types";
export const GAME_FLOW: Walkthroughs = {
  "31-game-flow/00-overview.md": {
    intro:
      "Choose a run before the simulation starts, and keep save contents behind their validated display metadata.",
    run() {
      const slot: SaveSlotSummary = {
        slot: "auto",
        status: "valid",
        savedAt: "2026-10-26T02:00:00.000Z",
        meta: null,
      };
      return [
        {
          title: "Notice a new morning",
          text: "A forward dawn crossing shows the new day for two seconds. Sleep waits for its finished night; a loaded save does not repeat an old morning.",
          code: ["src/bridge/day-card.ts#crossedDawn"],
          show: "04:59 →05:00: Day N — Morning",
        },
        {
          title: "The village continues overnight",
          text: "The bed validates night and proximity. Ordinary ticks and NPC stages advance until06:00, finish reflections and save the awake world before revealing the morning.",
          code: ["src/bridge/sleep-runner.ts#runSleepTransition"],
          show: "night → ticks + decisions + conversations + reflection →06:00",
        },
        {
          title: "Hints remember being shown",
          text: "Only a matching activity can select an unseen hint. A previously shown movement hint is excluded, without pausing the game or forcing a tutorial.",
          code: ["src/ui/control-hint-text.ts#nextControlHint"],
          show: JSON.stringify(
            nextControlHint(["movement"], {
              movement: true,
              talk: false,
              journal: false,
              inspector: false,
              speed: false,
            }),
          ),
        },
        {
          title: "Check the chosen seed",
          text: "A whole unsigned32-bit seed creates the same starting world. The picker rejects invalid text before a worker starts, and the numeric boundary is checked again.",
          code: ["src/bridge/new-game.ts#parseGameSeed", "src/bridge/new-game.ts#newGameOptions"],
          show: JSON.stringify({ bad: parseGameSeed("1.5"), start: newGameOptions(42) }),
        },
        {
          title: "Damaged saves are not continued",
          text: "Validation status matters more than a slot's name. A damaged save cannot silently become the selected investigation.",
          code: ["src/bridge/title-saves.ts#latestTitleSave"],
          show: JSON.stringify(latestTitleSave([{ ...slot, status: "invalid" }])),
        },
        {
          title: "Leave only after the chosen save finishes",
          text: "Save and return awaits durable autosave storage. Cancel or storage failure keeps the investigation. Confirmed return disposes the world and terminates its worker.",
          code: ["src/bridge/title-saves.ts#latestTitleSave"],
          show: "confirm → save succeeds → world exits → static title",
        },
        {
          title: "Credit the creators",
          text: "The title and pause menu share a credit list. Coverage checks every retained third-party pack and shipped font, including icon author and derivative notices.",
          code: ["src/bridge/title-saves.ts#latestTitleSave"],
          show: "source → author → license → attribution",
        },
        {
          title: "A fresh arrival can be skipped",
          text: "A fresh world pauses for the public seed premise, then resumes when the intro is skipped or finished. Continue restores an existing run without repeating it.",
          code: ["src/game/states/title-state.ts#createTitleState"],
          show: "title → chosen seed → fixed premise → running world; Continue → saved world",
        },
      ];
    },
    questions: [
      {
        q: "When does the title create a worker?",
        options: [
          "It waits until a game is selected",
          "As soon as the logo appears",
          "Whenever save metadata is read",
        ],
        answer: 0,
        why: "Metadata loads independently. The world state owns the simulation client.",
      },
      {
        q: "Who makes Quit available?",
        options: [
          "A browser user-agent guess",
          "The desktop host's explicit callback",
          "The selected mystery",
        ],
        answer: 1,
        why: "A browser session must not pretend it can shut down a desktop application.",
      },
    ],
  },
};
