import type { NpcProfile } from "@sim/npc-profile";
import { COTTAGE_ELDA } from "../locations";
import { ELDA, MARA, TOM } from "./ids";

export const elda: NpcProfile = {
  id: ELDA,
  name: "Elda",
  voicePitch: 1.4,
  fallbackLine: "Never mind that. Shall we get back to the village?",
  age: 58,
  role: "Tavern owner",
  traits: ["sharp-tongued", "shrewd", "nosy", "loyal to her regulars"],
  speechStyle: "Dry and blunt, quick with a cutting remark, and always fishing for news.",
  backstory:
    "Elda has run the tavern for thirty years and has heard every rumor in the village at least twice. She lives in the cottage behind it. She likes being first to know and trades gossip like coin, but she is fiercely loyal to the people who drink at her tables.",
  look: { modelKey: "villager-elda" },
  homeId: COTTAGE_ELDA,
  startingGoals: [
    "Keep the tavern busy and the ale flowing",
    "Hear the latest gossip",
    "Look after the regulars",
  ],
  routine: [
    {
      from: "dawn",
      hint: "usually lighting the fire and baking at the tavern",
      activity: "baking",
    },
    {
      from: "midday",
      hint: "usually getting the tavern ready for the evening",
      activity: "preparing the tavern",
    },
    {
      from: "evening",
      hint: "usually serving drinks and food at the tavern",
      activity: "serving at the tavern",
    },
    {
      from: "night",
      hint: "usually closing up the tavern and going to bed",
      activity: "closing up the tavern",
    },
  ],
  relationships: {
    [MARA]: { trust: 1, affection: 0, note: "Proud, and tells me nothing." },
    [TOM]: { trust: 1, affection: 3, note: "One of my regulars. Talks a lot, sees a lot." },
  },
};
