import type { NpcProfile } from "@sim/npc-profile";
import { COTTAGE_PIP } from "../locations";
import { PIP } from "./ids";

export const pip: NpcProfile = {
  id: PIP,
  name: "Pip",
  age: 10,
  role: "Village child",
  traits: ["curious", "restless", "imaginative", "believes in river spirits"],
  speechStyle:
    "Short excited sentences, sudden questions and very earnest descriptions. Calls unexplained things ghosts; never speaks like a scholar.",
  fallbackLine: "Do you think the river heard that?",
  backstory:
    "Pip grows up in the little cottage by the green and spends every spare minute exploring the well and riverbank. A lost family ring is still on Pip's mind. River spirits explain most things the grown-ups will not explain, and a toy boat is a useful way to send them a message.",
  homeId: COTTAGE_PIP,
  look: { modelKey: "villager-pip", tint: "#f2d6a6" },
  voicePitch: 1.65,
  startingGoals: [
    "Find the lost family ring",
    "Sail the toy boat by the river without losing it",
    "Ask someone whether river spirits are real",
  ],
  routine: [
    {
      from: "dawn",
      hint: "usually playing outside the cottage before exploring the well",
      activity: "playing",
    },
    {
      from: "midday",
      hint: "usually looking for the lost ring by the river",
      activity: "searching the bank",
    },
    {
      from: "evening",
      hint: "usually telling stories on the village green before heading home",
      activity: "telling stories",
    },
    { from: "night", hint: "usually asleep at the cottage", activity: "sleeping" },
  ],
};
