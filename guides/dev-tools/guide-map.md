# The Guide Map (the guides as one story)

Covers: the guide story, its page, and the visual village (not numbered specs; added at the author's request). Folder: [tools/guide-map/](../../tools/guide-map). The story itself: [context/guide-story.md](../../context/guide-story.md). Run it with `npm run guides`. Last updated: 2026-10-15.

## What it is for

Each guide explains one part of the code. What the guides don't show on their own is **how the parts build on each other**: that walking needed the clock and the map, that the tick learned to finish walks, that memory changed what the decision prompt contains. [context/guide-story.md](../../context/guide-story.md) tells that story, guide by guide, in reading order. For each guide it gives four things:

| Field | Answers |
|---|---|
| **Adds** | What this part brings that wasn't there before |
| **Builds on** | Which earlier guides it needs (links) |
| **Changes** | What it changes in parts that came before it |
| **Leads to** | What later parts use it for |

This page shows that story beside the guides, so you can read one guide and see where it fits, then jump to what it builds on or what comes next. Each guide also has a **Visual** tab: a basic village UI showing what existed after that step, running the real code (see below).

Like the [viewer](viewer.md), it is a developer-only page that the production build never includes. It changes nothing in the game.

## Running it

```bash
npm run guides
```

This starts the Vite dev server and opens `/tools/guide-map/index.html`. Saving a guide or the story file reloads the page.

## What you see

```
┌ Kithmoor guide map ─────────────────────────────────────────── [Filter files…] ┐
│ The story            │  (home) the introduction, the at-a-glance table, then    │
│ 02-WORLD-MODEL       │  each phase as a timeline:                               │
│   World model overview│    ① The clock                                          │
│   The clock          │       Adds · Builds on (links) · Changes · Leads to ·    │
│   …                  │       Used by (worked out: the guides that build on it)  │
│ 03-ACTIONS           │                                                          │
│   …                  │  (a guide) its place in the story at the top, with       │
│ ALL MARKDOWN FILES   │  ← previous and next →, then the guide itself            │
│ ▸ context (12)       │                                                          │
│ ▸ context/progress … │                                                          │
└──────────────────────┴──────────────────────────────────────────────────────────┘
```

- **The left list** has the story's guides by phase, then **every other markdown file** in `guides/` and `context/` (the context files, feature specs and progress records) in folders you can open. The filter box narrows the list by name.
- **The story** (home) is the whole of `guide-story.md` as a timeline. Each card links to its guide, and its "Builds on" and "Used by" chips link to other guides.
- **A guide** opens with its story card on top (where it sits, step N of all, previous and next), then the guide itself. Links to other guides and context files open in the page; links to source files show the file's name (hover for the path), since the browser can't open them.
- If the story is out of date (a guide with no entry, or an entry for a file that doesn't exist), a yellow note at the top of the story says which.

## The Visual tab

Every guide in the story opens on its **Visual** tab (the **Guide text** tab has the guide itself). It shows:

- **Three boxes:** what this step improved, what was still missing or limited after it, and what to click to see it.
- **The village as it was after this step.** Parts switch on in story order: at *The clock* there is only a clock; *Places and routes* adds the map and route finding; *Objects* adds things in places; *Villagers* adds the dots; the actions guides add the *Do something* panel one action at a time; the brain guides add the brain-call log, the retry, the queue and similarity; decisions add *Everyone due thinks* and the prompt each villager was given; then the referee, memories, reflection, relationships, facts and claim checks, conversations, and finally you as the player with your journal. Whatever is new in the step is outlined in blue, labelled "new in this step", and listed first.

This is **not** what the game will look like (that comes with the Phaser and UI phases). It is a basic stand-in so you can see each part working.

**It runs the real simulation and the real minds.** Every button calls real code (`performAction`, `tick`, `runMindStep`, `runClaimChecks`, `runConversationStep`, `replyToPlayer`, `runReflections`, …). Only the model is replaced: its answers are **scripted** (a short rotating list of decisions, fixed conversation lines, a referee that says yes, keyword-based claim matching), and they still go through the brain's real checking and retry. So refusals, routes, walking times, who learns what, rumours, lies and memories are exactly what the game's code does. The village starts with the four sample facts from the knowledge tests (Mara saw the relic and the lantern; Tom knows his debt), so the knowledge steps have something to show.

The village is shared between guides: what you do on one guide is still there on the next, until **Reset village**. Moving to an earlier guide only hides the panels that didn't exist yet. **Gather everyone** buttons are a dev shortcut (no walking, no events) so speech and conversations have listeners.

## How it works inside

| File | What it does |
|---|---|
| [story.ts](../../tools/guide-map/story.ts) | `parseStory` reads `guide-story.md` into phases and steps; `storyGaps` compares it with the guide files; `usedBy` finds the guides that build on one |
| [markdown.ts](../../tools/guide-map/markdown.ts) | A small markdown renderer for what the guides use (headings, lists, tables, code, links), so the page needs no package |
| [links.ts](../../tools/guide-map/links.ts) | Works out where a link in a file points (another document, a heading, a web page, or a source file) and the page addresses (`#/doc/guides/…`) |
| [scenes.ts](../../tools/guide-map/scenes.ts) | For every guide: which parts of the visual village it switches on, and its improved / not yet / try this lines |
| [lab.ts](../../tools/guide-map/lab.ts) | The visual village's engine: one function per button, each calling the real sim and minds with a scripted brain that records every call |
| [stage.ts](../../tools/guide-map/stage.ts) | Draws the visual village (the map as SVG and the panels) for the parts switched on so far |
| [main.ts](../../tools/guide-map/main.ts) | Connects them to the page. Markdown files are found with Vite's `import.meta.glob` and loaded only when opened, so a new guide appears without any change here |
| [index.html](../../tools/guide-map/index.html) | The page and its styles |

They are tested in [story.test.ts](../../tools/guide-map/story.test.ts), [render.test.ts](../../tools/guide-map/render.test.ts), [scenes.test.ts](../../tools/guide-map/scenes.test.ts) and [lab.test.ts](../../tools/guide-map/lab.test.ts) (every button of the lab, run on the real code).

## Keeping the story current

`story.test.ts` also reads the real `guide-story.md` and every file in `guides/`, and fails (as part of `npm test`) when:

- a guide file has no entry in the story;
- an entry, or a "Builds on" link, names a guide file that doesn't exist;
- an entry has an empty field, a guide appears twice, or a guide builds on itself;
- a guide has no scene in `scenes.ts`, a scene has an empty list, or a part of the visual village is switched on by no guide (or by two).

So adding, renaming or removing a guide without updating the story breaks the build. Whether the words still describe the code correctly is the part a test can't check: when a change alters how parts fit together, update the matching entries in the same change (the rule is in [code-standards.md](../../context/code-standards.md) under "Guides").

The story's format is fixed so the page can read it: a `## folder: Title` heading per guide folder with a short paragraph, then a `### [path](../guides/path): Title` heading per guide with `- Adds:`, `- Builds on:`, `- Changes:` and `- Leads to:` lines.
