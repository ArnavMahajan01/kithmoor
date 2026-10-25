import { describe, expect, it } from "vitest";
import { createMockBrain, mockFailure, mockRaw } from "@brain/adapters/mock";
import { brainError } from "@brain/errors";
import { perceive } from "@sim/perception";
import { cast, mara, moveNpc, recording, tom, world, CHAPEL } from "../test-support";
import { REFEREE_PROMPT_VERSION } from "../prompts/referee";
import { REFEREE_MAX_TOKENS, REFEREE_PURPOSE, referee } from "./referee";
import type { RefereeRequest } from "./request";
import { RefereeVerdictSchema, type RefereeVerdict } from "./schema";

const request: RefereeRequest = {
  intent: "fly over the chapel",
  step: { type: "move_to", place: "above the chapel" },
  problem: 'no place called "above the chapel"',
};
const no: RefereeVerdict = {
  possible: false,
  reason: "People cannot fly.",
  steps: [],
  propertyChanges: [],
  narration: "",
};

describe("referee", () => {
  it("works end to end with the mock brain and returns the verdict", async () => {
    const brain = createMockBrain({ [REFEREE_PURPOSE]: [no] });
    expect(await referee(world(), mara, request, brain, { cast })).toEqual({ ok: true, value: no });
  });

  it("asks with the verdict schema, prompt version, and a token limit", async () => {
    const brain = recording(createMockBrain({ [REFEREE_PURPOSE]: [no] }));
    await referee(world(), mara, request, brain, { cast });
    const [asked] = brain.requests;
    expect(asked?.purpose).toBe("referee");
    expect(asked?.promptVersion).toBe(REFEREE_PROMPT_VERSION);
    expect(asked?.schema).toBe(RefereeVerdictSchema);
    expect(asked?.maxTokens).toBe(REFEREE_MAX_TOKENS);
  });

  it("describes the villager's own situation and the step in question", async () => {
    const brain = recording(createMockBrain({ [REFEREE_PURPOSE]: [no] }));
    await referee(moveNpc(world(), tom, CHAPEL), tom, request, brain, { cast });
    const content = brain.requests[0]?.messages[0]?.content ?? "";
    expect(brain.requests[0]?.system).toContain("Tom, the fisherman.");
    expect(content).toContain("## Where they are\nThe Chapel");
    expect(content).toContain("They want to: fly over the chapel");
    expect(content).toContain("Candle");
  });

  it("uses the priority it is given, and far by default", async () => {
    const brain = recording(createMockBrain({ [REFEREE_PURPOSE]: [no, no] }));
    await referee(world(), mara, request, brain, { cast });
    await referee(world(), mara, request, brain, { cast, priority: "near" });
    expect(brain.requests.map((r) => r.priority)).toEqual(["far", "near"]);
  });

  it("looks at the perception it is given instead of the world", async () => {
    const w = world();
    const brain = recording(createMockBrain({ [REFEREE_PURPOSE]: [no] }));
    const perception = { ...perceive(w, mara), objectsHere: [] };
    await referee(w, mara, request, brain, { cast, perception });
    expect(brain.requests[0]?.messages[0]?.content).toContain("Things here: nothing notable");
  });

  it("passes the signal on", async () => {
    const controller = new AbortController();
    controller.abort();
    const brain = createMockBrain({ [REFEREE_PURPOSE]: [no] });
    const result = await referee(world(), mara, request, brain, {
      cast,
      signal: controller.signal,
    });
    expect(result.ok).toBe(false);
  });

  it("retries once on invalid output, then gives the error", async () => {
    const retried = createMockBrain({ [REFEREE_PURPOSE]: [mockRaw("no idea"), no] });
    expect((await referee(world(), mara, request, retried, { cast })).ok).toBe(true);
    expect(retried.calls).toHaveLength(2);

    const hopeless = createMockBrain({ [REFEREE_PURPOSE]: [mockRaw("nope"), mockRaw("nope")] });
    const result = await referee(world(), mara, request, hopeless, { cast });
    expect(result.ok ? null : result.error.kind).toBe("invalid_output");
  });

  it("rejects a property that is not in the vocabulary as invalid output", async () => {
    const brain = createMockBrain({
      [REFEREE_PURPOSE]: [
        { ...no, propertyChanges: [{ object: "rope", property: "soggy", value: true }] },
        { ...no, propertyChanges: [{ object: "rope", property: "soggy", value: true }] },
      ],
    });
    const result = await referee(world(), mara, request, brain, { cast });
    expect(result.ok ? null : result.error.kind).toBe("invalid_output");
  });

  it("returns a brain failure as an error and does not throw", async () => {
    const brain = createMockBrain({
      [REFEREE_PURPOSE]: [mockFailure(brainError("timeout", "too slow"))],
    });
    const result = await referee(world(), mara, request, brain, { cast });
    expect(result.ok ? null : result.error.kind).toBe("timeout");
  });

  it("does not change the world, including the call count", async () => {
    const w = world();
    const copy = structuredClone(w);
    await referee(w, mara, request, createMockBrain({ [REFEREE_PURPOSE]: [no] }), { cast });
    expect(w).toEqual(copy);
    expect(w.refereeCalls).toEqual({});
  });

  it("throws for a villager who is not in the world", async () => {
    await expect(
      referee(world(), "npc:nobody" as typeof mara, request, createMockBrain({}), { cast }),
    ).rejects.toThrow(RangeError);
  });
});

it("replaces blocked narration before a verdict can be applied", async () => {
  const brain = createMockBrain(() => ({
    possible: true,
    reason: "Allowed",
    steps: [],
    propertyChanges: [],
    narration: "p0rn",
  }));
  const result = await referee(world(), mara, request, brain, { cast });
  expect(result).toMatchObject({
    ok: true,
    value: { possible: false, steps: [], propertyChanges: [], narration: "" },
  });
  expect(JSON.stringify(result)).not.toContain("p0rn");
});
