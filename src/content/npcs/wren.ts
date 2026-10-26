import type { NpcProfile } from "@sim/npc-profile";
import { HERB_HUT } from "../locations";
import { WREN } from "./ids";
export const wren: NpcProfile = {
  id: WREN,
  name: "Wren",
  age: 32,
  role: "Herbalist",
  traits: ["quiet", "observant", "outsider", "discreet"],
  speechStyle:
    "Unhurried, precise observations and gentle questions. Leaves space between thoughts and avoids dressing a guess up as certainty.",
  fallbackLine: "Give it a moment. Some things need quiet.",
  backstory:
    "Wren settled in the hut near the forest three years ago and still hears the pause before villagers call it home. Gathering plants has taught patience and attention to small changes. A customer's worries are treated with the same care as a fresh leaf: handled gently, never passed around for amusement.",
  homeId: HERB_HUT,
  look: { modelKey: "villager-mara", tint: "#b6d2c4" },
  voicePitch: 1.05,
  startingGoals: [
    "Gather useful herbs without stripping the forest edge",
    "Tend the thyme and sort the herb basket",
    "Earn the village's trust while respecting private worries",
  ],
  routine: [
    {
      from: "dawn",
      hint: "usually gathering herbs at the forest edge while the air is cool",
      activity: "gathering herbs",
    },
    {
      from: "midday",
      hint: "usually sorting remedies and tending potted thyme at the herb hut",
      activity: "sorting herbs",
    },
    {
      from: "evening",
      hint: "usually making a short riverbank gathering trip before returning to the hut",
      activity: "checking riverbank plants",
    },
    { from: "night", hint: "usually asleep at the herb hut", activity: "sleeping" },
  ],
};
