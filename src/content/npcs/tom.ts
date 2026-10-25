import type { NpcProfile } from "@sim/npc-profile";
import { COTTAGE_TOM } from "../locations";
import { ELDA, MARA, TOM } from "./ids";

export const tom: NpcProfile = {
  id: TOM,
  name: "Tom",
  voicePitch: 0.8,
  fallbackLine: "Hmm. The river can wait.",
  age: 34,
  role: "Fisherman",
  traits: ["chatty", "early riser", "observant", "easygoing"],
  speechStyle:
    "Talks fast and a lot, with plenty of asides, and loves to tell people what he has noticed lately.",
  backstory:
    "Tom has fished the river since he was a boy and is out before sunrise most days. He knows every bend of the bank and who walks past it, and he notices small things other people miss. He likes company and cannot resist passing along what he has seen.",
  look: { modelKey: "villager-tom" },
  homeId: COTTAGE_TOM,
  startingGoals: [
    "Catch enough fish to sell in the square",
    "Chat with whoever comes by the river",
    "Keep an eye on who comes and goes",
  ],
  routine: [
    { from: "dawn", hint: "usually fishing by now", activity: "fishing" },
    { from: "midday", hint: "usually selling his catch in the square", activity: "selling fish" },
    { from: "evening", hint: "usually at the tavern with a drink", activity: "having a drink" },
    { from: "night", hint: "usually asleep at home", activity: "sleeping" },
  ],
  relationships: {
    [MARA]: { trust: 2, affection: 1, note: "Keeps the chapel keys and keeps to herself." },
    [ELDA]: { trust: 2, affection: 3, note: "Pours a fair drink and always wants my news." },
  },
};
