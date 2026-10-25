import { PLAYER } from "@sim/actors";
import type { Fact, FactSubject } from "@sim/knowledge/facts";
import type { NameLookup } from "@sim/perception-text";
import type { WorldState } from "@sim/world";
import { mentionedSubjects, type SpeechParties } from "./candidates";

// Whether a line of speech really says what a fact says, checked in code after the claim-extraction model has matched
// it (found by the phase 0 gate, 197). A small model matches almost any line that mentions the relic to a relic fact,
// questions and denials included ("I've seen nothing since the relic went missing" read as "Mara took the relic"), and
// a valid claim teaches every listener. So a match only stands if the line's own words carry it:
// - questions are not claims: only the sentences that don't end in "?" are looked at (`assertedText`);
// - one sentence names every actor plus at least one thing/place, or every thing/place for an actor-free fact
//   ("I was taking care of it" names Mara but not the relic), and uses one of its cue words (`Fact.cues`, or the
//   statement's own words without names and small words), matched by stem ("argued", "arguing"), with the actors named
//   just before it ("I took the relic", not "The relic was taken last night, and I've been watching");
// - and the cue word is denied ("never took", "didn't take") exactly when the fact's statement is a denial.

/** Small words that never carry what a statement says. */
const SMALL_WORDS = new Set([
  "a",
  "about",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "been",
  "but",
  "by",
  "can",
  "could",
  "did",
  "do",
  "does",
  "for",
  "from",
  "he",
  "her",
  "here",
  "hers",
  "him",
  "his",
  "if",
  "in",
  "into",
  "is",
  "it",
  "its",
  "may",
  "might",
  "of",
  "on",
  "or",
  "she",
  "should",
  "so",
  "than",
  "that",
  "the",
  "their",
  "them",
  "then",
  "there",
  "these",
  "they",
  "this",
  "those",
  "to",
  "was",
  "were",
  "what",
  "when",
  "where",
  "which",
  "who",
  "will",
  "with",
  "would",
  "someone",
  "something",
  "somebody",
  "always",
  "last",
  "week",
  "very",
  "just",
]);

const NEGATIONS = new Set([
  "not",
  "no",
  "never",
  "nothing",
  "nobody",
  "none",
  "neither",
  "nor",
  "without",
  "cannot",
]);

/** "didn't", "dont", "can't", … */
const NEGATED_VERB =
  /^(\w+n't|dont|didnt|doesnt|isnt|wasnt|werent|arent|cant|couldnt|wont|wouldnt|hasnt|havent|hadnt)$/;

/** How many words before a cue word a "not" or "never" still denies it ("I never once took it"). */
const NEGATION_REACH = 3;

const isNegation = (word: string): boolean => NEGATIONS.has(word) || NEGATED_VERB.test(word);

/** Lowercase words, curly apostrophes made straight and a trailing "'s" dropped ("Mara's" → "mara"). O(length). */
export function wordsOf(text: string): string[] {
  const words =
    text
      .toLowerCase()
      .replaceAll(/[‘’]/g, "'")
      .match(/[\p{L}\p{N}']+/gu) ?? [];
  return words
    .map((word) => word.replace(/^'+|'+$/g, "").replace(/'s$/, ""))
    .filter((word) => word.length > 0);
}

/** The sentences of `line` that don't end in a question mark, joined; "" if every sentence is a question. O(length). */
export function assertedText(line: string): string {
  const sentences = line.match(/[^.!?]+[.!?]*/g) ?? [];
  return sentences
    .filter((sentence) => !sentence.includes("?"))
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 0)
    .join(" ");
}

function sentencesOf(text: string): string[] {
  return (text.match(/[^.!?]+[.!?]*/g) ?? []).map((sentence) => sentence.trim()).filter(Boolean);
}

/** Endings dropped to find a word's stem, longest first; "ied"/"ies" stand for a "y" ("carried" → "carry"). */
const ENDINGS = ["ing", "ied", "ies", "ed", "es", "s", "d"] as const;

/** The shortest stem an ending may leave ("owes" → "owe", never "ow" from "owes" by "es"). */
const MIN_STEM = 3;

/**
 * A word without its ending and a final "e": "argued", "argue" and "arguing" are all "argu"; "mill" and "miller" stay
 * apart. O(length).
 */
export function stemOf(word: string): string {
  for (const ending of ENDINGS) {
    if (word.endsWith(ending) && word.length - ending.length >= MIN_STEM) {
      const base = word.slice(0, -ending.length);
      return ending.startsWith("ie") ? `${base}y` : base.replace(/e$/, "");
    }
  }
  return word.length > MIN_STEM ? word.replace(/e$/, "") : word;
}

/** True if two words are the same word: equal, or with the same stem (`stemOf`). O(length). */
export function sameWord(a: string, b: string): boolean {
  return a === b || stemOf(a) === stemOf(b);
}

/** Every word of every display name and alias in the world ("old", "well", "mara", …). O(names). */
export function nameWords(world: WorldState, names: NameLookup): Set<string> {
  const words = new Set<string>();
  const add = (text: string | undefined) => {
    for (const word of wordsOf(text ?? "")) words.add(word);
  };
  for (const name of Object.values(names.actors)) add(name);
  for (const name of Object.values(names.objects)) add(name);
  for (const name of Object.values(names.locations)) add(name);
  for (const object of Object.values(world.objects))
    for (const alias of object.aliases ?? []) add(alias);
  for (const place of Object.values(world.graph.locations))
    for (const alias of place.aliases ?? []) add(alias);
  return words;
}

/** The words that say what `fact` says: its `cues`, or its statement's words that aren't names or small words. */
export function cueWords(fact: Fact, names: ReadonlySet<string>): string[] {
  if (fact.cues) return [...fact.cues];
  return wordsOf(fact.statement).filter(
    (word) => word.length >= 3 && !SMALL_WORDS.has(word) && !isNegation(word) && !names.has(word),
  );
}

const deniedAt = (words: readonly string[], index: number): boolean =>
  words.slice(Math.max(0, index - NEGATION_REACH), index).some(isNegation);

export interface SupportContext {
  readonly names: NameLookup;
  /** From `nameWords`; worked out once per batch of lines. */
  readonly nameWordSet: ReadonlySet<string>;
  readonly speech?: SpeechParties | undefined;
}

const isActor = (subject: FactSubject): boolean => subject === PLAYER || subject.startsWith("npc:");

/** Words that name the speaker ("I took it") or the one spoken to ("you took it"). */
const FIRST_PERSON_WORDS = new Set([
  "i",
  "i'm",
  "i've",
  "i'd",
  "i'll",
  "me",
  "my",
  "mine",
  "myself",
]);
const SECOND_PERSON_WORDS = new Set([
  "you",
  "you're",
  "you've",
  "you'd",
  "you'll",
  "your",
  "yours",
  "yourself",
]);

/** How many words before a cue word the actor doing it must be named ("it might have been Mara who took"). */
const ACTOR_REACH = 6;

/** True if `word` names `actor`: a word of their name, or "I" / "you" when they are the speaker / the one spoken to. */
function namesActor(word: string, actor: FactSubject, context: SupportContext): boolean {
  const name = context.names.actors[actor as keyof typeof context.names.actors];
  if (name !== undefined && wordsOf(name).includes(word)) return true;
  if (actor === context.speech?.speaker && FIRST_PERSON_WORDS.has(word)) return true;
  return actor === context.speech?.addressee && SECOND_PERSON_WORDS.has(word);
}

/**
 * True if every actor the fact is about is named in the few words before the cue word at `index`, so they are the
 * one doing it: "I took the relic", not "The relic was taken last night, and I've been watching". O(actors * reach).
 */
function actorsBefore(
  fact: Fact,
  words: readonly string[],
  index: number,
  context: SupportContext,
): boolean {
  const before = words.slice(Math.max(0, index - ACTOR_REACH), index);
  return fact.subjects
    .filter(isActor)
    .every((actor) => before.some((word) => namesActor(word, actor, context)));
}

/** Every actor plus one thing/place, or every thing/place for an actor-free fact. O(subjects). */
function namesSubjects(fact: Fact, named: ReadonlySet<string>): boolean {
  const things = fact.subjects.filter((subject) => !isActor(subject));
  return (
    fact.subjects.filter(isActor).every((actor) => named.has(actor)) &&
    (things.length === 0 ||
      (fact.subjects.some(isActor)
        ? things.some((thing) => named.has(thing))
        : things.every((thing) => named.has(thing))))
  );
}

/**
 * True if `line` itself says what `fact` says: some sentence that isn't a question names the fact's subjects (as
 * `mentionedSubjects` does, "I" being the speaker: every actor plus one thing/place, or all actor-free subjects) and uses a cue word,
 * with every actor named in the six words before it and the word denied exactly when the fact's statement is a denial. A fact with no cue words needs all its subjects named in one
 * sentence. Pure. Time O(sentences * (prefilter + words * cues)).
 */
export function lineSupportsFact(
  world: WorldState,
  line: string,
  fact: Fact,
  context: SupportContext,
): boolean {
  const cues = cueWords(fact, context.nameWordSet);
  const factIsDenial = wordsOf(fact.statement).some(isNegation);
  for (const sentence of sentencesOf(assertedText(line))) {
    const named = new Set(mentionedSubjects(world, sentence, context.names, context.speech));
    if (cues.length === 0) {
      if (fact.subjects.every((subject) => named.has(subject))) return true;
      continue;
    }
    if (!namesSubjects(fact, named)) continue;
    const words = wordsOf(sentence);
    const carried = words.some(
      (word, index) =>
        !SMALL_WORDS.has(word) &&
        cues.some((cue) => sameWord(word, cue)) &&
        deniedAt(words, index) === factIsDenial &&
        actorsBefore(fact, words, index, context),
    );
    if (carried) return true;
  }
  return false;
}
