# The Guide Map (the guides as one story)

Covers: the guide story, its page, the visual village, the code graph, types with real examples, the animations, and the walkthroughs and quizzes (not numbered specs; added at the author's request). Folder: [tools/guide-map/](../../tools/guide-map). The story itself: [context/guide-story.md](../../context/guide-story.md). Run it with `npm run guides`. Last updated: 2026-10-18.

## What it is for

Each guide explains one part of the code. What the guides don't show on their own is **how the parts build on each other**: that walking needed the clock and the map, that the tick learned to finish walks, that memory changed what the decision prompt contains. [context/guide-story.md](../../context/guide-story.md) tells that story, guide by guide, in reading order. For each guide it gives four things:

| Field | Answers |
|---|---|
| **Adds** | What this part brings that wasn't there before |
| **Builds on** | Which earlier guides it needs (links) |
| **Changes** | What it changes in parts that came before it |
| **Leads to** | What later parts use it for |

This page shows that story beside the guides, so you can read one guide and see where it fits, then jump to what it builds on or what comes next. Each guide has four tabs:

| Tab | Shows |
|---|---|
| **Visual** | A basic village UI showing what existed after that step, running the real code |
| **Guide text** | The guide itself; links to source files open in VS Code |
| **Code graph** | The files the guide explains, who uses them and what they use, built from the code; click a file to see its functions and their calls |
| **Types & examples** | The types the guide's files define (like `WorldState`), each as written in the code beside a real value from the game |
| **Animated** | The walkthrough played as two animations side by side: the village map and the parts of the code |
| **Walkthrough & quiz** | One example followed step by step on the real code, with the functions doing the work lit up, then 2–3 questions |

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

This is **not** what the game will look like (that comes with the 3D game and UI phases, from phase 14). It is a basic stand-in so you can see each part working.

**It runs the real simulation and the real minds.** Every button calls real code (`performAction`, `tick`, `runMindStep`, `runClaimChecks`, `runConversationStep`, `replyToPlayer`, `runReflections`, …). Only the model is replaced: its answers are **scripted** (a short rotating list of decisions, fixed conversation lines, a referee that says yes, keyword-based claim matching), and they still go through the brain's real checking and retry. So refusals, routes, walking times, who learns what, rumours, lies and memories are exactly what the game's code does. The village starts with the four sample facts from the knowledge tests (Mara saw the relic and the lantern; Tom knows his debt), so the knowledge steps have something to show.

The village is shared between guides: what you do on one guide is still there on the next, until **Reset village**. Moving to an earlier guide only hides the panels that didn't exist yet. **Gather everyone** buttons are a dev shortcut (no walking, no events) so speech and conversations have listeners.

## The Code graph tab

```
 FILES THAT USE THEM        THIS GUIDE'S FILES              FILES THEY USE
 ┌──────────┐              ┌─────────────┐   ┌───────────┐   ┌──────────┐
 │ runner.ts│ ───────────▶ │ scheduler.ts│──▶│invariants │──▶│ clock.ts │
 └──────────┘              └─────────────┘   └───────────┘   └──────────┘
```

- **Boxes are files; an arrow means "uses"** (imports from), and mostly runs left to right. Blue boxes are the files this guide explains (the source files it links to); on the left, files that use them; on the right, files they use. At most six neighbours are drawn on each side; the caption says how many more there are.
- **Hover** a box: its arrows light up and the rest fades, so a busy picture can be read one file at a time.
- **Click** a file: a panel opens with what the file is for, a small graph of its functions (an arrow means "calls"; blue ones are exported, grey ones are helpers only that file uses), and every function with its doc line, what it calls in other files and what calls it. Each of those is a button that opens that file, and every function name opens in VS Code at its line.
- **A guide with more than 16 files** (the overviews, the file map) shows **folders** instead: one box per folder, an arrow where anything in one uses anything in the other. Click a folder to see its files.
- **Zoom** with − / 100% / +.

It is **built from the code** every time the page loads (and when a source file changes): `buildCodeGraph` reads every `.ts` and `.tsx` file in `src/` and `tools/` (not tests; the Preact overlay is `.tsx`) with the TypeScript parser, without type-checking, and records imports (following the path aliases and `export * from` chains), functions with their lines and first doc sentence, and which function calls which. Nothing is drawn by hand, so it can't go out of date. Calls through objects (`brain.think`) aren't followed, only calls to named functions.

## The Types & examples tab

For each file the guide explains, the types it exports (interfaces and type aliases), one card each: the name (opens in VS Code at its line), its doc line, **how it's defined** (the code as written) and **a real example**. So `WorldState` is shown beside an actual world, `MemoryRecord` beside one of Mara's memories, `CallLogEntry` beside a logged decision call, `RunReport` beside a run's report.

The examples come from [samples.ts](../../tools/guide-map/samples.ts): one real run of the village (two days, the offline villagers, the scripted player asking everyone about the relic, its call log and report) plus a few direct calls (a decision analysed for Tom at the river, a referee verdict). They're built once, the first time the tab opens (about a second). Examples are shortened to be readable (`trimSample`): every field of the value itself, but only the first few items of lists inside it (“… 12 more”); a very big value (a whole world) shows one line per field with what's inside summarised, and **Show more of it** opens a deeper view. Types that are option bags, function types or small unions say why they have no example.

## Folding the list

Each phase in the left-hand list folds and unfolds (the ▸ arrow beside its name, with how many guides it has); **Collapse all** and **Expand all** do every phase at once. The phase you are reading always stays open, and so does every phase while you type in the filter. What you folded is remembered in this browser (`localStorage`).

## The Animated tab

The walkthrough's example, played as two animations side by side, with the same Back / Next / Play and step dots (the two tabs share the step you're on).

- **In the village** (left): the village map as it was after the step. Villagers who moved since the step before **walk their real route** (`findRoute`); someone who set off but hasn't arrived shows a moving dashed line to where they're going. What happened appears as labels, one after another: **bubbles** for speech, **banners** for scenes (the director, the bishop's agent), red for refusals and lies, green for a fact passed on, amber for a rumour, and plain labels for the rest (picked up, opened, accused). Places where something happened glow, and the clock shows the time. A step that changes nothing in the village says so; a guide whose work never touches the village (the brain, prompts) shows only the right-hand side.
- **How the code does it** (right): seven boxes for the parts of the code: Tools, Content, World & rules (`src/sim`), Minds, Brain, Model (the adapter talking to Ollama, or the stand-in), and Shared helpers. The boxes whose functions do this step's work glow and pulse, the functions are named under them, and a dot travels to them from the part that worked in the step before. Faint dashed lines behind show the usual direction of calls.

Nothing is animated by hand. The map comes from the `world` a walkthrough step returns (the world after that step), compared with the step before; the flow comes from the functions the step names (`partOf` turns `src/minds/…` into Minds, and so on). So a walkthrough that names the right functions and returns its worlds animates itself. `anim-view.ts` draws both; `anim-view.test.ts` draws every step of every walkthrough.

## The Walkthrough & quiz tab

Each guide has a walkthrough in [tools/guide-map/walkthroughs/](../../tools/guide-map/walkthroughs) (one file per phase). When the tab opens it **runs one example on the real code**: the decision prompt really built for Mara, the route really found from the river to the chapel, a harness day really run with the offline villagers. Each step has a title, a sentence or three, the real output at that point, and the functions doing the work.

- **Back / Next / Play** move through the steps (Play advances every few seconds); the numbered dots jump to any step.
- **The chain beside it** lists the walkthrough's functions top to bottom; the ones doing the work now glow, and a dot travels along the arrow from the step before. Click one to open its file in the code graph, or its name below to open it in VS Code.
- **Check yourself** has 2–3 questions. Pick an answer to see whether it's right and why; Try again clears them.

Where a model is needed, a scripted one answers (for conversations and claims, the harness's offline villagers, which speak from what each villager really holds), and the brain's real checking still runs. Steps say so when an example is simplified (the mystery hands the player clues directly, "as if told").

## Opening a tab by link

`?tab=graph`, `?tab=types`, `?tab=anim`, `?tab=walk` or `?tab=text` in the address opens guides on that tab, `?step=3` opens the walkthrough and the animation on that step, and `?file=src/sim/scheduler.ts` opens that file in the code graph: for example `/tools/guide-map/index.html?tab=graph&file=src/sim/scheduler.ts#/doc/guides/02-world-model/09-time-and-thinking.md`.

## How it works inside

| File | What it does |
|---|---|
| [story.ts](../../tools/guide-map/story.ts) | `parseStory` reads `guide-story.md` into phases and steps; `storyGaps` compares it with the guide files; `usedBy` finds the guides that build on one |
| [markdown.ts](../../tools/guide-map/markdown.ts) | A small markdown renderer for what the guides use (headings, lists, tables, code, links), so the page needs no package |
| [links.ts](../../tools/guide-map/links.ts) | Works out where a link in a file points (another document, a heading, a web page, or a source file) and the page addresses (`#/doc/guides/…`) |
| [scenes.ts](../../tools/guide-map/scenes.ts) | For every guide: which parts of the visual village it switches on, and its improved / not yet / try this lines |
| [lab.ts](../../tools/guide-map/lab.ts) | The visual village's engine: one function per button, each calling the real sim and minds with a scripted brain that records every call |
| [stage.ts](../../tools/guide-map/stage.ts) | Draws the visual village (the map as SVG and the panels) for the parts switched on so far |
| [code-graph.ts](../../tools/guide-map/code-graph.ts) | `buildCodeGraph`: files, imports, functions and calls from the source, with the TypeScript parser (Node only; the dev server runs it, see `vite.config.ts`, and serves it as `virtual:code-graph`) |
| [guide-graph.ts](../../tools/guide-map/guide-graph.ts) | Which files a guide is about (`focusFiles`), its neighbours, the folder view, and the layered layout (`layers`, `place`, `edgePath`); also the inside of one file and the walkthrough chain |
| [graph-view.ts](../../tools/guide-map/graph-view.ts) | Draws the Code graph tab (SVG and the file panel); `editorHref` makes the VS Code links |
| [walk-view.ts](../../tools/guide-map/walk-view.ts) | Draws the Walkthrough & quiz tab |
| [samples.ts](../../tools/guide-map/samples.ts) | Real example values for the types, keyed `path#TypeName`, and `trimSample` |
| [types-view.ts](../../tools/guide-map/types-view.ts) | Draws the Types & examples tab |
| [anim-view.ts](../../tools/guide-map/anim-view.ts) | Draws the Animated tab: `mapPicture` (the village, using the viewer's map positions) and `flowPicture` (the parts of the code) |
| [walkthroughs/](../../tools/guide-map/walkthroughs) | One walkthrough per guide, a file per phase, with `kit.ts` (shared helpers) and `types.ts` |
| [main.ts](../../tools/guide-map/main.ts) | Connects them to the page. Markdown files are found with Vite's `import.meta.glob` and loaded only when opened, so a new guide appears without any change here |
| [index.html](../../tools/guide-map/index.html) | The page and its styles |

They are tested in [story.test.ts](../../tools/guide-map/story.test.ts), [render.test.ts](../../tools/guide-map/render.test.ts), [scenes.test.ts](../../tools/guide-map/scenes.test.ts), [lab.test.ts](../../tools/guide-map/lab.test.ts) (every button of the lab, run on the real code), [code-graph.test.ts](../../tools/guide-map/code-graph.test.ts) (the real graph: imports, aliases, calls across files, every guide's picture, the folder view), [walkthroughs.test.ts](../../tools/guide-map/walkthroughs/walkthroughs.test.ts) (every walkthrough run on the real code), [anim-view.test.ts](../../tools/guide-map/anim-view.test.ts) (every step of every walkthrough animated) and [samples.test.ts](../../tools/guide-map/samples.test.ts) (every example names a type the code really exports, and the tab draws for every guide).

## Keeping the story current

`story.test.ts` also reads the real `guide-story.md` and every file in `guides/`, and fails (as part of `npm test`) when:

- a guide file has no entry in the story;
- an entry, or a "Builds on" link, names a guide file that doesn't exist;
- an entry has an empty field, a guide appears twice, or a guide builds on itself;
- a guide has no scene in `scenes.ts`, a scene has an empty list, or a part of the visual village is switched on by no guide (or by two);
- a guide has no walkthrough, a walkthrough fails to run, has fewer than 4 or more than 8 steps, names a function that doesn't exist (`path#name`), or has a malformed question (`walkthroughs.test.ts`).

So adding, renaming or removing a guide without updating the story breaks the build. Whether the words still describe the code correctly is the part a test can't check: when a change alters how parts fit together, update the matching entries in the same change (the rule is in [code-standards.md](../../context/code-standards.md) under "Guides").

The story's format is fixed so the page can read it: a `## folder: Title` heading per guide folder with a short paragraph, then a `### [path](../guides/path): Title` heading per guide with `- Adds:`, `- Builds on:`, `- Changes:` and `- Leads to:` lines.

The settings guide unlocks a Preferences and controls panel with actual preset values, a checked conflicting-key example and a link to the scripted live 3D demo. Its executable walkthrough uses isolated storage rather than changing browser preferences.
