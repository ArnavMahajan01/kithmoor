import type { FactId, LocationId, ObjectId } from "@shared/ids";
import { compareStrings, entriesOf } from "@shared/records";
import { actorsAt, type ActorId } from "@sim/actors";
import type { Fact } from "@sim/knowledge/facts";
import { allFacts } from "@sim/knowledge/registry";
import type { NameLookup } from "@sim/perception-text";
import type { WorldState } from "@sim/world";

// Which facts a line of speech could be about, worked out in code before any model call (spec 147). A cheap keyword
// prefilter decides whether a line is worth checking at all, so small talk never costs a call; then at most
// `MAX_CANDIDATES` facts are offered to the model.

/** The most facts offered to the claim-extraction model in one call. */
export const MAX_CANDIDATES = 15;

/** Words that start a display name but say nothing about it ("the chapel" is found as "chapel"). */
const LEADING_ARTICLES = /^(the|a|an)\s+/;

/** Words too short to be a useful keyword on their own. */
const MIN_KEYWORD_CHARS = 3;

function keywordsFor(subject: string, world: WorldState, names: NameLookup): string[] {
  const words: string[] = [];
  const add = (text: string | undefined) => {
    const word = text?.toLowerCase().trim().replace(LEADING_ARTICLES, "");
    if (word && word.length >= MIN_KEYWORD_CHARS) words.push(word);
  };
  const lookup = names as {
    readonly actors: Readonly<Record<string, string | undefined>>;
    readonly objects: Readonly<Record<string, string | undefined>>;
    readonly locations: Readonly<Record<string, string | undefined>>;
  };
  add(lookup.actors[subject] ?? lookup.objects[subject] ?? lookup.locations[subject]);
  for (const alias of world.objects[subject as ObjectId]?.aliases ?? []) add(alias);
  for (const alias of world.graph.locations[subject as LocationId]?.aliases ?? []) add(alias);
  // The bare name in the id ("obj:relic" → "relic"), with dashes as spaces.
  add(subject.slice(subject.indexOf(":") + 1).replaceAll(/[-_]/g, " "));
  return words;
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** True if `keyword` appears in `text` as whole words, ignoring case. O(length). */
function mentions(text: string, keyword: string): boolean {
  return new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegExp(keyword)}($|[^\\p{L}\\p{N}])`, "iu").test(
    text,
  );
}

/** Who said a line and who it was said to, so "I" and "you" in it can count as naming them. */
export interface SpeechParties {
  readonly speaker?: ActorId | undefined;
  readonly addressee?: ActorId | null | undefined;
}

/** Words that mean the speaker ("I owe…", "my rod") or the one spoken to ("you took it"). */
const FIRST_PERSON = /(^|[^\p{L}])(i|i'm|i've|i'd|i'll|me|my|mine|myself)($|[^\p{L}])/iu;
const SECOND_PERSON = /(^|[^\p{L}])(you|you're|you've|your|yours|yourself)($|[^\p{L}])/iu;

/**
 * The subjects of any fact that `text` names: a villager's or object's or place's display name, an alias, or the name
 * in its id, as whole words, ignoring case and a leading "the". "I" (and "me", "my", …) names the speaker and "you" names
 * the one spoken to, if `speech` says who they are. Sorted. Time O(S * W * length) for S fact subjects with
 * W keywords each.
 */
export function mentionedSubjects(
  world: WorldState,
  text: string,
  names: NameLookup,
  speech: SpeechParties = {},
): string[] {
  const subjects = new Set<string>();
  for (const fact of allFacts(world)) for (const subject of fact.subjects) subjects.add(subject);
  const found = new Set<string>();
  for (const subject of subjects) {
    if (keywordsFor(subject, world, names).some((keyword) => mentions(text, keyword))) {
      found.add(subject);
    }
  }
  // Someone talking about themselves or to someone never says their own name ("I owe the miller", "you took it"), so
  // "I" stands for the speaker and "you" for the one spoken to, when they are a subject of some fact.
  if (speech.speaker !== undefined && subjects.has(speech.speaker) && FIRST_PERSON.test(text)) {
    found.add(speech.speaker);
  }
  if (speech.addressee != null && subjects.has(speech.addressee) && SECOND_PERSON.test(text)) {
    found.add(speech.addressee);
  }
  return [...found].sort(compareStrings);
}

/** The prefilter: true if the line names a subject of any fact, so it is worth asking the model about. */
export function worthChecking(
  world: WorldState,
  text: string,
  names: NameLookup,
  speech: SpeechParties = {},
): boolean {
  return mentionedSubjects(world, text, names, speech).length > 0;
}

/** Who and what is present at a place: the actors there, the place itself, and objects there or carried there. O(A + P). */
function presentSubjects(world: WorldState, locationId: LocationId): Set<string> {
  const present = new Set<string>([locationId]);
  const here = new Set<ActorId>(actorsAt(world, locationId).map((actor) => actor.id));
  for (const id of here) present.add(id);
  for (const [id, placement] of entriesOf(world.placements)) {
    if (
      ("at" in placement && placement.at === locationId) ||
      ("heldBy" in placement && here.has(placement.heldBy))
    ) {
      present.add(id);
    }
  }
  return present;
}

/**
 * The facts to offer the model for a line said at `locationId` (spec 147): mystery facts (clues) and facts about who or
 * what is present or named in the line. Facts about a named subject come first, then the rest, each most important
 * first and then by id; at most `MAX_CANDIDATES`. True and false facts alike, so a denial can be matched. Time
 * O(F log F + objects + the prefilter).
 */
export function claimCandidates(
  world: WorldState,
  text: string,
  locationId: LocationId,
  names: NameLookup,
  speech: SpeechParties = {},
): Fact[] {
  const named = new Set(mentionedSubjects(world, text, names, speech));
  const present = presentSubjects(world, locationId);
  const isNamed = (fact: Fact) => fact.subjects.some((subject) => named.has(subject));
  return allFacts(world)
    .filter((fact) => fact.clue || isNamed(fact) || fact.subjects.some((s) => present.has(s)))
    .sort(
      (a, b) =>
        Number(isNamed(b)) - Number(isNamed(a)) ||
        b.importance - a.importance ||
        compareStrings(a.id, b.id),
    )
    .slice(0, MAX_CANDIDATES);
}

/** The ids of some facts. */
export const idsOf = (facts: readonly Fact[]): FactId[] => facts.map((fact) => fact.id);
