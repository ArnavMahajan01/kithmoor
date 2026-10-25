import { describe, expect, it } from "vitest";
import { STARTER_NPCS } from "@content/npcs";
import { estimateTokens } from "@brain/tokens";
import { memoryId, type NpcId } from "@shared/ids";
import { PLAYER } from "@sim/actors";
import type { GameTime } from "@sim/clock";
import type { MemoryRecord } from "@sim/memory/types";
import { perceive } from "@sim/perception";
import { buildNames } from "@sim/perception-text";
import { currentRoutine } from "@sim/routine";
import { castList, profileOf } from "../cast";
import { learn } from "@sim/knowledge/knowledge";
import { addSecret } from "@sim/knowledge/secrets";
import { HAD_RELIC, LANTERN_AT_WELL, TOM_OWES, withFacts } from "@sim/knowledge/test-support";
import { cast, CHAPEL, elda, mara, moveNpc, tom, world } from "../test-support";
import { GROUNDING_RULE, knownFactsBlock } from "./blocks/known-facts";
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

let memoryCount = 0;
/** A memory of Mara's with this text, from `time` (default Day 1, 06:00). */
function memory(
  text: string,
  time: GameTime = { day: 1, minute: 360 },
  overrides: Partial<MemoryRecord> = {},
): MemoryRecord {
  memoryCount += 1;
  return {
    id: memoryId(`mem:${memoryCount}`),
    npcId: mara,
    time,
    kind: "observation",
    text,
    importance: 3,
    subjects: [],
    sourceEventIds: [],
    ...overrides,
  };
}

const whole = (prompt: ReturnType<typeof buildDecisionPrompt>) =>
  `${prompt.system}\n\n--- user ---\n\n${prompt.messages.map((m) => m.content).join("\n")}`;

describe("buildDecisionPrompt", () => {
  it("is version decision@9", () => {
    expect(PROMPT_VERSION).toBe("decision@9");
  });

  it("keeps its character prefix when current needs and mystery notes change", () => {
    const context = contextFor(mara);
    const changed = {
      ...context,
      state: { ...context.state, energy: 0 },
      personaNote: "You are worried about the key.",
    };
    expect(buildDecisionPrompt(changed).system).toBe(buildDecisionPrompt(context).system);
    expect(buildDecisionPrompt(changed).messages).not.toEqual(
      buildDecisionPrompt(context).messages,
    );
  });

  it("always tells the villager to state only what they know", () => {
    expect(buildDecisionPrompt(contextFor(tom)).system).toContain(GROUNDING_RULE);
  });

  it("with known facts and a will_lie secret: shows what Mara knows and that she may deny it (snapshot)", () => {
    let w = withFacts(world());
    w = learn(w, mara, HAD_RELIC.id, "witnessed");
    w = learn(w, mara, TOM_OWES.id, tom);
    w = learn(w, mara, LANTERN_AT_WELL.id, tom, false);
    w = addSecret(w, mara, HAD_RELIC.id, "will_lie");
    const prompt = buildDecisionPrompt({
      ...contextFor(mara),
      knownFacts: knownFactsBlock(w, mara),
    });
    const content = prompt.messages[0]?.content ?? "";
    expect(content).toContain(
      "- Mara had the relic. (you keep this to yourself; if anyone asks, you may deny it or change the subject)",
    );
    expect(content).not.toContain(LANTERN_AT_WELL.statement);
    expect(prompt.dropped).toEqual([]);
    expect(whole(prompt)).toMatchSnapshot();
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

  it("puts current state, goals, perception, and the question after the fixed system persona", () => {
    const content = buildDecisionPrompt(contextFor(elda)).messages[0]?.content ?? "";
    const order = [
      "## Right now",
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
          memories: [memory("Tom lent me a rope.")],
          notes: ["You have been doing this for a while."],
        }),
      ).messages[0]?.content ?? "";
    expect(full).toContain("## What you remember\n- Just now: Tom lent me a rope.");
    expect(full).toContain("## Notice\nYou have been doing this for a while.");
  });

  it("is the same every time for the same context", () => {
    expect(buildDecisionPrompt(contextFor(mara))).toEqual(buildDecisionPrompt(contextFor(mara)));
  });

  it("with memories and people present: shows both, memories before what is around, feelings after (snapshot)", () => {
    const w = moveNpc(moveNpc(world(), mara, CHAPEL), tom, CHAPEL);
    const playerHere = {
      ...w,
      player: { ...w.player, location: CHAPEL },
      time: { day: 3, minute: 600 },
    };
    const prompt = buildDecisionPrompt({
      ...contextFor(mara),
      perception: perceive(playerHere, mara),
      relationships: playerHere.relationships[mara],
      memories: [
        memory("Tom waited 20 minutes, fishing.", { day: 3, minute: 450 }, { count: 4 }),
        memory(
          'The newcomer said to you: "Who keeps the keys?"',
          { day: 2, minute: 1200 },
          { importance: 7 },
        ),
        memory(
          "Tom is hiding something about the relic.",
          { day: 1, minute: 1380 },
          { kind: "reflection", importance: 7 },
        ),
      ],
    });
    const content = prompt.messages[0]?.content ?? "";
    const order = [
      "## What you remember",
      "## What is around you",
      "## How you feel about the people here",
    ].map((heading) => content.indexOf(heading));
    expect(order.every((position) => position >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(content).toContain("- 2 days ago: Tom is hiding something about the relic.");
    expect(content).toContain("- Yesterday evening: The newcomer said to you:");
    expect(content).toContain("- This morning: Tom waited 20 minutes, fishing. (4 times)");
    expect(content).not.toMatch(/trust \d|affection|-?\d+ ?\/ ?10/);
    expect(prompt.dropped).toEqual([]);
    expect(whole(prompt)).toMatchSnapshot();
  });

  it("shows feelings only for the people the villager can see", () => {
    const alone = buildDecisionPrompt({
      ...contextFor(mara),
      relationships: world().relationships[mara],
    });
    expect(alone.messages[0]?.content).not.toContain("## How you feel");
    const w = moveNpc(world(), tom, world().npcs[mara]?.location ?? CHAPEL);
    const withTom =
      buildDecisionPrompt({
        ...contextFor(mara),
        perception: perceive(w, mara),
        relationships: w.relationships[mara],
      }).messages[0]?.content ?? "";
    expect(withTom).toContain(
      "## How you feel about the people here\n- Tom: Means well, but tells everyone everything he sees.",
    );
    expect(withTom).not.toContain("Elda");
    expect(withTom).not.toContain(PLAYER);
  });

  describe("fitting a budget", () => {
    const rich = contextFor(mara, {
      memories: Array.from({ length: 20 }, (_, i) =>
        memory(`Memory number ${i} with some words in it.`),
      ),
      notes: ["You have been doing this for a while."],
    });

    it("drops the lowest-priority blocks first: memories, then goals, then notices", () => {
      // Nobody else is here, so there are no feelings to drop between memories and goals.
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
