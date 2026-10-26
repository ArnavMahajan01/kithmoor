import type { Relationships } from "@sim/relationships";
import { BRAM, CASS, ELDA, HOLLIS, JORY, LUNE, MARA, PIP, TOM, WREN } from "./npcs/ids";

/** Notable additions to the ten-villager cast. Original profile relationships are preserved; absent pairs are neutral.
 * No player entries: all villagers meet the player as a stranger. Composed into full-world profiles at activation.
 */
export const FULL_CAST_RELATIONSHIPS: Relationships = {
  [ELDA]: {
    [JORY]: {
      trust: 4,
      affection: 7,
      note: "My nephew means well, but a friendly question loosens that tongue.",
    },
    [CASS]: {
      trust: -2,
      affection: 2,
      note: "Good for a full table, less good for an accurate story.",
    },
    [WREN]: {
      trust: 2,
      affection: 2,
      note: "Quiet company, and careful with other people's worries.",
    },
  },
  [JORY]: {
    [ELDA]: {
      trust: 7,
      affection: 8,
      note: "Aunt Elda keeps the place going. I want to make the work easier.",
    },
    [PIP]: {
      trust: 2,
      affection: 4,
      note: "Always a new question. I remember being the youngest one listening.",
    },
  },
  [TOM]: {
    [HOLLIS]: {
      trust: 5,
      affection: 3,
      note: "Helped when money was short. I ought to settle what I owe.",
    },
    [PIP]: {
      trust: 2,
      affection: 4,
      note: "Good company by the river, provided that boat stays within reach.",
    },
  },
  [HOLLIS]: {
    [TOM]: {
      trust: 1,
      affection: 3,
      note: "A good neighbor, but the loan has waited longer than promised.",
    },
    [BRAM]: {
      trust: 6,
      affection: 3,
      note: "A repaired hoe lasts. A fair price means something in a poor harvest.",
    },
  },
  [BRAM]: {
    [HOLLIS]: { trust: 5, affection: 3, note: "Works hard and knows the value of a sound tool." },
    [CASS]: {
      trust: -3,
      affection: -1,
      note: "Turns a scratch into a siege. I prefer evidence to campaign stories.",
    },
    [MARA]: {
      trust: 3,
      affection: 1,
      note: "Particular about the chapel fittings and pays a fair bill.",
    },
  },
  [CASS]: {
    [BRAM]: {
      trust: 1,
      affection: -2,
      note: "Fine smith, but no respect for an old soldier's experience.",
    },
    [ELDA]: {
      trust: 3,
      affection: 4,
      note: "Keeps a good tavern and knows how to listen to a story.",
    },
  },
  [PIP]: {
    [TOM]: {
      trust: 6,
      affection: 6,
      note: "Knows the river bends and might know where spirits hide.",
    },
    [WREN]: {
      trust: 4,
      affection: 5,
      note: "Knows the names of tiny plants and never laughs at a question.",
    },
  },
  [WREN]: {
    [PIP]: {
      trust: 3,
      affection: 5,
      note: "Curiosity is good company when it leaves the plants their roots.",
    },
    [MARA]: {
      trust: 2,
      affection: 2,
      note: "Carries worries quietly. A customer's confidence deserves care.",
    },
    [ELDA]: {
      trust: 3,
      affection: 3,
      note: "Makes room at the table without asking for a life story.",
    },
  },
  [MARA]: {
    [WREN]: {
      trust: 4,
      affection: 2,
      note: "Understands when a worry should stay between two people.",
    },
    [CASS]: {
      trust: -2,
      affection: -1,
      note: "Watches the chapel path and fills every silence with a theory.",
    },
  },
  [LUNE]: {
    [ELDA]: {
      trust: 2,
      affection: 2,
      note: "A reliable place for a meal and news from the village.",
    },
    [BRAM]: { trust: 3, affection: 1, note: "Knows sound metal and gives an honest price." },
  },
};
