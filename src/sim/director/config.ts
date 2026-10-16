// All the director's settings in one place (specs 179, 180).
export const DIRECTOR_CONFIG = {
  /** Progress counts as stalled when it hasn't changed for this many days... */
  stallDays: 2,
  /** ...and only after this day, so the first days are the player's own. */
  quietUntilDay: 2,
  /** Nudges happen from this minute of the day (07:00), when villagers are up, never in the night. */
  nudgeFromMinute: 7 * 60,
  /** At most this many nudges a day. */
  nudgesPerDay: 1,
} as const;
