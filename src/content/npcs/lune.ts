import type { NpcProfile } from "@sim/npc-profile";
import { MARKET_STALL } from "../locations";
import { LUNE } from "./ids";
export const lune: NpcProfile = {
  id: LUNE,
  name: "Lune",
  age: 36,
  role: "Travelling peddler",
  traits: ["charming", "transactional", "well travelled", "careful about dubious goods"],
  speechStyle:
    "Warm greetings, neat bargains and questions that find out what the other person values. Speaks of a fair exchange without treating every sentence as a sales pitch.",
  fallbackLine: "Perhaps we can find a fair exchange.",
  backstory:
    "Lune travels between villages with a handcart of useful goods and news from the road. A lasting customer is worth more than a quick dishonest sale. There is a ready smile for strangers, but risky goods are left alone and valuable information is not given away as casually as the weather.",
  homeId: MARKET_STALL,
  look: { modelKey: "villager-mara", tint: "#e6b3ba" },
  voicePitch: 1.2,
  startingGoals: [
    "Set out the market goods and find willing customers",
    "Trade useful information for something of fair value",
    "Keep clear of goods with a doubtful owner",
  ],
  routine: [
    {
      from: "dawn",
      hint: "usually arriving from the road or arranging goods at the market stall",
      activity: "arranging wares",
    },
    {
      from: "midday",
      hint: "usually bargaining at the market and meeting people on the green",
      activity: "trading",
    },
    {
      from: "evening",
      hint: "usually securing the handcart and gathering road news at the tavern",
      activity: "packing the cart",
    },
    {
      from: "night",
      hint: "usually resting beside the secured cart at the market stall",
      activity: "sleeping",
    },
  ],
};
