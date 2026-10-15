import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { FEATURES, SCENES, featuresUpTo } from "./scenes";
import { allSteps, parseStory } from "./story";

const paths = allSteps(
  parseStory(
    readFileSync(join(import.meta.dirname, "..", "..", "context", "guide-story.md"), "utf8"),
  ),
).map((s) => s.path);

describe("the visual scenes", () => {
  it("has a scene for every guide in the story, and none for a guide that isn't in it", () => {
    expect(Object.keys(SCENES).sort()).toEqual([...paths].sort());
  });

  it("switches on every feature exactly once", () => {
    const unlocked = paths.flatMap((p) => SCENES[p]?.unlocks ?? []);
    expect([...unlocked].sort()).toEqual([...FEATURES].sort());
  });

  it("says what helped, what is missing, and what to try, for every step", () => {
    for (const path of paths) {
      const scene = SCENES[path];
      expect.soft(scene?.helped.length, path).toBeGreaterThan(0);
      expect.soft(scene?.notYet.length, path).toBeGreaterThan(0);
      expect.soft(scene?.tryThis.length, path).toBeGreaterThan(0);
    }
  });

  it("builds the village up in story order", () => {
    const clock = paths.indexOf("02-world-model/02-clock.md");
    expect(featuresUpTo(paths, clock - 1).has("clock")).toBe(false);
    expect(featuresUpTo(paths, clock).has("clock")).toBe(true);
    expect(featuresUpTo(paths, paths.length - 1).size).toBe(FEATURES.length);
  });
});
