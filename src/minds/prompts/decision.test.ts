import { describe, expect, it } from "vitest";
import { STARTER_NPCS } from "@content/npcs";
import { estimateTokens } from "@brain/tokens";
import type { NpcId } from "@shared/ids";
import { perceive } from "@sim/perception";
import { buildNames } from "@sim/perception-text";
import { currentRoutine } from "@sim/routine";
import { castList, profileOf } from "../cast";
import { cast, elda, mara, tom, world } from "../test-support";
import {
  buildDecisionPrompt,
  DEFAULT_PROMPT_BUDGET_TOKENS,
  PROMPT_VERSION,
  type DecisionPromptContext,
} from "./decision";

function contextFor(
  id: NpcId,
  overrides: Partial<DecisionPromptContext> = {},
): DecisionPromptContext {
  const w = world();
  const profile = profileOf(cast, id);
  const state = w.npcs[id];
  if (!state) throw new Error(`no state for ${id}`);
  const perception = perceive(w, id);
  return {
    profile,
    state,
    perception,
    names: buildNames(w, castList(cast)),
    placeNames: Object.values(w.graph.locations).map((location) => location.name),
    habit: currentRoutine(profile, perception.timeOfDay),
    ...overrides,
  };
}

const whole = (prompt: ReturnType<typeof buildDecisionPrompt>) =>
  `${prompt.system}\n\n--- user ---\n\n${prompt.messages.map((m) => m.content).join("\n")}`;

describe("buildDecisionPrompt", () => {
  it("is version decision@1", () => {
    expect(PROMPT_VERSION).toBe("decision@1");
  });

  for (const profile of STARTER_NPCS) {
    it(`${profile.name}: fits the default budget with nothing dropped, and matches the snapshot`, () => {
      const prompt = buildDecisionPrompt(contextFor(profile.id));
      expect(prompt.dropped).toEqual([]);
      expect(prompt.tokens).toBeLessThanOrEqual(DEFAULT_PROMPT_BUDGET_TOKENS);
      expect(estimateTokens(whole(prompt))).toBeLessThanOrEqual(DEFAULT_PROMPT_BUDGET_TOKENS);
      expect(whole(prompt)).toMatchSnapshot();
    });
  }

  it("has a system message and one user message", () => {
    const prompt = buildDecisionPrompt(contextFor(mara));
    expect(prompt.messages).toHaveLength(1);
    expect(prompt.messages[0]?.role).toBe("user");
  });

  it("puts the role-play, the world's rules, and the JSON-only instruction in the system message", () => {
    const { system } = buildDecisionPrompt(contextFor(tom));
    expect(system).toContain("You are Tom, a villager");
    expect(system).toContain("## How the world works");
    expect(system).toContain("Reply with one JSON object and nothing else");
    for (const key of ['"thought"', '"intent"', '"say"', '"plan"'])
      expect(system, key).toContain(key);
    for (const type of ["move_to", "pick_up", "drop", "give", "say", "use", "wait"]) {
      expect(system, type).toContain(`"type":"${type}"`);
    }
  });

  it("puts persona, goals, perception, and the question in the user message, in that order", () => {
    const content = buildDecisionPrompt(contextFor(elda)).messages[0]?.content ?? "";
    const order = [
      "## Who you are",
      "## What you want to do today",
      "## What is around you",
      "What do you do next?",
    ].map((heading) => content.indexOf(heading));
    expect(order.every((position) => position >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it("shows the habit for this time of day in the goals", () => {
    expect(buildDecisionPrompt(contextFor(tom)).messages[0]?.content).toContain(
      "Your habit at this time of day (not an order): usually fishing by now.",
    );
  });

  it("leaves out empty memories and notices, and shows them when given", () => {
    const plain = buildDecisionPrompt(contextFor(mara)).messages[0]?.content ?? "";
    expect(plain).not.toContain("## What you remember");
    expect(plain).not.toContain("## Notice");

    const full =
      buildDecisionPrompt(
        contextFor(mara, {
          memories: ["Tom lent me a rope."],
          notes: ["You have been doing this for a while."],
        }),
      ).messages[0]?.content ?? "";
    expect(full).toContain("## What you remember\nTom lent me a rope.");
    expect(full).toContain("## Notice\nYou have been doing this for a while.");
  });

  it("is the same every time for the same context", () => {
    expect(buildDecisionPrompt(contextFor(mara))).toEqual(buildDecisionPrompt(contextFor(mara)));
  });

  describe("fitting a budget", () => {
    const rich = contextFor(mara, {
      memories: Array.from({ length: 20 }, (_, i) => `Memory number ${i} with some words in it.`),
      notes: ["You have been doing this for a while."],
    });

    it("drops the lowest-priority blocks first: memories, then goals, then notices", () => {
      const full = buildDecisionPrompt(rich);
      expect(full.dropped).toEqual([]);

      const noMemories = buildDecisionPrompt({ ...rich, budgetTokens: full.tokens - 1 });
      expect(noMemories.dropped).toEqual(["memories"]);
      expect(noMemories.messages[0]?.content).not.toContain("Memory number");

      const tighter = buildDecisionPrompt({ ...rich, budgetTokens: noMemories.tokens - 1 });
      expect(tighter.dropped).toEqual(["memories", "goals"]);

      const tighterStill = buildDecisionPrompt({ ...rich, budgetTokens: tighter.tokens - 1 });
      expect(tighterStill.dropped).toEqual(["memories", "goals", "notes"]);
    });

    it("keeps the role-play, reply format, perception, and question to the last", () => {
      const prompt = buildDecisionPrompt({ ...rich, budgetTokens: 400 });
      expect(prompt.dropped).not.toContain("framing");
      expect(prompt.dropped).not.toContain("format");
      expect(prompt.dropped).not.toContain("question");
      expect(prompt.dropped).not.toContain("perception");
      expect(prompt.system).toContain("Reply with one JSON object");
      expect(prompt.messages[0]?.content).toContain("What do you do next?");
    });

    it("never goes over the budget it was given", () => {
      for (const budget of [1200, 900, 700, 500]) {
        expect(buildDecisionPrompt({ ...rich, budgetTokens: budget }).tokens).toBeLessThanOrEqual(
          budget,
        );
      }
    });
  });
});
