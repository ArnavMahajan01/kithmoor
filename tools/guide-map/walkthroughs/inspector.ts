import { createUiStore } from "../../../src/ui/state";
import { npcId } from "@shared/ids";
import type { Walkthroughs, WalkStep } from "./types";
export const INSPECTOR: Walkthroughs = {
  "23-mind-inspector/00-overview.md": {
    intro: "Select Tom and toggle the real UI store without changing the simulation.",
    run() {
      const store = createUiStore();
      const steps: WalkStep[] = [];
      const show = (title: string) =>
        steps.push({
          title,
          text: "Selection and visibility belong to the overlay.",
          code: ["src/ui/state.ts#createUiStore"],
          show: JSON.stringify({ selected: store.selectedNpc.value, panel: store.openPanel.value }),
        });
      show("No selection");
      store.selectNpc(npcId("npc:tom"));
      show("Select Tom");
      store.toggle("inspector");
      show("Open his panel");
      store.toggle("inspector");
      show("Close, retaining selection");
      return steps;
    },
    questions: [
      {
        q: "Does selecting Tom change his mind?",
        options: [
          "No, it only changes UI selection",
          "Yes, it sends a decision",
          "It pauses every villager",
        ],
        answer: 0,
        why: "Selection never sends a simulation command.",
      },
      {
        q: "Which key opens the inspector?",
        options: ["M", "T", "I"],
        answer: 0,
        why: "M toggles the inspector; T starts a conversation.",
      },
    ],
  },
};
