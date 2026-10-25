import type { NpcProfile } from "@sim/npc-profile";
import { COTTAGE_MARA } from "../locations";
import { ELDA, MARA, TOM } from "./ids";

export const mara: NpcProfile = {
  id: MARA,
  name: "Mara",
  voicePitch: 1.15,
  fallbackLine: "Let us speak of something else.",
  age: 41,
  role: "Chapel keeper",
  traits: ["careful", "proud", "soft-spoken", "dutiful"],
  speechStyle:
    "Speaks quietly and chooses each word with care. Never swears, rarely raises her voice, and goes still when she is asked something she does not like.",
  backstory:
    "Mara has kept the chapel for fifteen years, ever since her mother died and the keys passed to her. She lives alone in the cottage beside it and takes pride in the chapel's order and in the village's trust in her. She dislikes being questioned and dislikes being pitied even more.",
  look: { modelKey: "villager-mara" },
  homeId: COTTAGE_MARA,
  startingGoals: [
    "Open the chapel and tend its candles",
    "Keep the chapel in good order",
    "Keep the village's trust",
  ],
  routine: [
    {
      from: "dawn",
      hint: "usually opening the chapel and lighting its candles by now",
      activity: "tending the chapel",
    },
    {
      from: "midday",
      hint: "usually tidying and mending things around the chapel",
      activity: "tidying the chapel",
    },
    {
      from: "evening",
      hint: "usually closing the chapel and heading home",
      activity: "closing up the chapel",
    },
    { from: "night", hint: "usually asleep at home", activity: "sleeping" },
  ],
  relationships: {
    [TOM]: { trust: 1, affection: 1, note: "Means well, but tells everyone everything he sees." },
    [ELDA]: { trust: -1, affection: 0, note: "Asks too many questions." },
  },
};
