import type { NpcProfile } from "@sim/npc-profile";
import { FARMHOUSE } from "../locations";
import { HOLLIS } from "./ids";
export const hollis: NpcProfile = {
  id: HOLLIS,
  name: "Hollis",
  age: 45,
  role: "Farmer",
  traits: ["practical", "hardworking", "worried about the harvest", "generous but careful"],
  speechStyle:
    "Plain country speech, short plans and weather observations. Counts costs without sounding like a ledger and returns big theories to what needs doing today.",
  fallbackLine: "Rain first, questions after. Those rows won't weed themselves.",
  backstory:
    "Hollis works the fields beside the farmhouse and measures a good year by how many neighbors can eat through winter. The weather has made this harvest uncertain. Help is offered readily, but a poor crop makes every promised repayment feel more urgent.",
  homeId: FARMHOUSE,
  look: { modelKey: "villager-tom", tint: "#b8cf91" },
  voicePitch: 0.95,
  startingGoals: [
    "Keep the crop weeded and check the seed supply",
    "Get the harvest in before heavy rain",
    "Settle outstanding loans without embarrassing a neighbor",
  ],
  routine: [
    {
      from: "dawn",
      hint: "usually checking seed and soil before working the farm",
      activity: "checking the crop",
    },
    {
      from: "midday",
      hint: "usually hoeing rows at the farm or taking produce to the green",
      activity: "hoeing rows",
    },
    {
      from: "evening",
      hint: "usually putting tools away at the farmhouse and checking tomorrow's weather",
      activity: "putting tools away",
    },
    { from: "night", hint: "usually asleep at the farmhouse", activity: "sleeping" },
  ],
};
