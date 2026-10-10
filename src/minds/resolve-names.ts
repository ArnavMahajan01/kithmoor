import type { LocationId, ObjectId } from "@shared/ids";
import { PLAYER, type ActorId } from "@sim/actors";

// The model writes names ("the rope", "the pub"); the world uses ids. This turns one into the other, or says it can't.
// Nothing here asks a model: matching is exact, then forgiving about case and small words, then aliases from content,
// then a small allowance for typos. If a name fits more than one thing equally well, it resolves to nothing: guessing
// would send a villager to the wrong place or hand over the wrong thing.

export interface NameCandidate<Id extends string> {
  readonly id: Id;
  readonly name: string;
  /** Other ways to say the name ("the pub" for the tavern). */
  readonly aliases?: readonly string[] | undefined;
}

const LEADING_WORDS = /^(?:the|a|an|some|my|your)\s+/;

/**
 * A name made easy to compare: lower case, spaces collapsed, punctuation at the ends dropped, and a leading
 * "the", "a", "an", "some", "my", or "your" removed. So "Rope", "the rope", and " rope. " all become "rope". O(length).
 */
export function normalizeName(name: string): string {
  const lowered = name
    .toLowerCase()
    .replace(/[\s\u00a0]+/g, " ")
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
  return lowered.replace(LEADING_WORDS, "");
}

/** The most typos a name of this length may have: none up to 4 letters, one up to 8, two beyond that. O(1). */
export function typoAllowance(length: number): number {
  if (length <= 4) return 0;
  return length <= 8 ? 1 : 2;
}

/**
 * How many single-letter edits (insert, delete, change) turn `a` into `b`. Two rows of the table at a time.
 * Time O(a.length * b.length), space O(min length). Names are a few words long.
 */
export function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  let previous = Array.from({ length: short.length + 1 }, (_, i) => i);
  for (let i = 1; i <= long.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= short.length; j += 1) {
      const substitution = (previous[j - 1] ?? 0) + (long[i - 1] === short[j - 1] ? 0 : 1);
      current.push(Math.min(substitution, (previous[j] ?? 0) + 1, (current[j - 1] ?? 0) + 1));
    }
    previous = current;
  }
  return previous[short.length] ?? 0;
}

/** Ids that match at one level; resolves only if exactly one distinct id does. */
function onlyOne<Id extends string>(matches: Set<Id>): Id | null | undefined {
  if (matches.size === 0) return undefined; // nothing matched here: try the next level
  if (matches.size === 1) return [...matches][0] ?? null;
  return null; // ambiguous: stop
}

/**
 * Finds the candidate a name refers to. In order: the exact name; the same name ignoring case, extra spaces, and a
 * leading "the"; an alias the same way; then the closest name or alias within a small number of typos. At each step,
 * if more than one candidate fits, the answer is null (ambiguous) and later steps are not tried. A blank name is null.
 * Time O(C * K * L²) for C candidates with K names each of length L; the cast and the world are small.
 */
export function resolveName<Id extends string>(
  name: string,
  candidates: readonly NameCandidate<Id>[],
): Id | null {
  const wanted = name.trim();
  const normalized = normalizeName(name);
  if (wanted === "" || normalized === "") return null;

  const exact = onlyOne(new Set(candidates.filter((c) => c.name === wanted).map((c) => c.id)));
  if (exact !== undefined) return exact;

  const byName = onlyOne(
    new Set(candidates.filter((c) => normalizeName(c.name) === normalized).map((c) => c.id)),
  );
  if (byName !== undefined) return byName;

  const byAlias = onlyOne(
    new Set(
      candidates
        .filter((c) => (c.aliases ?? []).some((alias) => normalizeName(alias) === normalized))
        .map((c) => c.id),
    ),
  );
  if (byAlias !== undefined) return byAlias;

  const allowance = typoAllowance(normalized.length);
  if (allowance === 0) return null;
  let best = allowance + 1;
  let closest = new Set<Id>();
  for (const candidate of candidates) {
    for (const text of [candidate.name, ...(candidate.aliases ?? [])]) {
      const distance = editDistance(normalized, normalizeName(text));
      if (distance < best) {
        best = distance;
        closest = new Set([candidate.id]);
      } else if (distance === best) {
        closest.add(candidate.id);
      }
    }
  }
  return best <= allowance ? (onlyOne(closest) ?? null) : null;
}

/** The object a name refers to, among `candidates`; null if none or ambiguous. */
export function resolveObject(
  name: string,
  candidates: readonly NameCandidate<ObjectId>[],
): ObjectId | null {
  return resolveName(name, candidates);
}

/** The person a name refers to, among `candidates`; null if none or ambiguous. */
export function resolveActor(
  name: string,
  candidates: readonly NameCandidate<ActorId>[],
): ActorId | null {
  return resolveName(name, candidates);
}

/** The place a name refers to, among `candidates`; null if none or ambiguous. */
export function resolveLocation(
  name: string,
  candidates: readonly NameCandidate<LocationId>[],
): LocationId | null {
  return resolveName(name, candidates);
}

/** What the player is called when a villager talks about them. */
export const PLAYER_ALIASES = [
  "the newcomer",
  "newcomer",
  "the player",
  "player",
  "the stranger",
  "stranger",
] as const;

/** The player as a candidate for `resolveActor`. */
export const PLAYER_CANDIDATE: NameCandidate<ActorId> = {
  id: PLAYER,
  name: "the newcomer",
  aliases: PLAYER_ALIASES,
};
