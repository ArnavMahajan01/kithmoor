import { describe, expect, it } from "vitest";
import { createMockBrain, mockRaw } from "@brain/adapters/mock";
import { npcId } from "@shared/ids";
import { markPerceived, perceive } from "@sim/perception";
import { appendEvent } from "@sim/event-log";
import { cast, CHAPEL, decision, mara, moveNpc, recording, tom, world } from "../test-support";
import { PROMPT_VERSION } from "../prompts/decision";
import { DECISION_MAX_TOKENS, DECISION_PURPOSE, decide } from "./decide";
import { REPEAT_WARNING } from "./repeat-guard";
import { DecisionSchema } from "./schema";

const good = decision({ thought: "The chapel needs opening.", intent: "open the chapel" });

describe("decide", () => {
  it("works end to end with the mock brain and returns the decision", async () => {
    const brain = createMockBrain({ [DECISION_PURPOSE]: [good] });
    const result = await decide(world(), mara, brain, { cast });
    expect(result).toEqual({
      ok: true,
      value: { ...good, generation: { promptVersion: PROMPT_VERSION, callId: null } },
    });
  });

  it("asks for a decision with the decision schema, prompt version, and a token limit", async () => {
    const brain = recording(createMockBrain({ [DECISION_PURPOSE]: [good] }));
    await decide(world(), mara, brain, { cast });
    const [request] = brain.requests;
    expect(request?.purpose).toBe("decision");
    expect(request?.promptVersion).toBe(PROMPT_VERSION);
    expect(request?.schema).toBe(DecisionSchema);
    expect(request?.maxTokens).toBe(DECISION_MAX_TOKENS);
  });

  it("sends the villager's own prompt", async () => {
    const brain = recording(createMockBrain({ [DECISION_PURPOSE]: [good] }));
    await decide(world(), tom, brain, { cast });
    const [request] = brain.requests;
    expect(request?.system).toContain("You are Tom, a villager");
    expect(request?.messages[0]?.content).toContain("You are Tom, 34, the fisherman");
    expect(request?.messages[0]?.content).toContain("Place: Tom's Cottage");
  });

  it("uses the priority it is given, and far by default", async () => {
    const brain = recording(createMockBrain({ [DECISION_PURPOSE]: [good, good] }));
    await decide(world(), mara, brain, { cast });
    await decide(world(), mara, brain, { cast, priority: "near" });
    expect(brain.requests.map((r) => r.priority)).toEqual(["far", "near"]);
  });

  it("passes the signal on", async () => {
    const controller = new AbortController();
    controller.abort();
    const result = await decide(world(), mara, createMockBrain({ [DECISION_PURPOSE]: [good] }), {
      cast,
      signal: controller.signal,
    });
    expect(result).toMatchObject({ ok: false, error: { kind: "aborted" } });
  });

  it("returns the brain's error when there is no usable answer", async () => {
    const none = await decide(world(), mara, createMockBrain({}), { cast });
    expect(none).toMatchObject({ ok: false, error: { kind: "config" } });
    const bad = await decide(
      world(),
      mara,
      createMockBrain({ [DECISION_PURPOSE]: [mockRaw("I do not know"), mockRaw("still no")] }),
      { cast },
    );
    expect(bad).toMatchObject({ ok: false, error: { kind: "invalid_output" } });
  });

  it("retries once when the first reply is not valid", async () => {
    const brain = recording(createMockBrain({ [DECISION_PURPOSE]: [mockRaw("hmm"), good] }));
    const result = await decide(world(), mara, brain, { cast });
    expect(result).toEqual({
      ok: true,
      value: { ...good, generation: { promptVersion: PROMPT_VERSION, callId: null } },
    });
  });

  it("does not change the world", async () => {
    const w = world();
    const copy = structuredClone(w);
    await decide(w, mara, createMockBrain({ [DECISION_PURPOSE]: [good] }), { cast });
    expect(w).toEqual(copy);
  });

  it("throws for a villager that is not in the world", async () => {
    await expect(
      decide(world(), npcId("npc:ghost"), createMockBrain({}), { cast }),
    ).rejects.toThrow(RangeError);
  });

  describe("perception", () => {
    function withSpeech() {
      const here = moveNpc(moveNpc(world(), mara, CHAPEL), tom, CHAPEL);
      return appendEvent(here, {
        type: "said",
        time: here.time,
        actorId: tom,
        locationId: CHAPEL,
        text: "Is the door open?",
        toId: null,
      });
    }

    it("looks at the world as it is now when no perception is passed", async () => {
      const brain = recording(createMockBrain({ [DECISION_PURPOSE]: [good] }));
      await decide(withSpeech(), mara, brain, { cast });
      expect(brain.requests[0]?.messages[0]?.content).toContain('Tom said "Is the door open?"');
    });

    it("uses the perception it is given, even after the speech was marked as heard", async () => {
      const w = withSpeech();
      const perception = perceive(w, mara);
      const marked = markPerceived(w, mara, perception);

      const without = recording(createMockBrain({ [DECISION_PURPOSE]: [good] }));
      await decide(marked, mara, without, { cast });
      expect(without.requests[0]?.messages[0]?.content).toContain("You heard: nothing");

      const withIt = recording(createMockBrain({ [DECISION_PURPOSE]: [good] }));
      await decide(marked, mara, withIt, { cast, perception });
      expect(withIt.requests[0]?.messages[0]?.content).toContain('Tom said "Is the door open?"');
    });
  });

  describe("the repeat warning", () => {
    const stuck = (intents: string[]) => {
      const w = world();
      return { ...w, npcs: { ...w.npcs, [mara]: { ...w.npcs[mara]!, recentIntents: intents } } };
    };

    it("is added to the prompt after the same intent three times", async () => {
      const brain = recording(createMockBrain({ [DECISION_PURPOSE]: [good] }));
      await decide(stuck(["bake", "Bake", "the bake"]), mara, brain, { cast });
      expect(brain.requests[0]?.messages[0]?.content).toContain(`## Notice\n${REPEAT_WARNING}`);
    });

    it("is not added for fewer than three, or when the intents differ", async () => {
      for (const intents of [
        [],
        ["bake"],
        ["bake", "bake"],
        ["bake", "bake", "sleep"],
        ["sleep", "bake", "bake"],
      ]) {
        const brain = recording(createMockBrain({ [DECISION_PURPOSE]: [good] }));
        await decide(stuck(intents), mara, brain, { cast });
        expect(brain.requests[0]?.messages[0]?.content, intents.join()).not.toContain(
          REPEAT_WARNING,
        );
      }
    });
  });
});

it("reports exactly the memories present in the decision prompt", async () => {
  const { addMemory } = await import("@sim/memory/store");
  let state = world();
  state = addMemory(state, {
    npcId: mara,
    time: state.time,
    kind: "observation",
    text: "A distinctive remembered bell.",
    importance: 7,
    subjects: [],
    sourceEventIds: [],
  });
  const brain = recording(createMockBrain({ [DECISION_PURPOSE]: [good] }));
  const reported: string[] = [];
  await decide(state, mara, brain, {
    cast,
    onMemories: (id, memories) => {
      expect(id).toBe(mara);
      reported.push(...memories.map((m) => m.text));
    },
  });
  expect(reported).toContain("A distinctive remembered bell.");
  for (const text of reported)
    expect(brain.requests[0]?.messages.map((m) => m.content).join("\n")).toContain(text);
});

it("reports no memories when budgeting drops the memory block", async () => {
  const { addMemory } = await import("@sim/memory/store");
  let state = world();
  for (let i = 0; i < 8; i += 1)
    state = addMemory(state, {
      npcId: mara,
      time: state.time,
      kind: "reflection",
      text: `${i}: ${"A very long recollection of the village. ".repeat(30)}`,
      importance: 7,
      subjects: [],
      sourceEventIds: [],
    });
  const brain = recording(createMockBrain({ [DECISION_PURPOSE]: [good] }));
  let count = -1;
  await decide(state, mara, brain, {
    cast,
    onMemories: (_id, memories) => {
      count = memories.length;
    },
  });
  expect(count).toBe(0);
  expect(brain.requests[0]?.messages.map((m) => m.content).join("\n")).not.toContain(
    "What you remember",
  );
});

it("observes the completed decision call without changing its result", async () => {
  const brain = recording(createMockBrain({ [DECISION_PURPOSE]: [good] }));
  const observed: import("./decide").DecisionDebug[] = [];
  const result = await decide(world(), mara, brain, {
    cast,
    onDebug: (id, debug) => {
      expect(id).toBe(mara);
      observed.push(debug);
    },
  });
  expect(result).toEqual({
    ok: true,
    value: { ...good, generation: { promptVersion: PROMPT_VERSION, callId: null } },
  });
  expect(observed[0]?.promptVersion).toBe(PROMPT_VERSION);
  expect(observed[0]?.prompt).toContain(brain.requests[0]?.system);
  expect(observed[0]?.raw).toContain(good.thought);
});
