import { describe, expect, it } from "vitest";
import { createMockBrain, mockFailure } from "@brain/adapters/mock";
import { brainError } from "@brain/errors";
import { memoriesOf } from "@sim/memory/store";
import { buildImportancePrompt, IMPORTANCE_PROMPT_VERSION } from "../prompts/importance";
import { captureLogger, cast, elda, mara, recording, tom, world } from "../test-support";
import { profileOf } from "../cast";
import {
  applyImportanceScores,
  IMPORTANCE_BATCH_SIZE,
  memoriesToScore,
  runImportanceScoring,
  scoreImportance,
} from "./importance";
import { remembering } from "./test-support";

const t = (minute: number) => ({ day: 1, minute });

/** Mara with an observation, two reflections and a conversation memory. */
function maraRemembers() {
  return remembering(world(), mara, [
    ["Tom picked up the rope.", t(360)],
    ["Tom is hiding something.", t(361), { kind: "reflection", importance: 7 }],
    ["Elda asked about the keys again.", t(362), { kind: "conversation" }],
    ["The newcomer seems honest.", t(363), { kind: "reflection", importance: 7 }],
  ]);
}

describe("memoriesToScore", () => {
  it("is only conversation and reflection memories the model has not scored yet, oldest first", () => {
    const waiting = memoriesToScore(maraRemembers(), mara);
    expect(waiting.map((m) => m.text)).toEqual([
      "Tom is hiding something.",
      "Elda asked about the keys again.",
      "The newcomer seems honest.",
    ]);
  });

  it("takes at most one batch of 10", () => {
    expect(IMPORTANCE_BATCH_SIZE).toBe(10);
    const many = remembering(
      world(),
      tom,
      Array.from(
        { length: 14 },
        (_, i) => [`Belief ${i}.`, t(360 + i), { kind: "reflection" }] as const,
      ),
    );
    expect(memoriesToScore(many, tom)).toHaveLength(10);
  });
});

describe("scoreImportance", () => {
  it("asks once at background priority, and the scores replace the old ones when the call returns", async () => {
    const brain = recording(createMockBrain({ importance: [{ importance: [9, 2, 4] }] }));
    const w = maraRemembers();
    const scored = await scoreImportance(w, mara, brain, { cast });
    if (!scored.ok) throw new Error(scored.error.message);
    expect(brain.requests).toHaveLength(1);
    expect(brain.requests[0]).toMatchObject({
      purpose: "importance",
      priority: "background",
      promptVersion: IMPORTANCE_PROMPT_VERSION,
    });

    const after = applyImportanceScores(w, mara, scored.value);
    expect(memoriesOf(after, mara).map((m) => [m.text, m.importance, m.scoredBy])).toEqual([
      ["Tom picked up the rope.", 3, undefined],
      ["Tom is hiding something.", 9, "model"],
      ["Elda asked about the keys again.", 2, "model"],
      ["The newcomer seems honest.", 4, "model"],
    ]);
    expect(memoriesToScore(after, mara)).toEqual([]);
  });

  it("makes no call when nothing is waiting", async () => {
    const brain = recording(createMockBrain({}));
    const scored = await scoreImportance(world(), elda, brain, { cast });
    expect(scored).toEqual({ ok: true, value: [] });
    expect(brain.requests).toHaveLength(0);
  });

  it("treats the wrong number of scores as invalid output and changes nothing", async () => {
    const brain = createMockBrain({ importance: [{ importance: [9] }] });
    const scored = await scoreImportance(maraRemembers(), mara, brain, { cast });
    expect(scored.ok).toBe(false);
    if (!scored.ok) expect(scored.error.kind).toBe("invalid_output");
  });
});

describe("runImportanceScoring", () => {
  it("scores each villager with memories waiting, in id order, and logs a failure without stopping", async () => {
    let w = maraRemembers();
    w = remembering(w, tom, [
      ["Mara looked worried.", t(370), { kind: "reflection", importance: 7 }],
    ]);
    const brain = recording(
      createMockBrain({
        importance: [{ importance: [8, 8, 8] }, mockFailure(brainError("timeout", "slow"))],
      }),
    );
    const logger = captureLogger();
    const after = await runImportanceScoring(w, brain, { cast, logger });
    expect(memoriesOf(after, mara).filter((m) => m.scoredBy === "model")).toHaveLength(3);
    expect(memoriesOf(after, tom)[0]?.importance).toBe(7);
    expect(memoriesOf(after, tom)[0]?.scoredBy).toBeUndefined();
    expect(logger.warnings.join("\n")).toMatch(/npc:tom: could not score memories \(timeout\)/);
  });

  it("never touches observations, which keep the heuristic score", async () => {
    const brain = createMockBrain({ importance: [{ importance: [1, 1, 1] }] });
    const after = await runImportanceScoring(maraRemembers(), brain, { cast });
    expect(memoriesOf(after, mara)[0]).toMatchObject({ kind: "observation", importance: 3 });
  });
});

describe("buildImportancePrompt", () => {
  it("is version importance@1 and matches the snapshot", () => {
    expect(IMPORTANCE_PROMPT_VERSION).toBe("importance@1");
    const prompt = buildImportancePrompt({
      profile: profileOf(cast, mara),
      texts: ["Tom is hiding something.", "The newcomer seems honest."],
    });
    expect(
      `${prompt.system}\n\n--- user ---\n\n${prompt.messages[0]?.content ?? ""}`,
    ).toMatchSnapshot();
  });
});
