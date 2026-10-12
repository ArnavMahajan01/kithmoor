import type { ActorId } from "@sim/actors";
import type { NameLookup } from "@sim/perception-text";
import type { Relationship, RelationshipsOf } from "@sim/relationships";
import { block } from "../helpers";

// How the villager feels about the people in front of them, in words. The numbers behind it never reach the prompt:
// a model reads "you trust them" far better than "trust 4", and numbers invite it to do arithmetic instead of acting.

/** Each band applies from its `min` upward (or `max` downward); in between is no strong feeling. */
const TRUST_WORDS = [
  { min: 6, words: "you trust them completely" },
  { min: 2, words: "you trust them" },
  { max: -6, words: "you do not trust them at all" },
  { max: -2, words: "you do not trust them" },
] as const;

const AFFECTION_WORDS = [
  { min: 6, words: "you are very fond of them" },
  { min: 2, words: "you like them" },
  { max: -6, words: "you can't stand them" },
  { max: -2, words: "you dislike them" },
] as const;

function band(
  table: readonly ({ min: number; words: string } | { max: number; words: string })[],
  value: number,
): string | null {
  for (const entry of table) {
    if ("min" in entry && value >= entry.min) return entry.words;
    if ("max" in entry && value <= entry.max) return entry.words;
  }
  return null;
}

/** The feeling in words, such as "you trust them and you like them", or null when there is no strong feeling. O(1). */
export function feelingWords(
  relationship: Pick<Relationship, "trust" | "affection">,
): string | null {
  const parts = [
    band(TRUST_WORDS, relationship.trust),
    band(AFFECTION_WORDS, relationship.affection),
  ].filter((part): part is string => part !== null);
  return parts.length === 0 ? null : parts.join(" and ");
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * One line per person present, in the order given: their name, the feeling in words, and the villager's own note
 * ("- Tom: you trust them and you like them. Pours a fair drink."). Someone with no strong feeling and no note is left
 * out. "" when nobody is left, so the prompt leaves the section out. No numbers. Time O(P) for P people present.
 */
export function relationshipBlock(
  relationships: RelationshipsOf | undefined,
  presentActorIds: readonly ActorId[],
  names: NameLookup,
): string {
  const lines: string[] = [];
  for (const id of presentActorIds) {
    const relationship = relationships?.[id];
    if (!relationship) continue;
    const feeling = feelingWords(relationship);
    const note = relationship.note.trim();
    if (feeling === null && note === "") continue;
    const name = capitalize(names.actors[id] ?? "someone");
    const sentence = feeling === null ? "" : ` ${capitalize(feeling)}.`;
    const said = note === "" ? "" : ` ${/[.!?]$/.test(note) ? note : `${note}.`}`;
    lines.push(`- ${name}:${sentence}${said}`);
  }
  return block("How you feel about the people here", lines);
}
