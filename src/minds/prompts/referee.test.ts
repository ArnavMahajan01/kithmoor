import { describe, expect, it } from "vitest";
import { estimateTokens } from "@brain/tokens";
import { locationId, type NpcId } from "@shared/ids";
import { perceive } from "@sim/perception";
import { buildNames } from "@sim/perception-text";
import { PROPERTY_NAMES } from "@sim/properties";
import { castList, profileOf } from "../cast";
import type { RefereeRequest } from "../referee/request";
import { cast, elda, mara, moveNpc, tom, world } from "../test-support";
import {
  buildRefereePrompt,
  REFEREE_PROMPT_BUDGET_TOKENS,
  REFEREE_PROMPT_VERSION,
  vocabularyLines,
  type RefereePromptContext,
} from "./referee";

function contextFor(
  id: NpcId,
  at: string,
  request: RefereeRequest,
  overrides: Partial<RefereePromptContext> = {},
): RefereePromptContext {
  const w = moveNpc(world(), id, locationId(at));
  return {
    profile: profileOf(cast, id),
    perception: perceive(w, id),
    names: buildNames(w, castList(cast)),
    placeName: w.graph.locations[locationId(at)]?.name ?? "",
    request,
    ...overrides,
  };
}

const whole = (prompt: ReturnType<typeof buildRefereePrompt>) =>
  `${prompt.system}\n\n--- user ---\n\n${prompt.messages.map((m) => m.content).join("\n")}`;

const wading = contextFor(tom, "loc:river", {
  intent: "wade into the river to look for the child's ring",
  step: { type: "move_to", place: "into the water" },
  problem: 'no place called "into the water"',
});
const flying = contextFor(mara, "loc:chapel", {
  intent: "fly over the chapel to see the village",
  step: { type: "move_to", place: "above the chapel" },
  problem: 'no place called "above the chapel"',
});
const digging = contextFor(elda, "loc:farm", {
  intent: "dig by the old oak with bare hands",
  step: { type: "use", object: "my hands", on: "the old oak" },
  problem: 'nothing called "my hands"',
});

describe("buildRefereePrompt", () => {
  it("is version referee@4", () => {
    expect(REFEREE_PROMPT_VERSION).toBe("referee@4");
  });

  for (const [name, context] of [
    ["wading in the river", wading],
    ["flying over the chapel", flying],
    ["digging with bare hands", digging],
  ] as const) {
    it(`${name}: fits the budget with nothing dropped, and matches the snapshot`, () => {
      const prompt = buildRefereePrompt(context);
      expect(prompt.dropped).toEqual([]);
      expect(prompt.tokens).toBeLessThanOrEqual(REFEREE_PROMPT_BUDGET_TOKENS);
      expect(estimateTokens(whole(prompt))).toBeLessThanOrEqual(REFEREE_PROMPT_BUDGET_TOKENS);
      expect(whole(prompt)).toMatchSnapshot();
    });
  }

  it("makes the referee a strict judge of physical possibility in the system message", () => {
    const { system } = buildRefereePrompt(wading);
    expect(system).toContain("You are the referee");
    expect(system).toContain("people cannot fly");
    expect(system).toContain("Reply with one JSON object and nothing else");
    for (const key of ['"possible"', '"reason"', '"steps"', '"propertyChanges"', '"narration"']) {
      expect(system, key).toContain(key);
    }
  });

  it("lists every property in the vocabulary and no other", () => {
    const { system } = buildRefereePrompt(wading);
    const lines = vocabularyLines();
    expect(lines).toHaveLength(PROPERTY_NAMES.length);
    for (const name of PROPERTY_NAMES) expect(system, name).toContain(`- ${name} (`);
    expect(system).toContain("- wet (true or false): Soaked with water.");
    expect(system).toContain("- length_m (a number): Length in metres.");
  });

  it("tells the referee who, where, what is around, what they want, and why rules could not say", () => {
    const content = buildRefereePrompt(wading).messages[0]?.content ?? "";
    expect(buildRefereePrompt(wading).system).toContain("Tom, the fisherman.");
    expect(content).toContain("## Where they are\nThe River");
    expect(content).toContain("## What is around them");
    expect(content).toContain('"you" means them');
    expect(content).toContain("They want to: wade into the river to look for the child's ring");
    expect(content).toContain("walk to into the water");
    expect(content).toContain('Why: no place called "into the water"');
    expect(content.trimEnd().endsWith("Is it possible, and what happens?")).toBe(true);
  });

  it("keeps the system prefix when the place and attempted action change", () => {
    const changed = buildRefereePrompt({
      ...wading,
      placeName: "The Chapel",
      request: flying.request,
    });
    expect(changed.system).toBe(buildRefereePrompt(wading).system);
    expect(changed.messages).not.toEqual(buildRefereePrompt(wading).messages);
  });

  it("is the same every time for the same context", () => {
    expect(whole(buildRefereePrompt(flying))).toBe(whole(buildRefereePrompt(flying)));
  });

  it("drops the surroundings before the attempt when the budget is tight", () => {
    const prompt = buildRefereePrompt({ ...wading, budgetTokens: 700 });
    expect(prompt.dropped).toContain("perception");
    expect(prompt.messages[0]?.content).toContain("They want to:");
    expect(prompt.system).toContain("Reply with one JSON object");
  });
});
