// When the world says no, it says why, in words the villager can remember. Messages are plain English from the
// actor's point of view. No model is involved: the sim builds the text itself.

/** Every reason an action can be refused. A closed list: a new reason needs a message below. */
export const REJECTION_CODES = [
  "not_here",
  "not_holding",
  "too_heavy",
  "unreachable",
  "not_present",
  "hands_full",
  "nothing_happens",
  "unknown_place",
  "already_there",
  "busy",
  "already_holding",
  "closed",
  "full",
  "not_a_container",
  "recipient_hands_full",
  "not_free",
  "settled",
] as const;

export type RejectionCode = (typeof REJECTION_CODES)[number];

export interface Rejection {
  readonly code: RejectionCode;
  /** What the actor is told, e.g. "The relic isn't here." */
  readonly message: string;
}

/**
 * What each message needs to name. `thing`, `who`, and `place` are display text, not ids; use `objectPhrase`
 * for an object's name. Codes with nothing to name take an empty object.
 */
export interface RejectionDetails {
  not_here: { thing: string };
  not_holding: { thing: string };
  too_heavy: { thing: string };
  unreachable: { place: string };
  not_present: { who: string };
  hands_full: Record<string, never>;
  nothing_happens: Record<string, never>;
  unknown_place: Record<string, never>;
  already_there: { place: string };
  busy: Record<string, never>;
  already_holding: { thing: string };
  closed: { thing: string };
  full: { thing: string };
  not_a_container: { thing: string };
  recipient_hands_full: Record<string, never>;
  not_free: { who: string };
  settled: Record<string, never>;
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** "Saint's Relic" becomes "the saint's relic", for use in the middle of a sentence. */
export function objectPhrase(name: string): string {
  return `the ${name.toLowerCase()}`;
}

/** One message builder per code. Typed so that a missing code is a compile error. */
export const REJECTION_MESSAGES: {
  [C in RejectionCode]: (details: RejectionDetails[C]) => string;
} = {
  not_here: ({ thing }) => `${capitalize(thing)} isn't here.`,
  not_holding: ({ thing }) => `You aren't holding ${thing}.`,
  too_heavy: ({ thing }) => `${capitalize(thing)} is too heavy to pick up.`,
  unreachable: ({ place }) => `You can't find a way to ${place}.`,
  not_present: ({ who }) => `${capitalize(who)} isn't here.`,
  hands_full: () => "Your hands are full.",
  nothing_happens: () => "Nothing happens.",
  unknown_place: () => "You don't know where that is.",
  already_there: ({ place }) => `You are already at ${place}.`,
  busy: () => "You are still busy with something else.",
  already_holding: ({ thing }) => `You are already holding ${thing}.`,
  closed: ({ thing }) => `${capitalize(thing)} is closed.`,
  full: ({ thing }) => `${capitalize(thing)} is full.`,
  not_a_container: ({ thing }) => `You can't put things inside ${thing}.`,
  recipient_hands_full: () => "Their hands are full.",
  not_free: ({ who }) => `${capitalize(who)} is busy right now.`,
  settled: () => "The matter is already settled.",
};

/** Builds a rejection with its message. O(1). */
export function reject<C extends RejectionCode>(code: C, details: RejectionDetails[C]): Rejection {
  const build: (details: RejectionDetails[C]) => string = REJECTION_MESSAGES[code];
  return { code, message: build(details) };
}
