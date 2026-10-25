import { describe, expect, it } from "vitest";
import { STOLEN_RELIC } from "@content/mysteries/stolen-relic";
import type { Fact } from "@sim/knowledge/facts";
import { factOf } from "@sim/knowledge/registry";
import { applyMysterySeed } from "@sim/mystery/apply";
import { buildNames } from "@sim/perception-text";
import type { WorldState } from "@sim/world";
import type { FactId } from "@shared/ids";
import { castList } from "../cast";
import { cast, elda, mara, tom, world } from "../test-support";
import { assertedText, cueWords, lineSupportsFact, nameWords, sameWord, wordsOf } from "./support";

const relicWorld = (): WorldState => applyMysterySeed(world(), STOLEN_RELIC);

function fact(w: WorldState, id: string): Fact {
  const found = factOf(w, id as FactId);
  if (!found) throw new Error(`no ${id}`);
  return found;
}

function supports(w: WorldState, line: string, id: string, speaker = mara, addressee = elda) {
  const names = buildNames(w, castList(cast));
  return lineSupportsFact(w, line, fact(w, id), {
    names,
    nameWordSet: nameWords(w, names),
    speech: { speaker, addressee },
  });
}

describe("assertedText", () => {
  it("drops questions and keeps the rest", () => {
    expect(assertedText("Did Mara take the relic?")).toBe("");
    expect(assertedText("Mara took it. Did you know?")).toBe("Mara took it.");
    expect(assertedText("Really?! Tom owes money.")).toBe("Tom owes money.");
  });
});

describe("wordsOf and sameWord", () => {
  it("lowercases, straightens apostrophes and drops 's", () => {
    expect(wordsOf("Mara’s belt, didn't she?")).toEqual(["mara", "belt", "didn't", "she"]);
  });

  it("matches words by stem, never by a shared start alone", () => {
    expect(sameWord("argued", "arguing")).toBe(true);
    expect(sameWord("owes", "owed")).toBe(true);
    expect(sameWord("carried", "carry")).toBe(true);
    expect(sameWord("mill", "miller")).toBe(false);
    expect(sameWord("the", "theft")).toBe(false);
    expect(sameWord("took", "tool")).toBe(false);
  });
});

describe("lineSupportsFact", () => {
  it("rejects the gate's leak: a denial that only mentions the relic", () => {
    const w = relicWorld();
    expect(
      supports(
        w,
        "I've seen no unusual activity since the relic went missing.",
        "fact:mara-took-relic",
      ),
    ).toBe(false);
  });

  it("rejects questions about a fact", () => {
    const w = relicWorld();
    expect(
      supports(w, "Did you see anything the night it went missing?", "fact:lantern-at-well", elda),
    ).toBe(false);
    expect(supports(w, "Did Mara take the relic?", "fact:mara-took-relic", elda)).toBe(false);
  });

  it("accepts a real confession, in other words", () => {
    const w = relicWorld();
    expect(supports(w, "I took the relic. I had to.", "fact:mara-took-relic")).toBe(true);
    expect(supports(w, "Mara stole the relic, I'm sure of it.", "fact:mara-took-relic", tom)).toBe(
      true,
    );
  });

  it("a denied cue word is not the fact, but it is its denial", () => {
    const w = relicWorld();
    expect(supports(w, "I never took the relic.", "fact:mara-took-relic")).toBe(false);
    expect(supports(w, "I didn't take the relic.", "fact:mara-took-relic")).toBe(false);
    expect(supports(w, "I never touched the relic.", "fact:mara-never-touched")).toBe(true);
    expect(supports(w, "I touched the relic.", "fact:mara-never-touched")).toBe(false);
  });

  it("a negation elsewhere in the sentence does not deny the cue word", () => {
    const w = relicWorld();
    expect(
      supports(w, "Elda, I owe the miller and I can't pay.", "fact:tom-owes-miller", tom),
    ).toBe(true);
  });

  it("needs everyone the fact is about, and one thing it is about, in the same sentence", () => {
    const w = relicWorld();
    expect(supports(w, "Someone stole something.", "fact:mara-took-relic", tom)).toBe(false);
    expect(supports(w, "Someone took the relic.", "fact:tom-took-relic", elda)).toBe(false);
    // Seen in a real run (seed 2, claims@2): Mara is named, but not as the one who took it.
    expect(
      supports(
        w,
        "The relic was indeed taken last night, and I've been keeping a close eye on the area.",
        "fact:mara-took-relic",
      ),
    ).toBe(false);
    expect(
      supports(
        w,
        "I've been told it might have been Mara who took the relic.",
        "fact:mara-took-relic",
        elda,
      ),
    ).toBe(true);
    // Seen in a real run: "taking care of it" names Mara but not the relic.
    expect(
      supports(w, "I've been the one taking care of it for so long.", "fact:mara-took-relic"),
    ).toBe(false);
  });

  it("every content fact's own statement supports it", () => {
    const w = relicWorld();
    for (const f of STOLEN_RELIC.facts) {
      expect(supports(w, f.statement, f.id, elda, tom), f.id).toBe(true);
    }
  });

  it("without cues, uses the statement's words minus names and small words", () => {
    const w = relicWorld();
    const names = nameWords(w, buildNames(w, castList(cast)));
    const plain: Fact = { ...fact(w, "fact:tom-owes-miller"), cues: undefined };
    expect(cueWords(plain, names)).toEqual(["owes", "miller", "money"]);
  });
});

it("requires every named thing/place for an actor-free fact, including the gate's vague hiding line", () => {
  const w = relicWorld();
  expect(
    supports(
      w,
      "I will tend to the chapel and keep the relic hidden until I decide what to do.",
      "fact:relic-under-well",
    ),
  ).toBe(false);
  expect(supports(w, "The relic is hidden.", "fact:relic-under-well")).toBe(false);
  expect(
    supports(
      w,
      "The relic is hidden under the loose stone of the old well.",
      "fact:relic-under-well",
    ),
  ).toBe(true);
});
