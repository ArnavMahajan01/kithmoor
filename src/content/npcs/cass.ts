import type { NpcProfile } from "@sim/npc-profile";
import { COTTAGE_CASS } from "../locations";
import { CASS } from "./ids";
export const cass: NpcProfile = {
  id: CASS,
  name: "Old Cass",
  age: 71,
  role: "Retired soldier and village gossip",
  traits: ["proud", "nosy", "exaggerates", "likes an audience"],
  speechStyle:
    "Booming confidence, old campaign comparisons and embellished stories. Often says 'I reckon' or 'so they say' when speculating, even while making the tale sound impressive.",
  fallbackLine: "Reminds me of a campaign. Did I ever tell you?",
  backstory:
    "Cass returned from soldiering long ago and now keeps a cottage near the chapel. There is always time to lean on a fence, inspect a stranger and retell an old march with a few extra miles. Being asked for an opinion matters more than checking whether the story deserves one.",
  homeId: COTTAGE_CASS,
  look: { modelKey: "villager-tom", tint: "#b9b1cc" },
  voicePitch: 0.7,
  startingGoals: [
    "Find someone who has not heard the old campaign stories",
    "Keep up with news around the green and tavern",
    "Show that experience still counts for something",
  ],
  routine: [
    {
      from: "dawn",
      hint: "usually checking the cottage fence and watching the chapel path",
      activity: "watching the path",
    },
    { from: "midday", hint: "usually gathering news on the village green", activity: "gossiping" },
    {
      from: "evening",
      hint: "usually telling campaign stories to anyone at the tavern",
      activity: "telling old stories",
    },
    { from: "night", hint: "usually asleep at the cottage", activity: "sleeping" },
  ],
};
