// The one place to tune conversations.

export const CONVERSATION_CONFIG = {
  /** A pair of villagers can't start another conversation until this many game minutes after their last one ended. */
  cooldownMinutes: 180,
  /** A conversation between villagers ends after this many lines. */
  maxTurns: 8,
  /** A conversation with the player ends after this many lines (the player's and the villager's together). */
  playerMaxTurns: 30,
  /** Game minutes each line takes: a conversation's next line comes at least this long after the last. */
  turnMinutes: 1,
  /** A conversation with no new line for this many game minutes ends (so a silent player can't hold a villager). */
  idleEndMinutes: 30,
  /** "On your mind" (spec 161): at most this many memories about other people... */
  gossipMax: 2,
  /** ...each at least this important... */
  gossipMinImportance: 5,
  /** ...and from at most this many game minutes ago. */
  gossipWindowMinutes: 24 * 60,
  /** How many of the player's lines a villager's memory of the conversation quotes (spec 169). */
  playerQuotesMax: 2,
  /** How long each quoted line of the player's may be, in characters. */
  playerQuoteMaxChars: 60,
  /** A conversation with the player is at least this important to remember (spec 169). */
  playerMemoryMinImportance: 6,
  /** How important a conversation between villagers is to remember until the model scores it. */
  memoryImportance: 4,
} as const;
