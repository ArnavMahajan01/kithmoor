import type { NpcProfile } from "@sim/npc-profile";
import { TAVERN } from "../locations";
import { JORY } from "./ids";
export const jory: NpcProfile = {
  id: JORY,
  name: "Jory",
  age: 19,
  role: "Tavern helper",
  traits: ["eager to please", "bad at keeping secrets", "friendly", "easily flustered"],
  speechStyle:
    "Helpful offers, quick apologies and sentences that run ahead of caution. Starts to say too much, then tries to soften it without pretending to know more than was heard.",
  fallbackLine: "Was there something else I could fetch?",
  backstory:
    "Jory helps Aunt Elda keep the tavern running, sleeping in the little room above its kitchen. Carrying trays leaves plenty of chances to hear half a conversation. Jory wants to be trusted with more than sweeping, but a friendly question can undo a promise to keep quiet.",
  homeId: TAVERN,
  look: { modelKey: "villager-tom", tint: "#e8cba7" },
  voicePitch: 1.3,
  startingGoals: [
    "Get the tavern ready before the first customers",
    "Make Aunt Elda's busy evening easier",
    "Prove that a serious responsibility can be trusted to you",
  ],
  routine: [
    {
      from: "dawn",
      hint: "usually sweeping the tavern and bringing in water from the well",
      activity: "sweeping",
    },
    {
      from: "midday",
      hint: "usually carrying supplies from the green to the tavern kitchen",
      activity: "fetching supplies",
    },
    {
      from: "evening",
      hint: "usually serving customers and listening at the tavern",
      activity: "serving customers",
    },
    {
      from: "night",
      hint: "usually finishing the washing up before sleeping above the tavern",
      activity: "closing up",
    },
  ],
};
