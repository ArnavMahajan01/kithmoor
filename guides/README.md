# Guides

Plain-language explanations of how the finished code works: what each part is for, where it lives, how it works, and why it was built that way. They are written to be read, not skimmed by a machine.

How they differ from the planning folders in `context/`:

| Folder | Answers |
|---|---|
| `context/feature-specs/` | **What should be built** (the plan, one small spec at a time) |
| `context/progress/` | **What was done and how it was checked** (one record per finished spec) |
| `guides/` (this folder, outside `context/`) | **How it all works** (explanations of the code as it stands now) |

## Index

### [02-world-model/](02-world-model/00-overview.md) — the simulation's data and rules (specs 025–052e)

Start with the overview, then read whichever topic you need.

| File | Topic |
|---|---|
| [00-overview.md](02-world-model/00-overview.md) | **Start here.** The big picture, a table of every area, and a worked example |
| [01-core-ideas.md](02-world-model/01-core-ideas.md) | The methods used everywhere (pure functions, plain data, determinism, …) and where to see them |
| [02-clock.md](02-world-model/02-clock.md) | Game time and parts of the day |
| [03-locations-and-pathing.md](02-world-model/03-locations-and-pathing.md) | The village graph and shortest routes |
| [04-objects-and-placement.md](02-world-model/04-objects-and-placement.md) | Objects, the property vocabulary, containers, and where things are |
| [05-villagers.md](02-world-model/05-villagers.md) | Actors, villager profiles and state, inventories |
| [06-world-state.md](02-world-model/06-world-state.md) | `WorldState`, creating a world, snapshots |
| [07-events.md](02-world-model/07-events.md) | Event types and the event log |
| [08-perception.md](02-world-model/08-perception.md) | What a villager sees and hears, and turning it into text |
| [09-time-and-thinking.md](02-world-model/09-time-and-thinking.md) | Ticks, who is due to think, and the invariant checker |
| [10-starter-content.md](02-world-model/10-starter-content.md) | The actual village, objects, and villagers, and how to add more |
| [11-shared-helpers.md](02-world-model/11-shared-helpers.md) | Ids, `Result`, sorting helpers, the RNG, and the other small tools |
| [12-file-map-and-glossary.md](02-world-model/12-file-map-and-glossary.md) | Every file in one table, plus a glossary of terms |

### [03-actions/](03-actions/00-overview.md) — what villagers can do (specs 053–070b, complete)

| File | Topic |
|---|---|
| [00-overview.md](03-actions/00-overview.md) | The pattern every action follows, what is built, what isn't |
| [01-actions-and-rejections.md](03-actions/01-actions-and-rejections.md) | The seven action types and the reasons the world refuses |
| [02-walking.md](03-actions/02-walking.md) | Walking: setting off, taking time, arriving |
| [03-handling-things.md](03-actions/03-handling-things.md) | Picking up, dropping, and giving |
| [04-speaking-and-waiting.md](03-actions/04-speaking-and-waiting.md) | Saying things and waiting |
| [05-using-things.md](03-actions/05-using-things.md) | `use` and the use rules (data-driven outcomes) |
| [06-executor-and-plans.md](03-actions/06-executor-and-plans.md) | The one front door for actions, plans, and interruption |
| [07-needs-and-event-text.md](03-actions/07-needs-and-event-text.md) | Tiredness and hunger, and events as sentences |

### [04-brain/](04-brain/00-overview.md) — talking to a language model (specs 071–092, complete)

| File | Topic |
|---|---|
| [00-overview.md](04-brain/00-overview.md) | **Start here.** What the brain is, the picture, every file |
| [01-the-brain-contract.md](04-brain/01-the-brain-contract.md) | `Brain.think`, requests, results, priorities, and the error kinds |
| [02-asking-a-model.md](04-brain/02-asking-a-model.md) | One call from start to finish: schema, client, checking the reply, one retry, timeouts, Ollama |
| [03-mock-and-replay.md](04-brain/03-mock-and-replay.md) | Brains that aren't a model: the mock, the replay, and the pretend Ollama server |
| [04-queue-and-logs.md](04-brain/04-queue-and-logs.md) | The priority queue, its statistics, and the call log |
| [05-starting-up.md](04-brain/05-starting-up.md) | The factory, the health check, warm-up, and the token budget |
| [06-embeddings.md](04-brain/06-embeddings.md) | Embeddings, the Ollama embedder, and the cache |
| [07-trying-it-out.md](04-brain/07-trying-it-out.md) | Setting up Ollama (it runs only while you use it) and running `npm run brain:ping` / `embed:ping` |

### [05-npc-decisions/](05-npc-decisions/00-overview.md) — a villager decides what to do (specs 093–111, complete)

| File | Topic |
|---|---|
| [00-overview.md](05-npc-decisions/00-overview.md) | **Start here.** The flow for one villager, what is built and not, every file |
| [01-the-decision.md](05-npc-decisions/01-the-decision.md) | The JSON a mind returns: thought, intent, say, and a plan of named steps |
| [02-building-the-prompt.md](05-npc-decisions/02-building-the-prompt.md) | The blocks (persona, world rules, perception, goals), routine hints, and the decision prompt with its token budget |
| [03-names-to-actions.md](05-npc-decisions/03-names-to-actions.md) | Turning names into ids, mapping a plan, and pre-checking it against the world's rules |
| [04-deciding-and-applying.md](05-npc-decisions/04-deciding-and-applying.md) | `decide`, `applyDecision`, the fallback when the model fails, sleeping at night, and the repeat guard |
| [05-the-mind-loop.md](05-npc-decisions/05-the-mind-loop.md) | `runMindStep`, the thinking state, and reading a decision transcript |

### [06-referee/](06-referee/00-overview.md) — when a model judges odd ideas (specs 112–119, complete)

| File | Topic |
|---|---|
| [00-overview.md](06-referee/00-overview.md) | **Start here.** The flow, what is built and not, every file |
| [01-when-to-ask.md](06-referee/01-when-to-ask.md) | When the referee is asked (and when never), the per-day call counts, and the daily budget |
| [02-asking-the-referee.md](06-referee/02-asking-the-referee.md) | The reply format, the prompt, and the call |
| [03-applying-the-verdict.md](06-referee/03-applying-the-verdict.md) | What a verdict can change (and can't), and remembering refusals |
| [04-trying-it-out.md](06-referee/04-trying-it-out.md) | `npm run eval:referee` and the first result |

### [07-memory/](07-memory/00-overview.md) — remembering, recalling, reflecting, and feelings (specs 120–139, complete)

| File | Topic |
|---|---|
| [00-overview.md](07-memory/00-overview.md) | **Start here.** The flow, what each spec added, what isn't built, every file |
| [01-memories-and-observations.md](07-memory/01-memories-and-observations.md) | Memory records, events into observations, merging repeats, the importance heuristic, the 400 cap |
| [02-recall.md](07-memory/02-recall.md) | Recency, relevance and memory vectors, retrieval, the memory block, model importance scoring |
| [03-reflection.md](07-memory/03-reflection.md) | The nightly trigger, questions, insights, tomorrow's goals, pinned goals, background work |
| [04-relationships.md](07-memory/04-relationships.md) | Trust and affection, gifts and nudges, the relationship block, the opinion of the player |

### [08-knowledge/](08-knowledge/00-overview.md) — facts, who knows them, and checking what villagers claim (specs 140–152, complete)

| File | Topic |
|---|---|
| [00-overview.md](08-knowledge/00-overview.md) | **Start here.** The flow, what each spec added, what isn't built, every file |
| [01-facts-and-knowledge.md](08-knowledge/01-facts-and-knowledge.md) | Facts, the registry, the knowledge map, secrets, seeing facts happen, the known-facts block |
| [02-checking-claims.md](08-knowledge/02-checking-claims.md) | The prefilter, the claim call, judging claims, rumors, facts moving by speech, lies, the transcript |

### [09-npc-conversations/](09-npc-conversations/00-overview.md) — villagers talking to each other (specs 153–162, complete)

| File | Topic |
|---|---|
| [00-overview.md](09-npc-conversations/00-overview.md) | **Start here.** The flow, what each spec added, what isn't built, every file |
| [01-starting-and-ending.md](09-npc-conversations/01-starting-and-ending.md) | Conversations as data, encounters and cooldowns, how one starts, every way one ends |
| [02-turns-and-memories.md](09-npc-conversations/02-turns-and-memories.md) | The turn prompt, taking turns, gossip topics, one memory per conversation, overhearing |

### [10-player-in-sim/](10-player-in-sim/00-overview.md) — the player as an actor (specs 163–171, complete)

| File | Topic |
|---|---|
| [00-overview.md](10-player-in-sim/00-overview.md) | **Start here.** The flow, what each spec added, what isn't built, every file |
| [01-commands-and-conversations.md](10-player-in-sim/01-commands-and-conversations.md) | Player commands, talking, the player's line, the reply prompt and call, offers |
| [02-what-the-player-learns.md](10-player-in-sim/02-what-the-player-learns.md) | How villagers remember the player, the player learning facts, the journal |

### [11-mystery/](11-mystery/00-overview.md) — the mystery as data, the timeline, the director, and the ending (specs 172–183, complete)

| File | Topic |
|---|---|
| [00-overview.md](11-mystery/00-overview.md) | **Start here.** The stolen relic, the flow, what each spec added, what isn't built, every file |
| [01-the-seed.md](11-mystery/01-the-seed.md) | The seed schema, applying it, the stolen relic's facts, the culprit's guardrails, the solvability check |
| [02-timeline-and-director.md](11-mystery/02-timeline-and-director.md) | Scenes, the timeline, progress, stalls, and the director's nudges |
| [03-accusation-and-ending.md](11-mystery/03-accusation-and-ending.md) | Judging the accusation, the village's reaction, the outcome and the ending summary |

### [12-sim-harness/](12-sim-harness/00-overview.md) — the headless harness: running the village for days, reports, replays, batches and the phase 0 gate (specs 184–197)

| Guide | What it covers |
|---|---|
| [00-overview.md](12-sim-harness/00-overview.md) | **Start here.** The commands, the loop, what each spec added, what the first batch found, every file |
| [01-running-and-reading.md](12-sim-harness/01-running-and-reading.md) | The options, the loop in 10-minute ticks, the brains (and the offline villagers), the transcript, the day summary, the run folder and the report |
| [02-the-player.md](12-sim-harness/02-the-player.md) | Scripted players, the ask-everyone fixture, and interactive mode |
| [03-replay-batch-compare.md](12-sim-harness/03-replay-batch-compare.md) | The world hash, replays, batches, the phase 0 gate, and comparing runs |

### [13-worker-bridge/](13-worker-bridge/00-overview.md) — the simulation in a Web Worker, and the client the game uses (specs 198–206, complete)

| File | Topic |
|---|---|
| [00-overview.md](13-worker-bridge/00-overview.md) | **Start here.** The picture, what each spec added, what changed outside the bridge, what isn't built, every file |
| [01-worker-and-client.md](13-worker-bridge/01-worker-and-client.md) | The messages, starting, the real-time loop and the live world, the snapshot, events, a villager's mind, errors, the client, and the worker page |

### [14-babylon-bootstrap/](14-babylon-bootstrap/00-overview.md) — the 3D game starts: engine, states, assets, loading bar, and the world state starting the sim (specs 207–215, complete)

| File | Topic |
|---|---|
| [00-overview.md](14-babylon-bootstrap/00-overview.md) | **Start here.** The picture, what each spec added, what changed outside `src/game`, what isn't built, every file |
| [01-engine-states-and-assets.md](14-babylon-bootstrap/01-engine-states-and-assets.md) | Starting the game, render config and graphics settings, the states and the state machine, the manifest and loading, the loading bar, the world state and the sim, the Inspector, testing on `NullEngine`, and the starter packs |

### [15-maps/](15-maps/00-overview.md) — the village scene: names the game reads, the Blender build, the checker, the village in the game, light and the look (specs 216–220 so far)

| File | Topic |
|---|---|
| [00-overview.md](15-maps/00-overview.md) | **Start here.** The picture, what each spec added, what isn't built, every file |
| [01-the-village-scene.md](15-maps/01-the-village-scene.md) | Why names, the names the game reads, the layout, how it is built (Blender, glTF Transform), the checker |
| [02-the-village-in-the-game.md](15-maps/02-the-village-in-the-game.md) | From file to scene, the bundled meshopt decoder, sorting and freezing the nodes, finding north, the overview camera |
| [03-light-and-the-look.md](15-maps/03-light-and-the-look.md) | The sun and sky fill, shadows, the colour grade, bloom, tilt-shift, contact shadows, the settings, and what it costs |

### [15b-map-editor/](15b-map-editor/00-overview.md) — the village as data and the map editor (specs 220a–220r)

| File | Topic |
|---|---|
| [00-overview.md](15b-map-editor/00-overview.md) | **Start here.** The picture, what each spec added, what isn't built, every file |
| [01-the-layout-village.md](15b-map-editor/01-the-layout-village.md) | The layout file, the model library and the art kit, building a scene from a layout (templates, thin instances, shared materials, markers), loading it, the first layout, what it costs |
| [02-the-editor.md](15b-map-editor/02-the-editor.md) | The editor's parts, commands and history, saving and drafts, the file API, the camera, selecting, the outliner and inspector, gizmos and arranging, copy / paste / groups, the library, importing a model |
| [03-painting-the-village.md](15b-map-editor/03-painting-the-village.md) | Ground brushes, paths, water, bridges and scatter layers |
| [04-edit-the-village.md](15b-map-editor/04-edit-the-village.md) | A complete editing session, including markers, live checks, linked prefabs, play-tests and help |

### [16-player-movement/](16-player-movement/00-overview.md) — player movement, animation, location sync and interaction (229–236, complete)

| File | Topic |
|---|---|
| [00-overview.md](16-player-movement/00-overview.md) | Model, animation, keyboard input, navmesh movement, zone sync, interaction and lifecycle |

### [17-npc-rendering/](17-npc-rendering/00-overview.md) — villagers on screen: models, walking, anchors, doors, clips and bubbles (237–251, complete)

| File | Topic |
|---|---|
| [00-overview.md](17-npc-rendering/00-overview.md) | One model per villager, paths and the path cache, timed walks, the render clock, clips, anchors, bubbles, icons, name labels, indoors, pause and speed |

### [18-object-rendering/](18-object-rendering/00-overview.md) — objects on screen: model mappings, placement, property looks, held items, icons and hover (252–257)

| File | Topic |
|---|---|
| [00-overview.md](18-object-rendering/00-overview.md) | Model mappings, placement, property looks, held items, icons and hover |

### [19-ui-foundation/](19-ui-foundation/00-overview.md) — the HTML overlay's foundation: mount, tokens, fonts, frame art, state, sim hooks and components (258–272)

| File | Topic |
|---|---|
| [00-overview.md](19-ui-foundation/00-overview.md) | **Start here.** How the overlay mounts and meets the game, the design tokens and scale, fonts, frame and icon art, frame styles, the UI store, and how it sees the sim |
| [01-components-and-preview.md](19-ui-foundation/01-components-and-preview.md) | Panel, Button, Modal, Tabs, Toast, TextInput, Tooltip, Chip, Slot and Icon, the keyboard rules, the preview page and the tests |

### [20-hud/](20-hud/00-overview.md) — the heads-up display: clock, place, speed, pause menu, action bar, errors and the model status dot (273–279)

| File | Topic |
|---|---|
| [00-overview.md](20-hud/00-overview.md) | The HUD parts, how the pause and speed buttons work, and how the model status dot decides green, amber, red or grey |

### [dev-tools/](dev-tools/viewer.md) — the temporary tools for seeing the world

| File | Topic |
|---|---|
| [viewer.md](dev-tools/viewer.md) | The browser page (`npm run viewer`): every panel and button, and how it works inside |
| [demo.md](dev-tools/demo.md) | The terminal walkthrough (`npm run demo`) |
| [guide-map.md](dev-tools/guide-map.md) | The guide map (`npm run guides`): every guide beside how it builds on the others, with its visual village, code graph, and walkthrough and quiz |

## How the guides build on each other

[context/guide-story.md](../context/guide-story.md) goes through every guide in reading order and says what it **adds**, what it **builds on**, what it **changes** in earlier parts, and what it **leads to**. Run `npm run guides` to read it in the browser with each guide beside it ([guide-map.md](dev-tools/guide-map.md)).

## Keeping guides current

The rule is in [code-standards.md](../context/code-standards.md) under "Guides". In short: **a change to the code is not finished until the matching guide is updated.** Each guide starts with a `Covers` line and a `Last updated` date, and links to files by name (never by line number, which goes stale). When a new phase finishes, add a folder `NN-phase-name/` with its own `00-overview.md`, and list it above. Every guide file also needs an entry in [context/guide-story.md](../context/guide-story.md); a test fails without one.

- [Map places and walking](15-maps/04-places-and-walking.md)
- [Camera, water and daylight](15-maps/05-camera-water-and-daylight.md)


### [21-inventory](21-inventory/00-overview.md) — the satchel and item transfers

Six slots, pickup, drop, give and open-container placement. Use targets self, a highlighted object or the current location.

### [22-dialogue](22-dialogue/00-overview.md) — talking to villagers

Live history, streaming, suggestions, gifts, deferred offers, and overheard rumors.

- [Mind Inspector](23-mind-inspector/00-overview.md): select a villager and open their mind panel.

- [The player's journal](24-journal/00-overview.md): the investigation book and its worker query.

- [Saving an investigation safely](25-save-load/00-overview.md): checked browser slots, worker restoration, dawn autosaves and JSON transfer.

- [Preferences outside the investigation](26-settings/00-overview.md): checked browser settings and safe storage failures.

- [Text boundaries around the village](27-safety/00-overview.md): filter contracts and the safety workflow.

- [Keeping the nearby village responsive](28-performance/00-overview.md): graph-derived NPC priorities and queue service order.

## Sound

- [Sound belongs to one mixer](29-audio/00-overview.md): independent buses, live volume preferences and browser audio ownership.

## The larger village

- [More homes around the village](30-full-cast/00-overview.md): six new locations, paths and the full-cast content work.

- [Starting and leaving an investigation](31-game-flow/00-overview.md): title menu, save continuation and player flow.
