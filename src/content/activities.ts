// How an activity looks in the game (specs 242 and 248). An activity is a free label ("fishing", "having a drink",
// or anything a model writes), so it is looked up by its words: the first word of the label found in this table
// decides. A label with no word here has no pose (the villager stands idle) and no icon. Only rendering reads this.

/** A clip a villager plays for an activity, if their model has one. */
export type ActivityPose = "sit" | "fish" | "sleep";

/** A small icon shown above the head during a long activity. Drawn in src/game/bubbles/activity-icons.ts. */
export type ActivityIcon = "fish" | "sleep" | "drink" | "bread" | "candle" | "hammer";

export interface ActivityLook {
  readonly pose?: ActivityPose;
  readonly icon?: ActivityIcon;
}

/** By a lowercase word of the activity label. */
export const ACTIVITY_LOOKS: Readonly<Record<string, ActivityLook>> = {
  fishing: { pose: "fish", icon: "fish" },
  fish: { pose: "fish", icon: "fish" },
  sleeping: { pose: "sleep", icon: "sleep" },
  asleep: { pose: "sleep", icon: "sleep" },
  napping: { pose: "sleep", icon: "sleep" },
  resting: { pose: "sit" },
  sitting: { pose: "sit" },
  drinking: { pose: "sit", icon: "drink" },
  drink: { pose: "sit", icon: "drink" },
  baking: { icon: "bread" },
  praying: { icon: "candle" },
  candles: { icon: "candle" },
  mending: { icon: "hammer" },
  repairing: { icon: "hammer" },
};
