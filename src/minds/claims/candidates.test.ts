import { describe, expect, it } from "vitest";
import { factId, objectId } from "@shared/ids";
import type { Fact } from "@sim/knowledge/facts";
import { addFact } from "@sim/knowledge/registry";
import {
  CHAPEL,
  HAD_RELIC,
  LANTERN_AT_WELL,
  NEVER_TOUCHED,
  RELIC,
  TOM_OWES,
  WELL,
  withFacts,
} from "@sim/knowledge/test-support";
import { buildNames } from "@sim/perception-text";
import { castList } from "../cast";
import { cast, mara, moveNpc, tom, world } from "../test-support";
import { claimCandidates, MAX_CANDIDATES, mentionedSubjects, worthChecking } from "./candidates";

const w = withFacts(world());
const names = buildNames(w, castList(cast));

describe("the keyword prefilter (spec 147)", () => {
  it("lets through lines that name a fact's subject by name, alias, or id", () => {
    expect(worthChecking(w, "Have you seen Mara today?", names)).toBe(true);
    expect(worthChecking(w, "The charm is gone!", names)).toBe(true);
    expect(worthChecking(w, "Someone was by the well.", names)).toBe(true);
    expect(mentionedSubjects(w, "The RELIC and the lamp", names)).toEqual([
      objectId("obj:lantern"),
      RELIC,
    ]);
  });

  it("skips small talk", () => {
    for (const line of [
      "Good morning!",
      "Lovely weather for fishing.",
      "I could do with an ale.",
      "Well met, friend.".replace("Well", "Fair"),
      "Bless you.",
    ]) {
      expect(worthChecking(w, line, names), line).toBe(false);
    }
  });

  it("counts 'I' as naming the speaker and 'you' as naming the one spoken to", () => {
    expect(worthChecking(w, "I owe the miller money.", names)).toBe(false);
    expect(worthChecking(w, "I owe the miller money.", names, { speaker: tom })).toBe(true);
    expect(mentionedSubjects(w, "My debts are my own.", names, { speaker: tom })).toEqual([tom]);
    expect(
      mentionedSubjects(w, "You took it, didn't you?", names, { speaker: tom, addressee: mara }),
    ).toEqual([mara]);
    // Small talk from someone who is a fact's subject still costs nothing.
    expect(worthChecking(w, "Lovely weather.", names, { speaker: tom, addressee: mara })).toBe(
      false,
    );
    // "I" only names someone a fact is about.
    expect(worthChecking(world(), "I owe the miller money.", names, { speaker: tom })).toBe(false);
  });

  it("matches whole words only", () => {
    expect(worthChecking(w, "Tomorrow, perhaps.", names)).toBe(false);
    expect(worthChecking(w, "The wellspring is dry.", names)).toBe(false);
  });

  it("never lets anything through when there are no facts", () => {
    expect(worthChecking(world(), "Mara took the relic from the chapel.", names)).toBe(false);
  });
});

describe("claimCandidates", () => {
  it("offers clues and facts about who or what is present or named, named first, then by importance", () => {
    const here = moveNpc(moveNpc(w, mara, CHAPEL), tom, CHAPEL);
    const ids = claimCandidates(here, "Tom looks worried.", CHAPEL, names).map((fact) => fact.id);
    expect(ids).toEqual([TOM_OWES.id, HAD_RELIC.id, LANTERN_AT_WELL.id, NEVER_TOUCHED.id]);
  });

  it("leaves out facts that are neither clues nor about anyone or anything here or named", () => {
    const ids = claimCandidates(w, "Nice day by the well.", WELL, names).map((fact) => fact.id);
    // The well is named, so the lantern fact comes first; the relic fact is a clue; Tom's debt is left out.
    expect(ids).toEqual([LANTERN_AT_WELL.id, HAD_RELIC.id]);
  });

  it(`offers at most ${MAX_CANDIDATES}`, () => {
    let many = w;
    for (let i = 1; i <= 20; i++) {
      const fact: Fact = {
        id: factId(`fact:clue-${i}`),
        statement: `Clue ${i}.`,
        subjects: [RELIC],
        truth: true,
        importance: 5,
        clue: true,
      };
      many = addFact(many, fact);
    }
    expect(claimCandidates(many, "The relic!", CHAPEL, names)).toHaveLength(MAX_CANDIDATES);
  });
});
