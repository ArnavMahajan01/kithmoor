import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildCodeGraph } from "../code-graph";
import { allSteps, parseStory } from "../story";
import { WALKTHROUGHS } from ".";

const graph = buildCodeGraph(process.cwd());
const guides = allSteps(parseStory(readFileSync("context/guide-story.md", "utf8"))).map(
  (s) => s.path,
);

describe("every guide's walkthrough and quiz", () => {
  it("every guide in the story has one, and there is none for a guide that doesn't exist", () => {
    expect(guides.filter((g) => !WALKTHROUGHS[g])).toEqual([]);
    expect(Object.keys(WALKTHROUGHS).filter((g) => !guides.includes(g))).toEqual([]);
  });

  for (const guide of guides) {
    it(`${guide}: runs on the real code, names real functions, and asks fair questions`, async () => {
      const walk = WALKTHROUGHS[guide];
      if (!walk) return;
      expect(walk.intro.length).toBeGreaterThan(10);
      const steps = await walk.run();
      expect(steps.length).toBeGreaterThanOrEqual(4);
      expect(steps.length).toBeLessThanOrEqual(8);
      for (const step of steps) {
        expect(step.title.trim(), guide).not.toBe("");
        expect(step.text.trim(), step.title).not.toBe("");
        for (const ref of step.code ?? []) {
          const [path = "", name = ""] = ref.split("#");
          const fns = graph.files[path]?.functions.map((f) => f.name) ?? [];
          expect(fns, `${step.title}: ${ref}`).toContain(name);
        }
      }
      expect(
        steps.some((s) => (s.code ?? []).length > 0),
        guide,
      ).toBe(true);
      expect(walk.questions.length).toBeGreaterThanOrEqual(2);
      expect(walk.questions.length).toBeLessThanOrEqual(3);
      for (const q of walk.questions) {
        expect(q.options.length, q.q).toBeGreaterThanOrEqual(3);
        expect(new Set(q.options).size, q.q).toBe(q.options.length);
        expect(q.answer, q.q).toBeGreaterThanOrEqual(0);
        expect(q.answer, q.q).toBeLessThan(q.options.length);
        expect(q.why.trim(), q.q).not.toBe("");
      }
    });
  }
});
