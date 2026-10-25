import { describe, expect, it } from "vitest";
import { createMockBrain } from "@brain/adapters/mock";
import { tick } from "@sim/scheduler";
import { applyDecision } from "./apply";
import { DECISION_PURPOSE } from "./decide";
import { isRepeating, rememberIntent, REPEAT_WARNING } from "./repeat-guard";
import { runMindStep } from "../mind-loop";
import { cast, decision, mara, recording, world } from "../test-support";

describe("rememberIntent", () => {
  it("keeps the last three, oldest first", () => {
    expect(rememberIntent([], "a")).toEqual(["a"]);
    expect(rememberIntent(["a", "b"], "c")).toEqual(["a", "b", "c"]);
    expect(rememberIntent(["a", "b", "c"], "d")).toEqual(["b", "c", "d"]);
  });

  it("does not change the list it was given", () => {
    const recent = ["a", "b", "c"];
    rememberIntent(recent, "d");
    expect(recent).toEqual(["a", "b", "c"]);
  });
});

describe("isRepeating", () => {
  it("is true only for three of the same intent in a row", () => {
    expect(isRepeating({ recentIntents: ["bake", "bake", "bake"] })).toBe(true);
    expect(isRepeating({ recentIntents: ["Bake", " bake ", "the bake."] })).toBe(true);
    expect(isRepeating({ recentIntents: ["bake", "bake"] })).toBe(false);
    expect(isRepeating({ recentIntents: [] })).toBe(false);
    expect(isRepeating({ recentIntents: ["bake", "sleep", "bake"] })).toBe(false);
  });
});

describe("the loop warning in a scripted run", () => {
  it("appears in the prompt only after the same intent has come three times", async () => {
    const same = decision({ thought: "Same again.", intent: "tend the candles", plan: [] });
    const brain = recording(createMockBrain({ [DECISION_PURPOSE]: [same, same, same, same] }));

    let w = world();
    const warned: boolean[] = [];
    for (let round = 0; round < 4; round += 1) {
      // Only Mara is asked: the others are not due.
      const asked = brain.requests.length;
      const onlyMara = {
        ...w,
        npcs: Object.fromEntries(
          Object.entries(w.npcs).map(([id, npc]) => [
            id,
            id === mara ? npc : { ...npc, nextThinkAt: { day: 9, minute: 0 } },
          ]),
        ),
      } as typeof w;
      w = await runMindStep(onlyMara, brain, { cast });
      warned.push((brain.requests[asked]?.messages[0]?.content ?? "").includes(REPEAT_WARNING));
      w = tick(w, 90);
    }
    expect(warned).toEqual([false, false, false, true]);
  });

  it("is also true straight after three applied decisions", () => {
    let w = world();
    for (let i = 0; i < 3; i += 1) {
      w = applyDecision(w, mara, decision({ intent: "tend the candles" }), cast);
      expect(isRepeating(w.npcs[mara]!)).toBe(i === 2);
    }
  });
});
