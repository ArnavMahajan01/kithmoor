import { describe, expect, it } from "vitest";
import { factId } from "@shared/ids";
import type { Fact } from "@sim/knowledge/facts";
import { learn } from "@sim/knowledge/knowledge";
import { addFact } from "@sim/knowledge/registry";
import { addSecret } from "@sim/knowledge/secrets";
import {
  HAD_RELIC,
  LANTERN_AT_WELL,
  NEVER_TOUCHED,
  TOM_OWES,
  withFacts,
} from "@sim/knowledge/test-support";
import { mara, tom, world } from "../../test-support";
import { KNOWN_FACTS_MAX, knownFactsBlock } from "./known-facts";

describe("knownFactsBlock (spec 145)", () => {
  it("is empty when the villager knows nothing", () => {
    expect(knownFactsBlock(withFacts(world()), mara)).toBe("");
  });

  it("lists believed facts most important first and marks each kind of secret (snapshot)", () => {
    let w = withFacts(world());
    w = learn(w, mara, TOM_OWES.id, "seed");
    w = learn(w, mara, HAD_RELIC.id, "witnessed");
    w = learn(w, mara, LANTERN_AT_WELL.id, "seed");
    w = learn(w, mara, NEVER_TOUCHED.id, tom, false);
    w = addSecret(w, mara, HAD_RELIC.id, "will_lie");
    w = addSecret(w, mara, LANTERN_AT_WELL.id, "guarded");
    expect(knownFactsBlock(w, mara)).toMatchInlineSnapshot(`
      "## What you know
      - Mara had the relic. (you keep this to yourself; if anyone asks, you may deny it or change the subject)
      - Someone carried a lantern near the old well at midnight. (you keep this to yourself)
      - Tom owes money to the miller."
    `);
  });

  it("shows a shameful secret as kept to themselves, without permission to lie", () => {
    let w = learn(withFacts(world()), tom, TOM_OWES.id, "seed");
    w = addSecret(w, tom, TOM_OWES.id, "shame");
    expect(knownFactsBlock(w, tom)).toBe(
      "## What you know\n- Tom owes money to the miller. (you keep this to yourself)",
    );
  });

  it(`shows at most ${KNOWN_FACTS_MAX}, the most important`, () => {
    let w = world();
    for (let i = 1; i <= 12; i++) {
      const fact: Fact = {
        id: factId(`fact:f${String(i).padStart(2, "0")}`),
        statement: `Fact number ${i}.`,
        subjects: [mara],
        truth: true,
        importance: Math.min(10, i),
        clue: false,
      };
      w = learn(addFact(w, fact), mara, fact.id, "seed");
    }
    const lines = knownFactsBlock(w, mara).split("\n").slice(1);
    expect(lines).toHaveLength(KNOWN_FACTS_MAX);
    expect(lines[0]).toBe("- Fact number 10.");
    expect(lines).not.toContain("- Fact number 1.");
    expect(lines).not.toContain("- Fact number 2.");
  });
});
