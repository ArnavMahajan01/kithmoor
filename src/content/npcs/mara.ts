import type { NpcProfile } from "@sim/npc-profile";
import { COTTAGE_MARA } from "../locations";
import { MARA } from "./ids";

export const mara: NpcProfile = {
  id: MARA,
  name: "Mara",
  age: 41,
  role: "Chapel keeper",
  traits: ["careful", "proud", "soft-spoken", "dutiful"],
  speechStyle:
    "Speaks quietly and chooses each word with care. Never swears, rarely raises her voice, and goes still when she is asked something she does not like.",
  backstory:
    "Mara has kept the chapel for fifteen years, ever since her mother died and the keys passed to her. She lives alone in the cottage beside it and takes pride in the chapel's order and in the village's trust in her. She dislikes being questioned and dislikes being pitied even more.",
  homeId: COTTAGE_MARA,
  startingGoals: [
    "Open the chapel and tend its candles",
    "Keep the chapel in good order",
    "Keep the village's trust in her",
  ],
};
