# Medium Articles

The articles live in `socials/`, in the folder of the phase each one is about (`socials/08-knowledge/13-telling-a-clue-from-a-rumour.md`), with their pictures in that folder's `images/` (see `socials/README.md`). This file holds the decisions about them: what the series is, how an article should read and look, and the rule for keeping it going. Read it before writing or changing an article.

## What the series is

A running series about building Kithmoor, a village mystery game where the villagers are driven by a language model. It is written by the project's author, in the first person, for people who like games and are curious about AI but are not necessarily programmers. Each article explains one idea of the project and why it was done that way. It is a journal of the build, not documentation (the plain-language documentation is `guides/`) and not a tutorial that the reader must follow along with.

The first eleven articles were written together on 2026-10-11 and cover everything built up to the end of the `06-referee` phase. After that the series grows one article at a time (see the rule below).

## The one rule that keeps the series useful

**Every important step of the project gets its own new article. An article that has been written is never reworked to include something new.**

- When something important happens, add a new file with the next number. Do not extend an older article to cover it, even if the topic is close. If the new piece builds on an older article, say so in the new one and link back to it.
- An old article may be edited only to fix a factual mistake, a typo, or a broken link. The one exception is a change the author asks for (such as the cover pictures added to articles 13 to 15 on 2026-10-14); it is marked in the metadata block (`updated:`). A correction is made in place and marked in the metadata block (`corrected:`). It is never a reason to add new material.
- Numbers in an article (test counts, sizes, scores) are true on the day it was written. Say "at the time of writing" where it matters. Do not update them later; the next article gives the newer numbers.
- If an earlier article turns out to be wrong in a way that matters (a decision was reversed, a result did not hold), write a new article saying so, and add a one-line correction note to the old one.

### What counts as important (write an article)

- A phase from the specs finishes (a whole folder in `context/feature-specs/`).
- A decision that changes how the project works or what it is (a rule, a boundary, a tool choice).
- The first time something runs against a real model, or a result comes back that taught something, good or bad.
- A setup or tooling milestone someone else could copy (installing the local model, making it start and stop with the app).
- A mistake or a surprise with a clear lesson.

### What does not (no article)

- A single spec in the middle of a phase, unless it is one of the above.
- Refactors, renames, small fixes, wording changes in docs.
- Anything that cannot be explained without reading the code. If it needs the code open, it belongs in `guides/`.

Several small things that belong together may be one article. Two unrelated important things are two articles.

## How to write the next article

Do these in the same change as the work that earned the article, right after the progress record and the guide:

1. Pick the next free number and write `socials/<phase folder>/NN-short-name.md` using the template below (a new phase gets a new folder named like its spec folder, with a `README.md` like the others).
2. Take every fact and number from `context/progress/*.md`, the guides, or a command you ran. Do not state anything about the project that you did not check.
3. Add the pictures it needs (see Images) to the folder's `images/`.
4. Add a row to the series table below and to the folder's `README.md`.
5. Add one line to the progress tracker's session notes saying which article was written.
6. Add the matching social posts (an announcement tweet, and a thread or Reddit post when there is a story) following `context/social-posts.md`.

## Voice and style

These come from the author's earlier articles (Joi validation with Node.js and Postman, parts 1 and 2; CI/CD with GitHub Actions, CodeDeploy and EC2), which were written by hand. The goal is that a new article sounds like the same person wrote it.

What those articles do, and what the new ones should keep doing:

- **Start plainly.** The first paragraph says what the article is about and why anyone would care, in simple words. A question to the reader ("Ever wondered how...?") is fine now and then.
- **Short, direct sentences.** Everyday words. Explain a term in one line the first time it appears (a seed, a schema, a model). Prefer "use" over "utilise".
- **Talk to the reader.** "Let's", "we", "you". The author says "I" for what they did and decided.
- **A little informal.** A friendly aside is fine. Excitement is fine in small amounts. Do not try to sound clever.
- **NOTE: callouts.** A line starting with `NOTE:` for a warning, a caveat, or a "this part is simplified". Use them.
- **Terms as bullet lists.** When there are several named things, a bullet list with the term first and a short explanation after it, as the Joi articles do.
- **A Summary at the end.** A heading called `Summary`, one line like "Now let's take a step back and revise what we learnt today", then 4 to 6 short bullets.
- **Pointers to the series.** Near the end: a link to the previous article, and the name of the next one. Real links are filled in when each article is published; until then the file name stands in.

What to avoid, so it does not read as generated:

- **No em dashes and no semicolons.** Not anywhere in an article, including the captions. Use a full stop or a comma, or rewrite the sentence. Colons are for introducing a list or a short quote, not for building every second sentence.
- **No bold text inside bullets or numbered lists.** The author's own lists are plain, with the term first and a short explanation after it. Bold is for nothing in the body.
- **No feelings or opinions that nobody told us the author has.** No "I love", "I value", "the part I care about", "I did not expect". Say what happened and what was decided. If an opinion belongs in the article, it comes from the author.
- **No punchy lines that announce a point**, such as "That is the idea.", "And that is the point.", "Here is where it gets tricky." Say the thing directly.
- **Not too many very short sentences in a row**, and not many "It is X. It is Y." pairs. Let a sentence run a little longer, the way the author's articles do.

- No openers like "In today's fast-paced world" and no closing lines that announce the moral.
- No stacked buzzwords ("revolutionary", "game-changing", "seamless", "delve", "landscape", "unlock the power"). Say what the thing does.
- Do not overuse dashes, bold text, or three-item lists. Not every paragraph needs a heading.
- No invented stories. Never write something the author did, felt, or said unless it is in the project record or the author told us. Do not invent quotes, readers, or timelines.
- Do not claim more than was proven. If something was only tested with a fake model, say so.

## Depth

The reader should come away understanding the idea, not the code.

- Explain with a picture or an everyday comparison first, then say how it works in a few sentences.
- Code is allowed only when a short example makes the point clearer: at most about 12 lines, one snippet per article is plenty, and always followed by a plain sentence about what it shows. Prefer real output (a transcript, a settings file) to code.
- No file paths, function names, or schema listings except where the reader would want to look them up. Name a tool or command if the reader could run it (`npm run brain:ping`).
- Say what was tried and what went wrong as well as what worked. The honest parts are the interesting parts.

## Length and shape

- About 700 to 1,300 words. A shorter article is fine if the idea is small; if it runs past 1,300, it is probably two articles.
- Title: plain and specific, in the style of the author's earlier titles, with a colon and a subtitle if it helps ("Unlocking the Power of CI/CD: A Step-by-Step Guide with ...").
- One main idea per article, in the order: why this matters, how it works, what happened when it was built or run, what is not done yet, summary.
- Say what is not built or not known yet. The game is unfinished and the articles should say so.

## Each file starts with a metadata block

Medium ignores it; it is for us. It sits in an HTML comment at the top of the file:

```
<!--
status: draft | ready | published
written: 2026-10-11
covers: specs 001-052e (or the milestone)
images: viewer-village.png, event-log.png
corrected: (date and one line, only if a mistake was fixed)
-->
```

Every article starts as `draft`. The author reads it, changes anything that does not sound like them, and sets it to `ready` and then `published`. These are drafts written for the author to edit, not finished posts.

## Honesty about how it is built

The project is built with an AI coding assistant (Claude Code), working from the specs in this repository. The series says so, and the first two articles explain how it works in practice. Do not write an article that implies the code or the writing came from nowhere. When an article says "I built", "I installed" or "I tested", that means the assistant did it under the author's direction (article 02 says so). Anything that the author themselves did, decided, or judged must come from the author or the project record; for example, the 22 referee test cases were written by the assistant, and the article must not say the author wrote them. Check Medium's current rules about AI-assisted writing before publishing and follow them. Whether to keep, trim, or expand the disclosure is the author's decision, but it should not be removed from the series without that decision.

## Images

- Every article has at least one picture. Prefer one or two good ones over many.
- Kinds that work: a diagram of an idea, a real screenshot of the tool, a card showing real output (a transcript, a chart of a real result). Do not use stock images or imply a finished game. Current 3D village captures are renderer previews until actors and controls are built. Label historical concepts as concepts.
- Files: `socials/<phase folder>/images/<name>.png`. Name them by what they show (`referee-flow.png`), not by number. PNG, about 2x size (Medium shrinks large images well and blurs small ones). Medium does not take SVG, so SVG is only the source.
- Diagrams are SVG files in the folder's `images/source/`, rendered to PNG. To render on macOS (needs Brave or Chrome; the width and height are the ones in the SVG):
  `"/Applications/Brave Browser.app/Contents/MacOS/Brave Browser" --headless=new --force-device-scale-factor=2 --window-size=<w>,<h> --screenshot=<name>.png file://<path to the svg>`
- A screenshot of the viewer: run `npx vite --port 5199`, then take the page `http://localhost:5199/tools/viewer/index.html` the same way (add `--virtual-time-budget=8000`), and stop the server afterwards.
- Look at every image before using it: text must not be cut off, and numbers in a picture must match the article and the project record.
- Colours match the viewer: cream background, tan for plain code, blue-green for the language model, grey and dashed for "not built yet".
- In the article, add an image with ordinary Markdown, followed by a one-line caption in italics: `![what it shows](images/name.png)`.

## The series

| # | File (in `socials/`) | Title | What it covers | Images | Status |
|---|------|-------|----------------|--------|--------|
| 01 | `00-01-project-and-setup/01-meet-kithmoor.md` | A Village Where Every Villager Thinks for Themselves | What the game is, and why the AI part is built last in the picture | `viewer-village.png` | draft |
| 02 | `00-01-project-and-setup/02-building-with-an-ai-assistant.md` | Building a Game with an AI Coding Assistant, Without Losing Control | Specs in order, notes, guides, tests; what I do and what it does | `spec-loop.png` | draft |
| 03 | `00-01-project-and-setup/03-the-model-proposes-the-code-decides.md` | The Model Proposes, the Code Decides | The one rule: a model's words are only a proposal | `turn-of-a-villager.png` | draft |
| 04 | `02-03-world-model-and-actions/04-the-world-before-the-ai.md` | Building the World Before the AI | Places, objects, time, events and actions | `event-log.png` | draft |
| 05 | `02-03-world-model-and-actions/05-same-seed-same-story.md` | Same Seed, Same Story | Repeatable simulations | `same-seed.png` | draft |
| 06 | `04-brain/06-one-door-to-the-model.md` | One Door to the Model | The layer between the game and any language model | `brain-layers.png` | draft |
| 07 | `04-brain/07-a-local-model-under-5gb.md` | Running an AI Model on My Own Computer for Under 5 GB | Installing Ollama, the small models, starting and stopping with the app | `disk-budget.png` | draft |
| 08 | `05-npc-decisions/08-giving-a-villager-a-mind.md` | Giving a Villager a Mind: A Thought, an Intent, and a Plan | The decision, the prompt, names to actions, the fallback | none (a short JSON example) | draft |
| 09 | `06-referee/09-when-the-ai-wants-to-fly.md` | When the AI Wants to Fly: Building the Referee | The rare second question, its budget, its limits | `referee-flow.png`, `decision-transcript.png` | draft |
| 10 | `04-brain/10-testing-a-game-that-talks-to-an-ai.md` | How Do You Test a Game That Talks to an AI? | Fake models, a fake server, record and replay | `record-and-replay.png` | draft |
| 11 | `06-referee/11-first-real-results.md` | A 986 MB Model Judges 22 Odd Ideas: The First Real Results | The referee eval and what it showed | `first-results.png` | draft |
| 12 | `07-memory/12-how-a-villager-remembers.md` | How a Villager Remembers: Memory, Reflection and Forgetting | Memories, merging, the cap, recall, nightly reflection, relationships (phase 07) | `how-a-villager-remembers.png` | draft |
| 13 | `08-knowledge/13-telling-a-clue-from-a-rumour.md` | Telling a Clue from a Rumour: Facts, Secrets and Lies | Facts, the knowledge map, secrets, checking claims, rumours, lies (phase 08) | `card-clue-or-rumour.png`, `telling-a-clue-from-a-rumour.png` | draft |
| 14 | `09-npc-conversations/14-villagers-talking-to-each-other.md` | Villagers Talking to Each Other: Turns, Gossip and Overhearing | Conversations, turns, gossip topics, how they end, one memory each, overhearing (phase 09) | `card-one-memory-not-one-per-line.png`, `how-two-villagers-talk.png` | draft |
| 15 | `10-player-in-sim/15-talking-to-the-villagers-yourself.md` | Talking to the Villagers Yourself: The Player Joins the Simulation | Player commands, quoting the player, replies and offers, memories of the player, the journal (phase 10) | `card-your-words-are-speech.png`, `talking-to-a-villager.png` | draft |
| 16 | `11-mystery/16-the-stolen-relic.md` | The Stolen Relic: A Mystery Written as Data, Judged by Code | The seed, the culprit's guardrails, the timeline, the director, the accusation and the ending (phase 11) | `card-the-relic-solved.png` | draft |
| 17 | `12-sim-harness/17-running-the-village-for-days.md` | Running the Village for Days: What the Test Harness Found | The harness, the memory bug a 30-day batch found, the first real-model day and the misread confession, the sleeping laptop, busy villagers, the gate (phase 12) | `card-a-confession-read-in.png` | draft |
| 18 | `13-worker-bridge/18-the-clock-doesnt-wait.md` | The Clock Doesn't Wait: Moving an AI Village Into a Web Worker | The sim in a Web Worker, the real-time clock, answers applied to the live world, snapshots and messages, two bugs the tests caught (phase 13) | `the-clock-doesnt-wait.png`, `worker-page.png` | draft |
| 19 | `14-babylon-bootstrap/19-going-3d.md` | Going 3D: Why My AI Village Switched from Pixel Art to Babylon.js | The same moment drawn in 2D and 3D, JavaScript and Steam, Babylon.js over Three.js and Godot, what changes and what doesn't (the decision before phase 14) | `2d-or-3d-mockup.png` | draft |
| 20 | `14-babylon-bootstrap/20-the-first-thing-on-screen-is-a-box.md` | The First Thing on Screen Is a Cardboard Box: Starting the 3D Game | The engine, states that clean up after themselves (and the shared material a test caught), the world state starting the worker, graphics settings and render scale, the loading bar, the four Kenney packs and what checking them found (phase 14) | `render-scale.png`, `villager-walk-sandbox.png` | draft |

| 21 | `15b-map-editor/21-editing-the-village.md` | Editing the Village: Models, Painted Ground and a Map the Game Can Check | Map editor, brushes, markers, linked prefabs and isolated draft play-tests | `village-clean-editor-render.png` | draft |

| 22 | `15-maps/22-a-village-with-places.md` | A Village with Places: Walking Ground, Moving Water and a Day That Ends | Checked map coordinates, bundled navigation, camera, water/wind and clock lighting (216–228) | `instagram-village.png`, `instagram-day-night-cover.jpg` | draft |
| 23 | `16-player-movement/23-walking-into-the-village.md` | Walking into the Village: Connecting the Player to the Simulation | Keyboard movement, animation, navigation, named zone reports and interaction intent (229–236) | `twitter-player-walking-cover.jpg` | draft |
| 24 | `17-npc-rendering/24-villagers-walk-where-the-sim-says.md` | Villagers Walk Where the Simulation Says: Putting Kithmoor's Villagers on Screen | Walks timed by the sim's clock, pause and speed, cached paths, anchors, doors, bubbles, icons and names (237–251) | `villager-speaks-real-model.png`, `staged-square-bubbles.png` | draft |

| 25 | `15-maps/25-ground-with-surface-detail.md` | Giving the Village Ground Some Surface Detail | Terrain textures, curved grass, water and memory cost | `environment-detail-square.png`, `environment-detail-river.png` | draft |

| 26 | `17-npc-rendering/26-four-references-four-humans.md` | Four References, Four Human Characters | Reference-based Blender humans, editable sources, renderer review and remaining refinement | `reference-human-in-babylon.png`, `reference-vest-villager-blender.png` | draft |

| 27 | `17-npc-rendering/27-seeing-the-characters-in-the-village.md` | Seeing the Characters in the Village | Four-human village preview, camera focus and new videos preserving earlier footage | `twitter-reference-humans-village-cover.jpg` | draft |
| 28 | `18-object-rendering/28-when-a-lantern-lights.md` | When a Lantern Lights: Giving the Village's Objects a Visible State | Model mappings, property effects, held items, icons and hover (252–257) | `objects.png`, `effects.png` | draft |
| 29 | `19-ui-foundation/29-giving-the-overlay-a-look.md` | Giving the Overlay a Look: Fonts, Frames and Ten Small Components | The UI foundation (258–272): the look chosen from three frame styles, one scale number, the game/overlay link, two surprises, the typing check in the real game | `ui-sample-screen.png`, `ui-frame-options.png`, `ui-live-bench.png` | draft |
| 30 | `20-hud/30-a-dot-that-tells-the-truth.md` | A Dot That Tells the Truth About the Model: Building Kithmoor's HUD | The HUD (273–279), the spec that stopped, the model status rules and a check against real Ollama | `hud-in-game.png`, `hud-dot-states.png` | draft |
| 31 | `21-inventory/31-a-bucket-at-the-river.md` | A Bucket at the River: Giving Kithmoor’s Inventory Something to Do | Inventory, current-location targeting and rule-driven use (280–285) | `use-targets.png` | draft |

| 32 | `22-dialogue/32-waiting-for-an-answer.md` | Waiting for an Answer: Putting Dialogue on Screen | Streaming speech, validated offers, gifts, suggestions and separate scripted/real-model checks (286–297) | `dialogue.png` | draft |

### Likely next articles

Not written until the work exists. Each is its own article when it happens.

| When | Likely subject |
|------|----------------|
| `12-sim-harness` done (the phase 0 gate) | Running the village for days on a real model: what it did |
| A bigger model tried | Qwen against Llama on the same 22 cases |
| The village scene (15) | Building the village in Blender: named markers, the navmesh, and the first look |

| 33 | [Looking Inside a Villager’s Mind](../socials/23-mind-inspector/33-looking-inside-a-villager.md) | Phase 23, specs 298–305 | Draft |

| 34 | [The Village Keeps Running Behind the UI](../socials/23-mind-inspector/34-the-village-keeps-running.md) | Live 3D demos for phases 22–23 | Draft |

| 35 | `24-journal/35-the-investigation-book.md` | Keeping the Investigation in a Book | Player journal, private notes, accusations and final endings (306–314) | skipped at author request, videos only | draft |

| 36 | `25-save-load/36-a-save-is-a-whole-village.md` | A Save Is a Whole Village | Full-world saves, late-answer isolation and checked file transfer (315–325) | skipped at author request, videos only | draft |

| 37 | `26-settings/37-making-room-for-the-player.md` | Making Room for the Player | Model, performance, game, accessibility and controls (326–333) | skipped at author request, videos only | draft |

| 38 | `27-safety/38-when-a-villager-needs-a-filter.md` | When a Villager Needs a Filter | Text checks, honest injection evals, local reports and tone preferences (334–346) | skipped at author request, videos only | draft |

| 39 | [When the Village Needs a Moment](../socials/28-performance/39-when-the-village-needs-a-moment.md) | Phase28, specs347–356 | Draft |

| 40 | [Sound That Follows the Village](../socials/29-audio/40-sound-that-follows-the-village.md) | Phase29, specs357–363 | Draft |

| 41 | [A Conversation Is Not a Clue](../socials/12-sim-harness/41-a-conversation-is-not-a-clue.md) | Spec197 gate repairs before full cast, quality evaluation deferred | Draft |

| 42 | [Seven More People to Ask](../socials/30-full-cast/42-seven-more-people-to-ask.md) | Phase30 implementation, specs364-377, quality evaluation deferred | Draft |
| 43 | [A Night at the Inn](../socials/31-game-flow/43-a-night-at-the-inn.md) | Phase31, specs379-386: arrival, overnight work, safe return and credits | Draft |
