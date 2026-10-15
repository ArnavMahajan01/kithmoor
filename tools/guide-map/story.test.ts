import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { allSteps, guidePathOf, parseStory, storyGaps, usedBy } from "./story";

const ROOT = join(import.meta.dirname, "..", "..");

function guideFiles(dir = join(ROOT, "guides")): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return guideFiles(full);
    return entry.name.endsWith(".md")
      ? [relative(join(ROOT, "guides"), full).split("\\").join("/")]
      : [];
  });
}

const SAMPLE = `# Title

Intro text.

## At a glance

| a | b |
|---|---|

## 02-world-model: The board

The first phase.

### [02-world-model/02-clock.md](../guides/02-world-model/02-clock.md): The clock
- Adds: Game time.
- Builds on: [01](../guides/02-world-model/01-core-ideas.md)
- Changes: Nothing.
- Leads to: Walking.

### [02-world-model/01-core-ideas.md](../guides/02-world-model/01-core-ideas.md): Core ideas
- Adds: Methods.
- Builds on: (nothing)
- Changes: Nothing.
- Leads to: Everything.

## dev-tools: Tools

### [dev-tools/viewer.md](../guides/dev-tools/viewer.md): Viewer
- Adds: A page.
- Builds on: [clock](../guides/02-world-model/02-clock.md), [core](../guides/02-world-model/01-core-ideas.md)
- Changes: Nothing.
- Leads to: The screen.
`;

describe("parseStory", () => {
  const story = parseStory(SAMPLE);

  it("keeps everything before the first phase as the introduction, including other ## headings", () => {
    expect(story.intro).toContain("Intro text.");
    expect(story.intro).toContain("## At a glance");
  });

  it("reads phases with their summary and steps in order", () => {
    expect(story.phases.map((p) => p.folder)).toEqual(["02-world-model", "dev-tools"]);
    expect(story.phases[0]?.summary).toBe("The first phase.");
    expect(allSteps(story).map((s) => s.path)).toEqual([
      "02-world-model/02-clock.md",
      "02-world-model/01-core-ideas.md",
      "dev-tools/viewer.md",
    ]);
  });

  it("reads each field, and Builds on as guide paths", () => {
    const clock = allSteps(story)[0];
    expect(clock).toEqual({
      path: "02-world-model/02-clock.md",
      title: "The clock",
      adds: "Game time.",
      buildsOn: ["02-world-model/01-core-ideas.md"],
      changes: "Nothing.",
      leadsTo: "Walking.",
    });
    expect(allSteps(story)[1]?.buildsOn).toEqual([]);
  });

  it("finds what builds on a guide", () => {
    expect(usedBy(story, "02-world-model/01-core-ideas.md").map((s) => s.path)).toEqual([
      "02-world-model/02-clock.md",
      "dev-tools/viewer.md",
    ]);
  });

  it("reports guides missing from the story and entries for files that don't exist", () => {
    const gaps = storyGaps(story, [
      "README.md",
      "02-world-model/02-clock.md",
      "dev-tools/viewer.md",
      "new.md",
    ]);
    expect(gaps.missing).toEqual(["new.md"]);
    expect(gaps.unknown).toEqual(["02-world-model/01-core-ideas.md"]);
  });

  it("takes only links into guides/ as guide paths", () => {
    expect(guidePathOf("../guides/a/b.md")).toBe("a/b.md");
    expect(guidePathOf("../src/sim/clock.ts")).toBeNull();
    expect(guidePathOf("architecture-context.md")).toBeNull();
  });
});

// The real story file must keep up with the guides: this is what makes "update context/guide-story.md" a rule that
// can't be forgotten.
describe("context/guide-story.md", () => {
  const story = parseStory(readFileSync(join(ROOT, "context", "guide-story.md"), "utf8"));

  it("has an entry for every guide file, and no entry for a file that doesn't exist", () => {
    expect(storyGaps(story, guideFiles())).toEqual({ missing: [], unknown: [] });
  });

  it("fills in every field of every entry", () => {
    for (const step of allSteps(story)) {
      expect.soft(step.title, step.path).not.toBe("");
      expect.soft(step.adds, step.path).not.toBe("");
      expect.soft(step.changes, step.path).not.toBe("");
      expect.soft(step.leadsTo, step.path).not.toBe("");
    }
  });

  it("names each guide once, and never lists a guide as building on itself", () => {
    const paths = allSteps(story).map((s) => s.path);
    expect(new Set(paths).size).toBe(paths.length);
    for (const step of allSteps(story)) expect(step.buildsOn).not.toContain(step.path);
  });
});
