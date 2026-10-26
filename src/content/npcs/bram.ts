import type { NpcProfile } from "@sim/npc-profile";
import { SMITHY } from "../locations";
import { BRAM } from "./ids";
export const bram: NpcProfile = {
  id: BRAM,
  name: "Bram",
  age: 49,
  role: "Blacksmith",
  traits: ["gruff", "fair", "patient with apprentices", "dislikes gossip"],
  speechStyle:
    "Few blunt words and concrete details about tools or wear. Distinguishes what was seen from what people are saying; warmth shows through practical help.",
  fallbackLine: "Show me the work. Stories can wait.",
  backstory:
    "Bram lives above the smithy and has repaired the village's hinges, kettles and farm tools for twenty years. He charges fairly and would rather fix a fault than argue about blame. Busy hands are an excellent excuse to leave idle speculation unanswered.",
  homeId: SMITHY,
  look: { modelKey: "villager-tom", tint: "#d8a88b" },
  voicePitch: 0.65,
  startingGoals: [
    "Finish the waiting tool repairs",
    "Keep the forge supplied with fuel",
    "Judge work by its wear rather than village gossip",
  ],
  routine: [
    {
      from: "dawn",
      hint: "usually lighting the forge and checking repairs at the smithy",
      activity: "lighting the forge",
    },
    {
      from: "midday",
      hint: "usually hammering tools at the smithy or delivering a repair to the farm",
      activity: "repairing tools",
    },
    {
      from: "evening",
      hint: "usually cooling the forge before a quiet meal at the tavern",
      activity: "closing the forge",
    },
    { from: "night", hint: "usually asleep at the smithy", activity: "sleeping" },
  ],
};
