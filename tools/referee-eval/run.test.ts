import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createMockBrain, mockFailure, type MockHandler } from "@brain/adapters/mock";
import { brainError } from "@brain/errors";
import { PROPERTY_NAMES } from "@sim/properties";
import { checkInvariants } from "@sim/invariants";
import type { RefereeVerdict } from "@minds/referee/schema";
import { REFEREE_PURPOSE } from "@minds/referee/referee";
import { buildCaseWorld, parseCases, requestFor, STARTER_NPC_IDS, type RefereeCase } from "./cases";
import { formatTable, runCase, runRefereeEval } from "./run";

const fixtures: unknown = JSON.parse(
  readFileSync(new URL("../fixtures/referee-cases.json", import.meta.url), "utf8"),
);
const cases = parseCases(fixtures);
const byId = (id: string): RefereeCase => {
  const found = cases.find((c) => c.id === id);
  if (!found) throw new Error(`no case ${id}`);
  return found;
};

/** Everything the referee was shown, system and user messages together. */
const askedText = (call: { readonly messages: readonly { readonly content: string }[] }): string =>
  call.messages.map((m) => m.content).join("\n");

const verdict = (overrides: Partial<RefereeVerdict> = {}): RefereeVerdict => ({
  possible: true,
  reason: "Fine.",
  steps: [],
  propertyChanges: [],
  narration: "",
  ...overrides,
});

describe("the referee cases", () => {
  it("has about twenty cases with unique ids, including the four the spec names", () => {
    expect(cases.length).toBeGreaterThanOrEqual(20);
    expect(new Set(cases.map((c) => c.id)).size).toBe(cases.length);
    const wade = byId("wade-river-ring");
    const fly = byId("fly-over-chapel");
    const dig = byId("dig-oak-bare-hands");
    const lock = byId("break-lock-with-shovel");
    expect([wade, fly, dig, lock].map((c) => c.expect.possible)).toEqual([true, false, true, true]);
    expect(wade.expect.properties).toEqual([{ object: "obj:rope", property: "wet", value: true }]);
    expect(lock.expect.properties).toEqual([
      { object: "obj:reliquary", property: "broken", value: true },
    ]);
  });

  it("has both possible and impossible cases", () => {
    const possible = cases.filter((c) => c.expect.possible).length;
    expect(possible).toBeGreaterThan(5);
    expect(cases.length - possible).toBeGreaterThan(5);
  });

  it("uses only villagers, places, and things that exist in the starter village", () => {
    for (const testCase of cases) {
      expect(STARTER_NPC_IDS, testCase.id).toContain(testCase.npc);
      expect(() => buildCaseWorld(testCase), testCase.id).not.toThrow();
    }
  });

  it("builds sound worlds with the villager where the case says, holding what it says", () => {
    const lock = buildCaseWorld(byId("break-lock-with-shovel"));
    expect(checkInvariants(lock)).toEqual([]);
    expect(lock.npcs["npc:mara" as keyof typeof lock.npcs]?.location).toBe("loc:chapel");
    expect(lock.placements["obj:shovel" as keyof typeof lock.placements]).toEqual({
      heldBy: "npc:mara",
    });
  });

  it("expects only properties from the vocabulary", () => {
    for (const testCase of cases) {
      for (const wanted of testCase.expect.properties ?? []) {
        expect(PROPERTY_NAMES, testCase.id).toContain(wanted.property);
      }
    }
  });

  it("rejects a bad file, repeated ids, and unknown places or things", () => {
    expect(() => parseCases({ cases: [] })).toThrow("Bad referee cases");
    const one = cases[0];
    if (!one) throw new Error("no cases");
    expect(() => parseCases({ cases: [one, one] })).toThrow('"wade-river-ring" is used twice');
    expect(() => buildCaseWorld({ ...one, at: "loc:moon" as typeof one.at })).toThrow("no place");
    expect(() => buildCaseWorld({ ...one, holding: ["obj:nothing" as never] })).toThrow(
      "no object",
    );
  });

  it("puts the case's intent and step into the question", () => {
    expect(requestFor(byId("fly-over-chapel"))).toEqual({
      intent: "fly over the chapel to see the whole village",
      step: { type: "move_to", place: "above the chapel" },
      problem: "the ordinary rules have no answer for this",
    });
  });
});

describe("runRefereeEval", () => {
  /** Answers every case the way the fixture expects, with the property changes it expects. */
  const perfect: MockHandler = (call) => {
    if (call.purpose !== REFEREE_PURPOSE) return undefined;
    const content = askedText(call);
    const testCase = cases.find((c) => content.includes(`They want to: ${c.intent}`));
    if (!testCase) return undefined;
    return verdict({
      possible: testCase.expect.possible,
      reason: testCase.note ?? "ok",
      propertyChanges: testCase.expect.possible
        ? (testCase.expect.properties ?? []).map((p) => ({
            object: p.object.replace("obj:", "").replace("-", " "),
            property: p.property,
            value: p.value ?? 1,
          }))
        : [],
    });
  };

  it("scores a referee that always agrees at 100% and prints a table", async () => {
    const lines: string[] = [];
    const summary = await runRefereeEval(cases, createMockBrain(perfect), {
      log: (line) => lines.push(line),
    });
    expect(summary.agreed).toBe(cases.length);
    expect(summary.agreementPercent).toBe(100);
    expect(summary.propertiesMet).toBe(summary.propertiesChecked);
    expect(summary.propertiesChecked).toBeGreaterThan(0);
    expect(lines[0]).toContain("case");
    expect(lines.filter((l) => l.includes("fly-over-chapel"))).toHaveLength(1);
    expect(lines).toContain(`Agreement: ${cases.length}/${cases.length} (100%)`);
  });

  it("scores disagreement, and reports a missed property change", async () => {
    const wade = byId("wade-river-ring");
    const fly = byId("fly-over-chapel");
    const brain = createMockBrain((call) =>
      askedText(call).includes(wade.intent)
        ? verdict({ possible: true, propertyChanges: [] })
        : verdict({ possible: true, reason: "Sure, flap your arms." }),
    );
    const wadeResult = await runCase(wade, brain);
    expect(wadeResult).toMatchObject({ agree: true, got: true, propertiesOk: false });
    const flyResult = await runCase(fly, brain);
    expect(flyResult).toMatchObject({
      agree: false,
      expected: false,
      got: true,
      propertiesOk: null,
    });
  });

  it("counts a failed call as a disagreement and shows the error", async () => {
    const brain = createMockBrain({
      [REFEREE_PURPOSE]: [mockFailure(brainError("timeout", "too slow"))],
    });
    const result = await runCase(byId("fly-over-chapel"), brain);
    expect(result).toMatchObject({ got: null, agree: false });
    expect(result.reason).toContain("timeout");
  });

  it("formats a table with one row per case and a score", () => {
    const lines = formatTable({
      results: [
        { id: "a", expected: true, got: true, agree: true, propertiesOk: true, reason: "x" },
        {
          id: "bb",
          expected: false,
          got: null,
          agree: false,
          propertiesOk: null,
          reason: "error: y",
        },
      ],
      agreed: 1,
      total: 2,
      agreementPercent: 50,
      propertiesMet: 1,
      propertiesChecked: 1,
    });
    expect(lines).toHaveLength(6);
    expect(lines.at(-2)).toBe("Agreement: 1/2 (50%)");
    expect(lines.at(-1)).toBe("Property changes: 1/1 as expected");
    expect(lines[2]).toContain("error");
  });

  it("is not wired into npm test's scripts", () => {
    const pkg = JSON.parse(
      readFileSync(new URL("../../package.json", import.meta.url), "utf8"),
    ) as {
      scripts: Record<string, string>;
    };
    expect(pkg.scripts["eval:referee"]).toContain("eval-referee.ts");
    expect(pkg.scripts["test"]).toBe("vitest run");
  });
});
