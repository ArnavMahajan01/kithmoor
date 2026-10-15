// Reads context/guide-story.md: the guides in reading order, each with what it adds, builds on, changes and leads to.
// Pure: it takes the file's text and returns plain data, so the page and the tests share it.

/** One guide in the story. `path` is relative to guides/, e.g. "02-world-model/02-clock.md". */
export interface StoryStep {
  readonly path: string;
  readonly title: string;
  readonly adds: string;
  readonly buildsOn: readonly string[];
  readonly changes: string;
  readonly leadsTo: string;
}

/** One guide folder: its heading, the paragraph under it, and its guides in order. */
export interface StoryPhase {
  readonly folder: string;
  readonly title: string;
  readonly summary: string;
  readonly steps: readonly StoryStep[];
}

export interface Story {
  /** Everything before the first phase heading (the introduction and the at-a-glance table), as markdown. */
  readonly intro: string;
  readonly phases: readonly StoryPhase[];
}

const LINK = /\[([^\]]*)\]\(([^)]+)\)/g;
const GUIDES_PREFIX = "../guides/";

/** A link target in the story ("../guides/x/y.md") as a path relative to guides/ ("x/y.md"); null if not a guide. */
export function guidePathOf(href: string): string | null {
  return href.startsWith(GUIDES_PREFIX) && href.endsWith(".md")
    ? href.slice(GUIDES_PREFIX.length)
    : null;
}

function field(lines: readonly string[], name: string): string {
  const prefix = `- ${name}:`;
  const line = lines.find((l) => l.startsWith(prefix));
  return line ? line.slice(prefix.length).trim() : "";
}

function parseStep(heading: string, body: readonly string[]): StoryStep | null {
  const match = /^\[[^\]]*\]\(([^)]+)\):\s*(.*)$/.exec(heading);
  const path = match?.[1] ? guidePathOf(match[1]) : null;
  if (!match || path === null) return null;
  const buildsOnText = field(body, "Builds on");
  const buildsOn = [...buildsOnText.matchAll(LINK)]
    .map((m) => guidePathOf(m[2] ?? ""))
    .filter((p): p is string => p !== null);
  return {
    path,
    title: (match[2] ?? "").trim(),
    adds: field(body, "Adds"),
    buildsOn,
    changes: field(body, "Changes"),
    leadsTo: field(body, "Leads to"),
  };
}

/**
 * Parses the story file. `## folder: Title` starts a phase (only headings whose first word names a folder, so
 * "## At a glance" stays in the introduction); `### [path](../guides/path): Title` starts a guide, followed by
 * `- Adds:`, `- Builds on:`, `- Changes:` and `- Leads to:` lines. O(n) in the length of the text.
 */
export function parseStory(text: string): Story {
  const lines = text.split("\n");
  const intro: string[] = [];
  const phases: { folder: string; title: string; summary: string[]; steps: StoryStep[] }[] = [];
  let step: { heading: string; body: string[] } | null = null;

  const closeStep = () => {
    const phase = phases.at(-1);
    if (step && phase) {
      const parsed = parseStep(step.heading, step.body);
      if (parsed) phase.steps.push(parsed);
    }
    step = null;
  };

  for (const line of lines) {
    const phaseHeading = /^## ([\w-]+): (.*)$/.exec(line);
    if (phaseHeading && /^(\d\d-|dev-tools)/.test(phaseHeading[1] ?? "")) {
      closeStep();
      phases.push({
        folder: phaseHeading[1] ?? "",
        title: phaseHeading[2] ?? "",
        summary: [],
        steps: [],
      });
      continue;
    }
    if (line.startsWith("### ")) {
      closeStep();
      step = { heading: line.slice(4).trim(), body: [] };
      continue;
    }
    if (step) step.body.push(line);
    else if (phases.length > 0) phases.at(-1)?.summary.push(line);
    else intro.push(line);
  }
  closeStep();

  return {
    intro: intro.join("\n").trim(),
    phases: phases.map((p) => ({ ...p, summary: p.summary.join("\n").trim() })),
  };
}

/** Every step in reading order. O(steps). */
export function allSteps(story: Story): StoryStep[] {
  return story.phases.flatMap((phase) => phase.steps);
}

export interface StoryGaps {
  /** Guide files that have no entry in the story. */
  readonly missing: readonly string[];
  /** Story entries (or "Builds on" links) that name a guide file that does not exist. */
  readonly unknown: readonly string[];
}

/**
 * Compares the story with the guide files that exist (paths relative to guides/; README.md is not a guide).
 * O(G + S) for G guide files and S story links.
 */
export function storyGaps(story: Story, guideFiles: readonly string[]): StoryGaps {
  const files = new Set(guideFiles.filter((f) => f !== "README.md"));
  const steps = allSteps(story);
  const told = new Set(steps.map((s) => s.path));
  const named = new Set(steps.flatMap((s) => [s.path, ...s.buildsOn]));
  return {
    missing: [...files].filter((f) => !told.has(f)).sort(),
    unknown: [...named].filter((f) => !files.has(f)).sort(),
  };
}

/** The guides that list `path` under "Builds on": what comes after it. O(steps). */
export function usedBy(story: Story, path: string): StoryStep[] {
  return allSteps(story).filter((s) => s.buildsOn.includes(path));
}
