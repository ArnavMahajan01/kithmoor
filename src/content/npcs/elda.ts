import type { NpcProfile } from "@sim/npc-profile";
import { COTTAGE_ELDA } from "../locations";
import { ELDA } from "./ids";

export const elda: NpcProfile = {
  id: ELDA,
  name: "Elda",
  age: 58,
  role: "Tavern owner",
  traits: ["sharp-tongued", "shrewd", "nosy", "loyal to her regulars"],
  speechStyle: "Dry and blunt, quick with a cutting remark, and always fishing for news.",
  backstory:
    "Elda has run the tavern for thirty years and has heard every rumor in the village at least twice. She lives in the cottage behind it. She likes being first to know and trades gossip like coin, but she is fiercely loyal to the people who drink at her tables.",
  homeId: COTTAGE_ELDA,
  startingGoals: [
    "Keep the tavern busy and the ale flowing",
    "Hear the latest gossip",
    "Look after her regulars",
  ],
};
