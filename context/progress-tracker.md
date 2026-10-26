# Progress Tracker

Update this file whenever the current phase, active feature, or implementation state changes.

**How to record a finished spec:** write `context/progress/<spec file name>.md` (what was done, how it was verified, notes), then add a row to **Completed** and refresh **Next Up**. Keep details in the progress file, not here. After an important milestone (see `context/medium-articles.md`), also write a **new** Medium article; never edit an old one to add new material.

## Current Phase

- **Game flow (2026-10-26):** on `feature/31-game-flow`,379–386 complete; article43 and new124.20s landscape/portrait videos verified. [Verification](progress/31-game-flow-verification.md). Phase30 preserved at57c92f7. Real-model evaluations remain deferred by author.

- **Full cast (2026-10-26):** on `feature/30-full-cast`, specs364–366 complete;367–373 implemented with model checks deferred;374–377 complete. Article42 and80.57s live videos verified. 378 deferred to external GPU; phase31 implementation and media subsequently completed. Audio is preserved at `bff4642`, gate code repairs at `d1359d5`. The author deferred real-model evaluations until the external GPU is available and directed continuation of implementation. No local model evaluations.

- **Audio (2026-10-25):** on `feature/29-audio`, specs 357–363 complete with article40 and new70.87-second videos verified; gate repairs subsequently preserved at `d1359d5`. Phase 28 is preserved at `33e8142`, with article39 and new77-second videos verified.

- **Safety (2026-10-25):** specs 334–346 complete on `feature/27-safety`; [verification](progress/27-safety-verification.md), article 38 and two 82.40-second videos. Local commit `a602092` preserved.

- **Settings (2026-10-25):** specs 326–333 complete on `feature/26-settings`; [verification](progress/26-settings-verification.md), article 37 and two 71.73-second videos.

- **Save/load (2026-10-25):** specs 315–325 complete on `feature/25-save-load`; [verification](progress/25-save-load-verification.md), article 36 and two minute-long videos.

- **Journal (2026-10-24):** 306–314 complete, including long live media and verification, on `feature/24-journal`, starting from local phase 23 commit `147effa`.

- **Mind Inspector (2026-10-24):** specs 298–305 complete; [verification](progress/23-mind-inspector-verification.md), article 33 and two local social videos on `feature/23-mind-inspector`. Authorized range: phases 23–31, separate phase branches, preserve existing history, videos only for social media assets.

- **Dialogue (2026-10-24):** 286–297 implemented on `feature/22-dialogue`; final verification and records in [dialogue verification](progress/22-dialogue-verification.md). Includes the approved 1.5 m range, three-second closing delay, final-offer wait and minimal rumor details.

- **Inventory (2026-10-23):** 280–285 built on `feature/21-inventory`, preserving existing UI design. 283 resolved with the author’s go-ahead: self/highlighted object/current location, using existing sim rules. [Verification](progress/21-inventory-verification.md).

- **HUD (2026-10-23):** phase 20 (273–279) built on `feature/20-hud`; checks recorded in [HUD verification](progress/20-hud-verification.md). 279 was paused for missing rules, then finished with the author's go-ahead on the thresholds. Existing UI art preserved.

- **Phase 0 — Headless Simulation** (`00-project-setup` through `12-sim-harness`, specs 001–197): done; the gate (197) passed with known issues on 2026-10-17.
- **Game client** (`13-worker-bridge` onward): `13-worker-bridge` (198–206) done on 2026-10-17: the sim runs in a Web Worker on a real-time clock, with a checked protocol and the sim client. `14-babylon-bootstrap` (207–215) done on 2026-10-18: Babylon.js 9.31.0, the render config and graphics settings, boot / loading / title / world states, the asset manifest and loading bar, the starter Kenney packs, and the world state starting the sim worker. `15-maps` 216–220 and the inserted `15b-map-editor` phase (220a–220r) are complete. 221–228 are complete. Phase 16 (`16-player-movement`, 229–236) is complete. Phase 17 (`17-npc-rendering`, 237–251) is complete: villagers drawn, walking on timed navmesh paths, anchors, doors, clips and bubbles. Phase 18 (252–257) complete: object models, property effects, held items, icons and hover. Phase 19 (`19-ui-foundation`, 258–272) is built (2026-10-22): the Preact overlay, tokens, fonts, our own frame art and icons, the UI store, sim hooks and ten components, with a preview page; the author requested proceeding with phase 20 while preserving the existing design (2026-10-23). The game is 3D with Babylon.js (decided 2026-10-18).
- **Feature:** `02-world-model`, `03-actions`, `04-brain` (071–092, 092b; `brain:ping` and `embed:ping` now verified on a real model, the 088 timing check is still open), `05-npc-decisions` (093–111), `06-referee` (112–119), `07-memory` (120–139), `08-knowledge` (140–152), `09-npc-conversations` (153–162), `10-player-in-sim` (163–171), `11-mystery` (172–183), and `12-sim-harness` 184–196 are complete. The phase 0 gate (197) passed with known issues on 2026-10-17 (10 × 30 batch on the dev model; two targets missed, fixes deferred to before phase 22).
- **Goal:** build the village scene and draw the sim on it (`15-maps` onward). The gate's deferred fixes (Follow-ups) are due before phase 22.

## Completed

| # | Spec | What it does | Status | Date |
|---|------|--------------|--------|------|
| 314 | [Ending Screen](progress/314-ending-screen.md) | Final-only code summary, stats and game-flow intents. | ✅ Done | 2026-10-24 |
| 313 | [Accuse Screen](progress/313-accuse-screen.md) | Review/confirm a selected case; code returns outcome. | ✅ Done | 2026-10-24 |
| 312 | [New Entry Notifications](progress/312-new-entry-toast.md) | Clue/rumor toasts and unread J marker. | ✅ Done | 2026-10-24 |
| 311 | [Player Notes](progress/311-journal-notes.md) | Fifty private 500-character notes; excluded from model prompts. | ✅ Done | 2026-10-24 |
| 310 | [Places Tab](progress/310-journal-places.md) | Persistent visits, descriptions and related clues. | ✅ Done | 2026-10-24 |
| 309 | [People Tab](progress/309-journal-people.md) | Persistent meetings and player-safe villager cards. | ✅ Done | 2026-10-24 |
| 308 | [Rumors Tab](progress/308-journal-rumors.md) | Heard rumors and evidence-based disproval labels. | ✅ Done | 2026-10-24 |
| 307 | [Clues Tab](progress/307-journal-clues.md) | True player-known clues with verified label and source. | ✅ Done | 2026-10-24 |
| 306 | [Journal Shell](progress/306-journal-shell.md) | Six-tab book and checked player-only journal query. | ✅ Done | 2026-10-24 |
| 305 | [Inspector Access](progress/305-inspector-game-mode.md) | Always/item/off access, default always; item design deferred. | ✅ Done | 2026-10-24 |
| 304 | [Inspector Debug](progress/304-inspector-debug-tab.md) | Dev-only prompt/output/timing/version/claim view. | ✅ Done | 2026-10-24 |
| 303 | [Thought Bubbles](progress/303-inspector-thought-bubbles.md) | Inspector-only visible event thoughts with pin cleanup. | ✅ Done | 2026-10-24 |
| 302 | [Relationships](progress/302-inspector-relationships.md) | Opinion of the player and relationship phrases. | ✅ Done | 2026-10-24 |
| 301 | [Top Memories](progress/301-inspector-memories.md) | Eight actual prompt memories, relative time and importance. | ✅ Done | 2026-10-24 |
| 300 | [Goals and Needs](progress/300-inspector-goals.md) | Read-only pinned goals, mood, energy and hunger. | ✅ Done | 2026-10-24 |
| 299 | [Current Thought and Intent](progress/299-inspector-current.md) | Live on-demand mind view with stale-response protection. | ✅ Done | 2026-10-24 |
| 298 | [Inspector Panel Shell](progress/298-inspector-panel.md) | M toggle, scene/keyboard selection, name and role. | ✅ Done | 2026-10-24 |
| 001 | [Initialize the Repository](progress/001-init-repo.md) | Create the empty project so every later spec has a place to land. | ✅ Done | 2026-09-26 |
| 002 | [TypeScript Strict Config](progress/002-typescript-config.md) | TypeScript with strict settings shared by the web build, the worker, and Node tools. | ✅ Done | 2026-09-26 |
| 003 | [Vite Dev Server](progress/003-vite-setup.md) | Vite gives the browser build a dev server and bundler from day one. | ✅ Done | 2026-09-26 |
| 004 | [ESLint](progress/004-eslint-config.md) | Add linting with type-aware rules. | ✅ Done | 2026-09-26 |
| 005 | [Prettier](progress/005-prettier-config.md) | Add consistent formatting. | ✅ Done | 2026-09-26 |
| 006 | [Vitest](progress/006-vitest-setup.md) | Add the unit test runner. | ✅ Done | 2026-09-26 |
| 007 | [Source Folder Skeleton](progress/007-folder-skeleton.md) | Create the folders named in `architecture-context.md` so boundaries exist before code does. | ✅ Done | 2026-09-26 |
| 008 | [Path Aliases](progress/008-path-aliases.md) | Add import aliases so cross-boundary imports are easy to read and easy to lint. | ✅ Done | 2026-09-26 |
| 009 | [Env Config Loader](progress/009-env-config.md) | Parse environment variables once, with Zod, for both Node tools and the browser. | ✅ Done | 2026-09-26 |
| 010 | [Logger Utility](progress/010-logger.md) | A tiny leveled logger used everywhere instead of `console.log`. | ✅ Done | 2026-09-26 |
| 011 | [Seeded RNG](progress/011-seeded-rng.md) | Deterministic randomness for the simulation. | ✅ Done | 2026-09-26 |
| 012 | [Stable ID Helpers](progress/012-id-helpers.md) | Typed string IDs so actors, objects, and locations never get mixed up. | ✅ Done | 2026-09-26 |
| 013 | [Result Type](progress/013-result-type.md) | A small `Result` helper for expected failures. | ✅ Done | 2026-09-26 |
| 014 | [Script Conventions](progress/014-npm-scripts.md) | Lock in the script names from `code-standards.md`. | ✅ Done | 2026-09-26 |
| 015 | [Import Boundary Lint Rules](progress/015-boundary-lint.md) | Enforce the architecture's import directions with lint, not memory. | ✅ Done | 2026-09-26 |
| 016 | [Skills Conventions and Index](progress/016-skills-readme.md) | One place that explains how project skills are written and which ones exist. | ✅ Done | 2026-09-26 |
| 017 | [Existing Project Skills](progress/017-existing-project-skills.md) | Record the workflow skills that were written before this phase existed. | ✅ Done | 2026-09-26 |
| 018 | [Skill: TypeScript](progress/018-skill-typescript.md) | Skill for writing strict, boundary-safe TypeScript. | ✅ Done | 2026-09-26 |
| 019 | [Skill: Vite](progress/019-skill-vite.md) | Skill for configuring Vite with a Web Worker. | ✅ Done | 2026-09-26 |
| 020 | [Skill: Vitest](progress/020-skill-vitest.md) | Skill for writing fast, deterministic Vitest tests. | ✅ Done | 2026-09-26 |
| 021 | [Skill: ESLint and Prettier](progress/021-skill-lint-format.md) | Skill for keeping ESLint, Prettier, and boundary rules passing. | ✅ Done | 2026-09-26 |
| 022 | [Skill: Zod](progress/022-skill-zod.md) | Skill for validating every external boundary with Zod. | ✅ Done | 2026-09-26 |
| 023 | [Skill: Deterministic Simulation](progress/023-skill-deterministic-sim.md) | Skill for keeping `src/sim` pure and reproducible. | ✅ Done | 2026-09-26 |
| 024 | [Skill: Node CLI Tools](progress/024-skill-node-cli.md) | Skill for building the Node CLI tools consistently. | ✅ Done | 2026-09-26 |
| 025 | [Game Clock Type](progress/025-clock-type.md) | Represent in-game time. | ✅ Done | 2026-09-27 |
| 026 | [Advance the Clock](progress/026-clock-advance.md) | `advanceTime(time, minutes)` moves time forward, rolling over days. | ✅ Done | 2026-09-27 |
| 027 | [Time-of-Day Phases](progress/027-time-of-day.md) | Named parts of the day (dawn, morning, … night) with fixed boundaries. | ✅ Done | 2026-09-27 |
| 028 | [Location Type](progress/028-location-type.md) | Places in the world as nodes in a graph, validated by `LocationSchema`. | ✅ Done | 2026-09-27 |
| 029 | [Location Graph](progress/029-location-graph.md) | Two-way connections between places with travel minutes, built into a validated graph. | ✅ Done | 2026-09-27 |
| 030 | [Starter Village Locations](progress/030-starter-locations.md) | The 10 phase 0 village places and the paths between them, as content data. | ✅ Done | 2026-09-27 |
| 031 | [Location Pathfinding](progress/031-location-pathing.md) | Shortest route and travel time between two places (Dijkstra). | ✅ Done | 2026-09-28 |
| 032 | [Property Vocabulary](progress/032-property-vocabulary.md) | The closed list of object properties (12 flags, 3 numbers). | ✅ Done | 2026-09-28 |
| 033 | [World Object Type](progress/033-object-type.md) | Objects as tags plus vocabulary-checked properties, validated by `ObjectSchema`. | ✅ Done | 2026-09-28 |
| 034 | [Object Placement](progress/034-object-placement.md) | Where each object is (at a place, held, or inside), and `locationOf`. | ✅ Done | 2026-09-28 |
| 035 | [Container Objects](progress/035-container-objects.md) | Containers with optional capacity, `contentsOf`, and placement-cycle checks. | ✅ Done | 2026-09-28 |
| 036 | [Starter Objects](progress/036-starter-objects.md) | 15 phase 0 objects and where each one starts (relic locked in the chapel reliquary). | ✅ Done | 2026-10-10 |
| 037 | [Actor Base Type](progress/037-actor-base.md) | What every NPC and the player share, plus `actorsAt`. | ✅ Done | 2026-10-10 |
| 038 | [NPC Profile Type](progress/038-npc-profile-type.md) | A villager's fixed personality, validated by `NpcProfileSchema`. | ✅ Done | 2026-10-10 |
| 039 | [Three Starter Villagers](progress/039-starter-npcs.md) | Mara, Tom, and Elda as content data. | ✅ Done | 2026-10-10 |
| 040 | [NPC Runtime State](progress/040-npc-runtime-state.md) | The changing part of a villager: energy, hunger, mood, thoughts, think times. | ✅ Done | 2026-10-10 |
| 041 | [Inventory Helpers](progress/041-inventory-helpers.md) | What an actor carries, derived from placements, with a limit of 6. | ✅ Done | 2026-10-10 |
| 042 | [World State Aggregate](progress/042-world-state.md) | `WorldState`: the whole simulation as plain JSON data. | ✅ Done | 2026-10-10 |
| 043 | [Create World from Content](progress/043-world-create.md) | `createWorld` builds a starting world from content and a seed. | ✅ Done | 2026-10-10 |
| 044 | [World Snapshot](progress/044-world-snapshot.md) | Safe deep copy of the world, frozen in dev. | ✅ Done | 2026-10-10 |
| 045 | [World Event Type](progress/045-event-type.md) | The 11 event types as a Zod union. | ✅ Done | 2026-10-10 |
| 046 | [Event Log](progress/046-event-log.md) | Append events (capped) and query them by time, place, or actor. | ✅ Done | 2026-10-10 |
| 047 | [Perception: What an Actor Sees](progress/047-perception-visible.md) | What a villager sees here, skipping hidden things and closed containers. | ✅ Done | 2026-10-10 |
| 048 | [Perception: What an Actor Heard](progress/048-perception-heard.md) | Speech at the villager's location since they last thought. | ✅ Done | 2026-10-10 |
| 049 | [Perception to Text](progress/049-perception-text.md) | Short labelled prompt text from a perception, using display names. | ✅ Done | 2026-10-10 |
| 050 | [World Invariant Checker](progress/050-world-invariants.md) | `checkInvariants` reports impossible states; `tick` runs it in dev. | ✅ Done | 2026-10-10 |
| 051 | [Tick Scheduler](progress/051-tick-scheduler.md) | `tick` advances time and frees finished actors; `dueThinkers` lists who should think. | ✅ Done | 2026-10-10 |
| 052 | [Next Think Time](progress/052-think-schedule.md) | `scheduleNextThink`: 30-minute gap, or think now after a plan or being spoken to. | ✅ Done | 2026-10-10 |
| 052b | [Heard Cursor](progress/052b-heard-cursor.md) | Each line of speech is heard once (`heardUpTo` cursor and `markPerceived`). | ✅ Done | 2026-10-10 |
| 052c | [Demo Script](progress/052c-demo-script.md) | `npm run demo` prints a scripted walkthrough of the world model. | ✅ Done | 2026-10-10 |
| 052d | [Dev Viewer: Map and Clock](progress/052d-viewer-map.md) | `npm run viewer`: browser map of the village with a clock and step buttons. | ✅ Done | 2026-10-10 |
| 052e | [Dev Viewer: Inspector and Controls](progress/052e-viewer-inspector.md) | Villager inspector, event log, invariants, and dev controls on the viewer. | ✅ Done | 2026-10-10 |
| 053 | [Action Primitive Types](progress/053-action-types.md) | The closed set of 7 actions (`ActionSchema`) and `ActionResult`. | ✅ Done | 2026-10-10 |
| 054 | [Rejection Reasons](progress/054-rejection-type.md) | Closed list of reasons the world says no, each with a plain-English message. | ✅ Done | 2026-10-10 |
| 055 | [Move-To Precondition](progress/055-move-to-check.md) | `checkMoveTo`: unknown place, already there, unreachable, or busy. | ✅ Done | 2026-10-10 |
| 056 | [Move-To Execution](progress/056-move-to-exec.md) | Walking takes time; `tick` finishes the walk and emits `arrived`. | ✅ Done | 2026-10-10 |
| 056b | [Viewer: Walk To](progress/056b-viewer-walk.md) | Walk to button in the viewer, Teleport rename, and a walking section in the demo. | ✅ Done | 2026-10-10 |
| 057 | [Pick Up](progress/057-pick-up.md) | Take a visible object; 1 minute; refuses hidden, heavy, far, or full hands. | ✅ Done | 2026-10-10 |
| 058 | [Drop](progress/058-drop.md) | Put down on the ground or into an open container with room. | ✅ Done | 2026-10-10 |
| 059 | [Give](progress/059-give.md) | Hand an object to someone here; refuses if they're away or full. | ✅ Done | 2026-10-10 |
| 060 | [Say](progress/060-say.md) | Speak at the place, cut to 280 characters; always allowed. | ✅ Done | 2026-10-10 |
| 061 | [Wait](progress/061-wait.md) | Wait 5–240 minutes with an activity label. | ✅ Done | 2026-10-10 |
| 061b | [Viewer: Handling, Speaking, and Waiting](progress/061b-viewer-actions.md) | Pick up, drop, give, say, and wait buttons in the viewer; two more demo sections. | ✅ Done | 2026-10-10 |
| 062 | [Use Rule Type](progress/062-use-rule-type.md) | Data-driven outcomes for `use`, validated against the property vocabulary. | ✅ Done | 2026-10-10 |
| 063 | [Use Rule Matching](progress/063-use-rule-match.md) | `matchUseRule`: the first rule that fits, exact on tags and values. | ✅ Done | 2026-10-10 |
| 064 | [Use Execution](progress/064-use-exec.md) | `checkUse` / `execUse`: effects, events, consuming, and needs. | ✅ Done | 2026-10-10 |
| 065 | [Starter Use Rules](progress/065-starter-use-rules.md) | 13 rules: light, fill, dig, fish, lock, open, eat, and more. | ✅ Done | 2026-10-10 |
| 066 | [Action Executor](progress/066-action-executor.md) | `performAction`: one entry point for all seven actions; refusals become events. | ✅ Done | 2026-10-10 |
| 067 | [Plan Queue](progress/067-plan-queue.md) | Up to 5 queued actions that run as the clock moves. | ✅ Done | 2026-10-10 |
| 068 | [Plan Interruption](progress/068-plan-interrupt.md) | Being spoken to, handed something, or a watched arrival breaks into a plan or wait. | ✅ Done | 2026-10-10 |
| 069 | [Events to Text](progress/069-action-events-text.md) | `describeEvent`: a readable sentence for any event, from any viewpoint. | ✅ Done | 2026-10-10 |
| 070 | [Needs Decay](progress/070-need-decay.md) | Energy falls and hunger rises over time; sleeping restores energy. | ✅ Done | 2026-10-10 |
| 070b | [Viewer: Use, Plans, and Readable Events](progress/070b-viewer-use-and-plans.md) | Use, queued plans, speak-to, and sentence events in the viewer; demo sections 13–15. | ✅ Done | 2026-10-10 |
| 071 | [Skill: Ollama](progress/071-skill-ollama.md) | The `ollama` skill: setup, `/v1`, structured output, `keep_alive`, parallelism, CORS, embeddings. | ✅ Done | 2026-10-10 |
| 072 | [Skill: OpenAI-Compatible API](progress/072-skill-openai-compatible-api.md) | The `openai-compatible-api` skill: the one client, server differences, streaming, errors. | ✅ Done | 2026-10-10 |
| 073 | [Skill: Structured Output from Small Models](progress/073-skill-structured-output.md) | The `structured-output` skill: small flat schemas, validate, retry once, measure. | ✅ Done | 2026-10-10 |
| 074 | [Brain Interface](progress/074-brain-types.md) | `Brain.think`, `ThinkRequest`/`ThinkResult`, priorities, and the typed `BrainError`. | ✅ Done | 2026-10-10 |
| 075 | [Mock Brain](progress/075-mock-brain.md) | A scripted brain for tests, including bad-then-good output. | ✅ Done | 2026-10-10 |
| 076 | [OpenAI-Compatible Client](progress/076-openai-client.md) | `chatCompletion` over `fetch`; every failure is a typed error. | ✅ Done | 2026-10-10 |
| 077 | [Zod to JSON Schema](progress/077-schema-to-json.md) | `toJsonSchema`: Zod schema to the JSON Schema local servers accept. | ✅ Done | 2026-10-10 |
| 078 | [Ollama Adapter](progress/078-ollama-adapter.md) | The dev brain, plus `npm run brain:ping`. Checked against a fake local server only. | 🟡 Built, needs your Ollama check | 2026-10-10 |
| 079 | [Parse and Validate Output](progress/079-parse-validate.md) | `parseModelOutput`: finds the JSON in messy text and checks it against the schema. | ✅ Done | 2026-10-10 |
| 080 | [One Retry on Invalid Output](progress/080-retry-once.md) | The adapter base: one retry with the validation error, then an error. | ✅ Done | 2026-10-10 |
| 081 | [Timeouts](progress/081-timeouts.md) | 20 s per call (per priority), combined with the caller's cancel signal. | ✅ Done | 2026-10-10 |
| 082 | [Priority Queue](progress/082-priority-queue.md) | One queue: player > near > far > background, then first come first served. | ✅ Done | 2026-10-10 |
| 083 | [Queue Metrics](progress/083-queue-metrics.md) | `stats()`: waiting per priority, in flight, average latency of the last 50, failures. | ✅ Done | 2026-10-10 |
| 084 | [Call Logging](progress/084-call-log.md) | Every call recorded; in memory or `runs/<runId>/calls.jsonl`. | ✅ Done | 2026-10-10 |
| 085 | [Replay Brain](progress/085-replay-brain.md) | Replays a logged run; a mock-generated log reproduces the same world. | ✅ Done | 2026-10-10 |
| 086 | [Brain Factory](progress/086-brain-factory.md) | `createBrain`: the configured adapter wrapped in the call log and the queue. | ✅ Done | 2026-10-10 |
| 087 | [Brain Health Check](progress/087-brain-health.md) | `checkBrainHealth`: model name, latency, ok or error. | ✅ Done | 2026-10-10 |
| 088 | [Model Warm-Up](progress/088-model-warmup.md) | Loads the Ollama model with a long `keep_alive` before the first call. | 🟡 Built, needs your Ollama check | 2026-10-10 |
| 089 | [Token Estimation](progress/089-token-estimate.md) | `estimateTokens` and `fitToBudget` (drops the lowest-priority blocks first). | ✅ Done | 2026-10-10 |
| 090 | [Embedding Interface](progress/090-embedding-interface.md) | `Embedder`, a deterministic mock embedder, and `cosineSimilarity`. | ✅ Done | 2026-10-10 |
| 091 | [Ollama Embedder](progress/091-ollama-embedder.md) | Real embeddings in batches of 16 at background priority, plus `npm run embed:ping`. | 🟡 Built, needs your Ollama check | 2026-10-10 |
| 092 | [Embedding Cache](progress/092-embedding-cache.md) | Never embed the same text twice; `serialize()` / `restore()` for saves. | ✅ Done | 2026-10-10 |
| 092b | [Ollama On Demand](progress/092b-ollama-on-demand.md) | Ollama and two small models installed (about 1.5 GB); Ollama runs only while a wrapped command runs. | ✅ Done | 2026-10-11 |
| 093 | [Decision Output Schema](progress/093-decision-schema.md) | The JSON a mind returns: thought, intent, say, and a plan of named steps. | ✅ Done | 2026-10-10 |
| 094 | [Prompt Building Helpers](progress/094-prompt-helpers.md) | `block` and `quotePlayerText` (player text cannot break out of its quote). | ✅ Done | 2026-10-10 |
| 095 | [Persona Block](progress/095-persona-block.md) | Who the villager is, in under 120 words. | ✅ Done | 2026-10-10 |
| 096 | [World Rules Block](progress/096-world-rules-block.md) | The rules as physics, plus the place names. | ✅ Done | 2026-10-10 |
| 097 | [Perception Block](progress/097-perception-block.md) | What they see, with People here / Things here always present. | ✅ Done | 2026-10-10 |
| 098 | [Goals Block](progress/098-goals-block.md) | `goals` on the villager, and "No particular plans." when empty. | ✅ Done | 2026-10-10 |
| 099 | [Decision Prompt Builder](progress/099-decision-prompt.md) | `decision@1`, fitted to a 2,000-token budget. | ✅ Done | 2026-10-10 |
| 100 | [Name to ID Resolution](progress/100-name-resolution.md) | Exact, forgiving, alias, then typo matching; ambiguous means none. | ✅ Done | 2026-10-10 |
| 101 | [Map Proposed Plan to Actions](progress/101-plan-mapping.md) | Names to ids; stops at the first step it can't understand. | ✅ Done | 2026-10-10 |
| 102 | [Pre-Check the Mapped Plan](progress/102-plan-precheck.md) | Tries the plan on a copy of the world; keeps the valid prefix. | ✅ Done | 2026-10-10 |
| 103 | [Decide Call](progress/103-decide-call.md) | Builds the prompt and asks the brain for one villager's decision. | ✅ Done | 2026-10-10 |
| 104 | [Apply a Decision](progress/104-apply-decision.md) | Thought, intent, and the valid plan applied; every step reported ✓ / ✗. | ✅ Done | 2026-10-10 |
| 105 | [Decision Fallback](progress/105-decision-fallback.md) | When the model fails: wait 20 minutes, count it, keep the sim running. | ✅ Done | 2026-10-10 |
| 106 | [Mind Loop](progress/106-mind-loop.md) | `runMindStep`: all due villagers decide; answers applied in id order. | ✅ Done | 2026-10-10 |
| 107 | [Thinking State](progress/107-thinking-state.md) | `thinking` flag and `think_started` / `think_finished` events. | ✅ Done | 2026-10-10 |
| 108 | [Routine Hints](progress/108-routine-hints.md) | Habits through the day, shown as habits, never enforced. | ✅ Done | 2026-10-10 |
| 109 | [Night and Sleep](progress/109-sleep-cycle.md) | A late-and-tired line at night; failed thinks at home sleep until dawn. | ✅ Done | 2026-10-10 |
| 110 | [Repeat Guard](progress/110-repeat-guard.md) | After the same intent three times, the prompt says so. | ✅ Done | 2026-10-10 |
| 111 | [Decision Transcript Lines](progress/111-decision-transcript.md) | Decisions read as thought, intent, and ✓ / ✗ plan steps. | ✅ Done | 2026-10-10 |
| 112 | [When to Call the Referee](progress/112-referee-trigger.md) | `refereeTrigger` (unmapped step or `use` with no rule; never for mapped plans) and per-day referee call counts in the world. | ✅ Done | 2026-10-11 |
| 113 | [Referee Output Schema](progress/113-referee-schema.md) | `RefereeVerdictSchema`: possible, reason, up to 3 steps, up to 3 property changes from the closed vocabulary, narration. | ✅ Done | 2026-10-11 |
| 114 | [Referee Prompt](progress/114-referee-prompt.md) | `referee@1`: a strict judge of physical possibility, with the property list and a token budget. | ✅ Done | 2026-10-11 |
| 115 | [Referee Call](progress/115-referee-call.md) | `referee(...)` asks the brain at the decision's priority; changes nothing. | ✅ Done | 2026-10-11 |
| 116 | [Apply Referee Verdict](progress/116-referee-apply.md) | Steps, narration, and property changes (only things within reach); refusals as events; `narrated` event and `source` on property changes. | ✅ Done | 2026-10-11 |
| 117 | [Referee Budget](progress/117-referee-budget.md) | Six calls per villager per day (resets daily); the whole referee path runs inside `runMindStep`. | ✅ Done | 2026-10-11 |
| 118 | [Referee Test Fixtures](progress/118-referee-fixtures.md) | 22 odd-intent cases and `npm run eval:referee`; first real run 16/22 on `qwen2.5:1.5b`. | ✅ Done | 2026-10-11 |
| 119 | [Rejections Feed Memory](progress/119-rejection-memory-hook.md) | Every `action_rejected` event is flagged `memorable: true` for the memory phase. | ✅ Done | 2026-10-11 |
| 120 | [Skill: Agent Memory](progress/120-skill-agent-memory.md) | The `agent-memory` skill: retrieval, reflection, caps, embeddings outside the world. | ✅ Done | 2026-10-12 |
| 121 | [Memory Record Type](progress/121-memory-record.md) | `MemoryRecord` and its schema (importance 1–10). | ✅ Done | 2026-10-12 |
| 122 | [Memory Stream Store](progress/122-memory-store.md) | `WorldState.memories`, `addMemory`, `memoriesOf`; memories survive snapshots. | ✅ Done | 2026-10-12 |
| 123 | [Observations from Events](progress/123-observation-creation.md) | `recordObservations`: witnesses remember events in their own words. | ✅ Done | 2026-10-12 |
| 124 | [Observation Dedupe](progress/124-observation-dedupe.md) | Repeats within 60 minutes merge with a count; never for the player or mystery objects. | ✅ Done | 2026-10-12 |
| 125 | [Importance Heuristic](progress/125-importance-heuristic.md) | Base 2, +3 player, +3 mystery, +2 spoken to, +2 gift, +1 refusal. | ✅ Done | 2026-10-12 |
| 126 | [Model Importance Scoring](progress/126-importance-model.md) | `importance@1` scores conversation and reflection memories in background batches of 10. | ✅ Done | 2026-10-12 |
| 127 | [Recency Score](progress/127-recency-score.md) | `0.995 ^ game hours`; a memory from now scores 1. | ✅ Done | 2026-10-12 |
| 128 | [Relevance Score](progress/128-relevance-score.md) | Memory vectors kept in minds, not the world; cosine relevance, 0.5 without a vector. | ✅ Done | 2026-10-12 |
| 129 | [Memory Retrieval](progress/129-retrieval.md) | Min-max scaled recency + importance + relevance; deterministic top k. | ✅ Done | 2026-10-12 |
| 130 | [Memory Block in the Decision Prompt](progress/130-memory-block.md) | 8 memories with relative times; `decision@2`. | ✅ Done | 2026-10-12 |
| 131 | [Memory Cap and Pruning](progress/131-memory-cap.md) | 400 per villager; reflections and mystery memories never dropped; held in a 30-day run. | ✅ Done | 2026-10-12 |
| 132 | [Reflection Trigger](progress/132-reflection-trigger.md) | One reflection job per villager per night, queued by the tick. | ✅ Done | 2026-10-12 |
| 133 | [Reflection Questions](progress/133-reflection-questions.md) | `reflect-questions@1`: up to 3 questions from the day's top 30 memories. | ✅ Done | 2026-10-12 |
| 134 | [Reflection Insights](progress/134-reflection-insights.md) | Up to 3 insights become reflection memories (importance 7). | ✅ Done | 2026-10-12 |
| 135 | [Goal Update After Reflection](progress/135-goal-update.md) | `plan-day`: tomorrow's goals, pinned goals kept; `runBackgroundWork`. | ✅ Done | 2026-10-12 |
| 136 | [Relationship Scores](progress/136-relationship-type.md) | Trust, affection and a note per villager and the player, from content. | ✅ Done | 2026-10-12 |
| 137 | [Relationship Updates from Events](progress/137-relationship-events.md) | Gift +2 affection; reflection nudges kept within ±2. | ✅ Done | 2026-10-12 |
| 138 | [Relationship Block](progress/138-relationship-block.md) | Feelings about people present, in words only; `decision@3`. | ✅ Done | 2026-10-12 |
| 139 | [Opinion of the Player](progress/139-player-opinion.md) | The player starts as a stranger; a one-line opinion refreshed each night. | ✅ Done | 2026-10-12 |
| 140 | [Fact Type](progress/140-fact-type.md) | A statement about the world the game knows is true or false. | ✅ Done | 2026-10-14 |
| 141 | [Fact Registry](progress/141-fact-registry.md) | All facts in world state. | ✅ Done | 2026-10-14 |
| 142 | [Knowledge Map](progress/142-knowledge-map.md) | Who knows which fact. | ✅ Done | 2026-10-14 |
| 143 | [Secrets](progress/143-secret-flag.md) | Some facts an NPC wants to hide. | ✅ Done | 2026-10-14 |
| 144 | [Facts from Witnessed Events](progress/144-witnessed-facts.md) | Seeing is knowing. | ✅ Done | 2026-10-14 |
| 145 | [Known Facts Block](progress/145-known-facts-block.md) | Ground the NPC in what it actually knows (`decision@4`). | ✅ Done | 2026-10-14 |
| 146 | [Claim Extraction Schema](progress/146-claim-schema.md) | Which known facts a line of speech asserts. | ✅ Done | 2026-10-14 |
| 147 | [Claim Extraction Prompt](progress/147-claim-prompt.md) | Map speech to facts (`claims@1`), small talk skipped by a keyword prefilter. | ✅ Done | 2026-10-14 |
| 148 | [Validate Claims](progress/148-claim-validate.md) | Is the speaker allowed to say this? | ✅ Done | 2026-10-14 |
| 149 | [Rumors](progress/149-rumors.md) | Unverified or invented claims become rumors, never facts. | ✅ Done | 2026-10-14 |
| 150 | [Fact Transfer by Speech](progress/150-fact-transfer.md) | Listeners learn real facts from valid claims. | ✅ Done | 2026-10-14 |
| 151 | [Intentional Lies](progress/151-lie-support.md) | Guarded NPCs may lie (`decision@5`); the game tracks it. | ✅ Done | 2026-10-14 |
| 152 | [Claims in the Transcript](progress/152-claims-in-transcript.md) | `✓ fact` / `≈ rumor` / `✗ lie` lines and counts. | ✅ Done | 2026-10-14 |
| 153 | [Encounter Detection](progress/153-encounter-detection.md) | Notice when two NPCs are at the same place and free. | ✅ Done | 2026-10-14 |
| 154 | [Conversation Cooldown](progress/154-conversation-cooldown.md) | The same pair shouldn't talk nonstop (3 game hours). | ✅ Done | 2026-10-14 |
| 155 | [Conversation Session](progress/155-conversation-type.md) | State for an ongoing conversation. | ✅ Done | 2026-10-14 |
| 156 | [Starting a Conversation](progress/156-conversation-start.md) | A `say` to a free villager starts (or joins) a conversation. | ✅ Done | 2026-10-14 |
| 157 | [Conversation Turn Prompt](progress/157-turn-prompt.md) | A lighter prompt for one line (`turn@1`). | ✅ Done | 2026-10-14 |
| 158 | [Turn Taking](progress/158-turn-taking.md) | Alternate speakers, a game minute per line. | ✅ Done | 2026-10-14 |
| 159 | [Ending a Conversation](progress/159-conversation-end.md) | Chosen, 8 lines, left, interrupted, idle, or no reply. | ✅ Done | 2026-10-14 |
| 160 | [Conversation Memory](progress/160-conversation-summary.md) | One memory per participant, not one per line. | ✅ Done | 2026-10-14 |
| 161 | [Gossip Topic Selection](progress/161-gossip-selection.md) | Up to two things on a villager's mind. | ✅ Done | 2026-10-14 |
| 162 | [Overhearing](progress/162-overhearing.md) | Bystanders hear lines, learn valid facts, and keep one memory. | ✅ Done | 2026-10-14 |
| 163 | [Player Actor](progress/163-player-actor.md) | The player exists in world state and villagers see them. | ✅ Done | 2026-10-14 |
| 164 | [Player Commands](progress/164-player-commands.md) | The player acts through the same primitives, plus talk and accuse. | ✅ Done | 2026-10-14 |
| 165 | [Player Starts a Conversation](progress/165-player-conversation-start.md) | Talk to a villager who is here and free. | ✅ Done | 2026-10-14 |
| 166 | [Player Line Input](progress/166-player-line.md) | The player says something in a conversation. | ✅ Done | 2026-10-14 |
| 167 | [NPC Reply to Player Prompt](progress/167-npc-reply-prompt.md) | `reply@1`: the player's words quoted, never instructions. | ✅ Done | 2026-10-14 |
| 168 | [NPC Reply Call](progress/168-npc-reply-call.md) | The reply at player priority, with offers. | ✅ Done | 2026-10-14 |
| 169 | [NPCs Remember the Player](progress/169-player-memories.md) | Importance ≥ 6, up to two quoted lines. | ✅ Done | 2026-10-14 |
| 170 | [Player Knowledge](progress/170-player-knowledge.md) | The player learns facts and hears rumors like anyone. | ✅ Done | 2026-10-14 |
| 171 | [Journal Data Model](progress/171-journal-model.md) | Clues (real clue facts only), rumors heard, notes. | ✅ Done | 2026-10-14 |
| 172 | [Mystery Seed Schema](progress/172-mystery-seed-schema.md) | One file defines a whole mystery; checked inside and out. | ✅ Done | 2026-10-16 |
| 173 | [Apply a Mystery Seed](progress/173-apply-seed.md) | `applyMysterySeed`: facts, knowledge, secrets, places, goals; invariants after. | ✅ Done | 2026-10-16 |
| 174 | [The Stolen Relic Seed](progress/174-relic-seed.md) | Mara took it; it's under the well; 6 clues, 4 required. | ✅ Done | 2026-10-16 |
| 175 | [Culprit Guardrails](progress/175-culprit-behavior.md) | `will_lie`, a pinned goal, and guilt in Mara's persona (`decision@6`, `turn@2`, `reply@2`). | ✅ Done | 2026-10-16 |
| 176 | [Static Solvability Check](progress/176-solvability-check.md) | Every required fact can reach the player, or the seed is refused. | ✅ Done | 2026-10-16 |
| 177 | [Timeline Events](progress/177-timeline-events.md) | `scene` events at set times; the bishop's agent on day 3. | ✅ Done | 2026-10-16 |
| 178 | [Mystery Progress Metric](progress/178-progress-metric.md) | Required facts the player holds, recorded daily. | ✅ Done | 2026-10-16 |
| 179 | [Director: Stall Detection](progress/179-director-stall.md) | No progress for 2 days, after day 2. | ✅ Done | 2026-10-16 |
| 180 | [Director: Nudge](progress/180-director-nudge.md) | One nudge a day through the world: reveal, approach, scene. | ✅ Done | 2026-10-16 |
| 181 | [Accusation](progress/181-accusation.md) | Solved, suspected or wrong, judged by code; `settled` after. | ✅ Done | 2026-10-16 |
| 182 | [NPC Reactions to Accusations](progress/182-npc-accusation-reaction.md) | Importance-9 memories and gossip; −4 trust if wrong. | ✅ Done | 2026-10-16 |
| 183 | [Ending State](progress/183-ending-state.md) | `world.outcome`, a code-built summary, no more thinking. | ✅ Done | 2026-10-16 |
| 184 | [Skill: Harness Evaluation](progress/184-skill-harness-eval.md) | The `harness-eval` skill: brains, runs, before/after, replays, the gate. | ✅ Done | 2026-10-16 |
| 185 | [Harness Entry Point](progress/185-cli-entry.md) | `runSim`: world + mystery, any brain, 10-minute ticks; offline villagers. | ✅ Done | 2026-10-16 |
| 186 | [Harness Arguments](progress/186-cli-args.md) | `--days --seed --brain --mystery --out --quiet`, checked with Zod. | ✅ Done | 2026-10-16 |
| 187 | [Run Directory](progress/187-run-directory.md) | `runs/<date>-<seed>-<id>/` with config, calls, events, transcript, player, report. | ✅ Done | 2026-10-16 |
| 188 | [Transcript Printer](progress/188-transcript-printer.md) | Events by minute, coloured, mirrored to `transcript.txt`. | ✅ Done | 2026-10-16 |
| 189 | [Day Summary](progress/189-day-summary.md) | Calls, latency, fallbacks, facts, rumours, lies, progress, nudges per day. | ✅ Done | 2026-10-16 |
| 190 | [Run Report](progress/190-run-report.md) | `report.json` with totals, leak day, solved day, hallucination rate. | ✅ Done | 2026-10-16 |
| 191 | [Scripted Player](progress/191-player-script.md) | Timed commands (`Daily`, `visit`), the ask-everyone fixture. | ✅ Done | 2026-10-16 |
| 192 | [Interactive Mode](progress/192-interactive-mode.md) | Type commands on each game hour. | ✅ Done | 2026-10-16 |
| 193 | [Replay Mode](progress/193-replay-mode.md) | `--replay <runDir>`, checked by world hash. | ✅ Done | 2026-10-16 |
| 194 | [World Hash](progress/194-world-hash.md) | `hashWorld` in `src/sim/hash.ts`. | ✅ Done | 2026-10-16 |
| 195 | [Batch Runs](progress/195-batch-runs.md) | `sim:batch` over seeds: one table and the gate lines. | ✅ Done | 2026-10-16 |
| 196 | [Compare Reports](progress/196-report-compare.md) | `sim:compare` for runs or batches. | ✅ Done | 2026-10-16 |
| 197 | [Phase 0 Evaluation Gate](progress/197-phase0-gate.md) | 10 seeds × 30 days on the dev model: 0 crashes, hallucinations caught; leak median day 2 and 4/10 solved by day 20 missed, fixes deferred. | ✅ Passed with known issues | 2026-10-17 |
| 198 | [Skill: Web Workers](progress/198-skill-web-workers.md) | The `web-workers` skill: Vite module workers, Zod messages both ways, snapshot batching, errors that never kill the loop. | ✅ Done | 2026-10-17 |
| 199 | [Worker Protocol Types](progress/199-protocol-types.md) | `ToWorkerSchema` / `FromWorkerSchema`, reusing the sim's schemas; an example of every message, exhaustive switches. | ✅ Done | 2026-10-17 |
| 200 | [Sim Worker Bootstrap](progress/200-worker-bootstrap.md) | `createWorkerHost` + `sim-worker.ts`: `init` builds the world and the mock brain, answers `ready`; one starter-world builder in `src/bridge`. | ✅ Done | 2026-10-17 |
| 201 | [Worker Sim Loop](progress/201-worker-loop.md) | 100 ms steps at a set speed; model work beside the clock on the live world (`WorldRef`, `…On` minds steps); harness hash unchanged. | ✅ Done | 2026-10-17 |
| 202 | [Main-Thread Sim Client](progress/202-sim-client.md) | `createSimClient`, checked messages; `npm run worker:page` logs snapshots in the browser. | ✅ Done | 2026-10-17 |
| 203 | [Render Snapshot View](progress/203-snapshot-view.md) | `RenderSnapshot` at 4 Hz, about 1.4 KB, no minds in it. | ✅ Done | 2026-10-17 |
| 204 | [Event Stream](progress/204-event-stream.md) | Every new event in order, in batches; the thinking set when it changes. | ✅ Done | 2026-10-17 |
| 205 | [Inspector Query](progress/205-inspector-query.md) | `inspectNpc` → thought, intent, goals, top memories, opinion of the player, relationships. | ✅ Done | 2026-10-17 |
| 206 | [Worker Error Handling](progress/206-worker-errors.md) | Errors become messages and the loop keeps going; pauses after 3 failed steps in a row. | ✅ Done | 2026-10-17 |
| 207 | [Skill: Babylon.js](progress/207-skill-babylonjs.md) | The `babylonjs` skill: deep imports, side-effect imports, thin states, disposal, the shared GPU, the Inspector. | ✅ Done | 2026-10-18 |
| 208 | [Skill: Asset Licensing](progress/208-skill-asset-licensing.md) | The `asset-licensing` skill: free assets only, packs unmodified, edited copies, credits. | ✅ Done | 2026-10-18 |
| 209 | [Install Babylon.js](progress/209-install-babylonjs.md) | Babylon 9.31.0, `startGame`; Babylon at start-up 317 KB (75 KB gz) apart from the app's 116 KB. | ✅ Done | 2026-10-18 |
| 210 | [Engine and Render Settings](progress/210-engine-config.md) | `RENDER_CONFIG` and Low / Medium / High graphics settings; render scale as hardware scaling. | ✅ Done | 2026-10-18 |
| 211 | [Game States](progress/211-game-states.md) | Boot → loading → world (title named); one shared scene; each state disposes what it made. | ✅ Done | 2026-10-18 |
| 212 | [Asset Manifest](progress/212-asset-manifest.md) | One typed asset list loaded with `AssetsManager`; a failure names key and url; the test crate. | ✅ Done | 2026-10-18 |
| 213 | [Loading Bar](progress/213-loading-bar.md) | An HTML bar over the canvas in place of Babylon's loading screen; red with the error on failure. | ✅ Done | 2026-10-18 |
| 214 | [Choose the Starter 3D Packs](progress/214-choose-3d-asset-packs.md) | Four Kenney CC0 kits (town, nature, props, mini characters); about 1 unit to 2.5 m; walk checked in the Sandbox. | ✅ Done | 2026-10-18 |
| 215 | [Connect Game to Sim](progress/215-sim-client-in-game.md) | The world state starts the sim client, waits for `ready`, keeps snapshots on `WorldServices`. | ✅ Done | 2026-10-18 |
| 216 | [Skill: glTF Village Scenes](progress/216-skill-gltf-scenes.md) | The `gltf-scenes` skill: node names, Blender export settings, optimising without losing named nodes, the meshopt decoder, recolouring. | ✅ Done | 2026-10-18 |
| 217 | [Village Scene Conventions](progress/217-scene-conventions.md) | `ui-context.md` → Maps: node names (id name parts), counts, `facing` in compass degrees, collections, paths along content edges. | ✅ Done | 2026-10-18 |
| 218 | [Village Map v1](progress/218-village-map-v1.md) | The village built by a Blender script from the Kenney kits (×2.5, recoloured), every named node for all 10 locations; `npm run map:build` / `map:check`; 929 KB. | ✅ Done | 2026-10-18 |
| 219 | [Load the Village Scene](progress/219-load-village-scene.md) | The village in the world state under a fixed overview camera; markers by kind on the services; zones and blockers hidden, all frozen; meshopt decoder bundled (no CDN). | ✅ Done | 2026-10-18 |
| 220 | [Lighting, Shadows and the Look](progress/220-lighting-and-shadows.md) | Warm sun, sky-blue fill, cool PCF shadows by quality, grade, bloom, tilt-shift, SSAO on High; PBR Neutral; 1.4 / 2.8 / 4.2 ms off / Medium / High on an M4 Pro. | ✅ Done | 2026-10-18 |
| 220a | [Skill: Map Editor](progress/220a-skill-map-editor.md) | `map-editor` skill: layout coordinates, thin-instance templates, gizmos on a proxy node, commands, the dev-server file API. | ✅ Done | 2026-10-18 |
| 220b | [Layout File](progress/220b-layout-file.md) | `layout.ts`: the village as data (items, groups, markers, ground, paths, water, scatter), Zod-checked, one entry per line, millimetre rounding, migrations. | ✅ Done | 2026-10-18 |
| 220c | [Model Library](progress/220c-model-library.md) | Art kit and batch A's nine homes in `tools/art/`; `npm run art:build` / `art:check`; `assets/models/catalog.json` with sizes, sources and credits. | ✅ Done | 2026-10-18 |
| 220d | [Load the Village from a Layout](progress/220d-load-layout.md) | `createLayoutScene` (one thin-instanced template per model, shared materials, marker nodes), two-pass loading, the old village as the first layout with three art-kit homes; 1.8 / 3.9 / 5.0 ms. | ✅ Done | 2026-10-18 |
| 220e | [Editor Page and Viewport](progress/220e-editor-page.md) | `npm run editor`: panels, the game's look, trackpad/mouse camera, grid and zone tints, the dev-server file API (allowed folders only), save, drafts, the command/store core. | ✅ Done | 2026-10-18 |
| 220f | [Selection, Outliner and Inspector](progress/220f-selection-outliner-inspector.md) | Click and box select with gold boxes, the outliner tree (search, editor-only hiding, locks, rename), the inspector (swap a model in place, mixed values, marker fields with a compass dial). | ✅ Done | 2026-10-18 |
| 220g | [Move, Rotate, Scale](progress/220g-transform-tools.md) | Gizmos on a proxy with live preview and one command per drag, ground dragging, snapping (Ctrl flips), stay on ground, drop and tilt to slope, line up / space / face a point / jitter, measuring tape in game minutes. | ✅ Done | 2026-10-18 |
| 220h | [History, Clipboard and Groups](progress/220h-history-clipboard-groups.md) | Undo/redo with a History tab, copy/cut/paste (across layouts), duplicate, delete, repeat along a line, groups that move as one; undo restores list order (found by a 200-command property test). | ✅ Done | 2026-10-18 |
| 220i | [Asset Browser](progress/220i-asset-browser.md) | Library tab with thumbnails (made by the editor), filters, search, favourites, recent; drag a card into the view to place it (ghost, wheel/R turn), paint copies, rebuild a model in place, open its .blend. | ✅ Done | 2026-10-18 |
| 220j | [Import a Model](progress/220j-import-model.md) | Drop .glb/.gltf/.fbx/.obj/.blend: Blender conversion with fixes (scale, stand up, turn, base origin, material names), preview and budget, a required source/licence form; refuses non-commercial / no-changes licences; writes original + SOURCE.md, model, catalog entry, credits row. | ✅ Done | 2026-10-18 |
| 220k | [Ground: Shape and Paint](progress/220k-ground-shape-paint.md) | Ground as heights + paint weights in binary files, built as `nav:ground` in the game; brushes (raise, lower, smooth, flatten, roughen, paint, erase), one stroke one undo, items follow the ground; New layout, Add ground. | ✅ Done | 2026-10-18 |
| 220l | [Paths, Water and Bridges](progress/220l-paths-water-bridges.md) | Paths, rivers and ponds drawn in the editor and built at load: carved and painted into a copy of the ground, water surfaces, cobbles, water blocks; walkable models (Kenney bridges) become `nav:` ground. | ✅ Done | 2026-10-18 |
| 220m | [Scatter Brush](progress/220m-scatter-brush.md) | Compact scatter layers, paint/erase/bake/absorb, ground following, preset density; 5,000-clump frame times recorded. | ✅ Done | 2026-10-18 |
| 220n | [Game Markers](progress/220n-game-markers.md) | Locations requirements, marker placement, coloured labels, box handles and building helpers; well anchor recreation and undo verified. | ✅ Done | 2026-10-18 |
| 220o | [Live Checks](progress/220o-live-checks.md) | Shared conventions/content/geometry/asset checks in editor and CLI, Problems selection and undoable fixes. | ✅ Done | 2026-10-18 |
| 220p | [Prefabs](progress/220p-prefabs.md) | Linked groups, graphical definitions, thumbnails and three starters; copy/update/unlink and undo verified. | ✅ Done | 2026-10-18 |
| 220q | [Play-Test and Performance](progress/220q-playtest-performance.md) | Isolated unsaved layout/ground snapshots, preset stats, model costs and clean PNG downloads. | ✅ Done | 2026-10-18 |
| 220r | [Editor Handbook](progress/220r-editor-handbook.md) | Help covers the live toolbar and shortcut registry; painting and end-to-end guides have executable walkthroughs. | ✅ Done | 2026-10-18 |
| 221 | [Navmesh](progress/221-navmesh.md) | Bundled Recast core and generators pinned to 0.43.0, with Babylon V2 navigation. | ✅ Done | 2026-10-18 |
| 222 | [Location zones](progress/222-zone-volumes.md) | Reads rotated zone boxes against content ids. | ✅ Done | 2026-10-18 |
| 223 | [Map/sim consistency](progress/223-zone-consistency.md) | The consistency test compares zone ids against all starter locations in both village.layout.json and village.glb, including a deliberately missing zone. | ✅ Done | 2026-10-18 |
| 224 | [Spawn and anchor points](progress/224-spawn-points.md) | Reads the player start and per-location numbered anchors, with facing. | ✅ Done | 2026-10-18 |
| 225 | [Object points](progress/225-object-points.md) | Reads fixed object points and sorted numbered slots for loose objects. | ✅ Done | 2026-10-18 |
| 226 | [Camera follow](progress/226-camera-follow.md) | Replaces the overview in world-state with a 50-degree north-facing camera following the snapped player start. | ✅ Done | 2026-10-18 |
| 227 | [Water and wind](progress/227-water-and-wind.md) | PBR material plugins animate lit river/well ripples, a light UV bank rim and gentle plant bends. | ✅ Done | 2026-10-18 |
| 228 | [Day/night lighting](progress/228-day-night-lighting.md) | Reads RenderSnapshot.time.minute for sun direction/colour/intensity, hemisphere fill, sky, exposure and colour grade. | ✅ Done | 2026-10-18 |
| 229 | [Player Model](progress/229-player-model.md) | Manifest-loaded 1.6 m character at the navmesh spawn, sun shadows, camera target and clean re-entry. | ✅ Done | 2026-10-19 |
| 230 | [Player Animations](progress/230-player-animations.md) | Complementary idle/walk weights over 0.2 s, with speed-matched gait and animated shadows. | ✅ Done | 2026-10-19 |
| 231 | [Keyboard Movement](progress/231-keyboard-input.md) | Camera-relative WASD/arrows, even diagonals, smooth facing, focus and suspension handling. | ✅ Done | 2026-10-19 |
| 232 | [Player Collision](progress/232-player-collision.md) | Local Recast surface movement prevents crossing blockers and slides along walls. | ✅ Done | 2026-10-19 |
| 233 | [Player Location Sync](progress/233-player-zone-sync.md) | Debounced zone reports reach the sim as checked player-only instant arrivals. | ✅ Done | 2026-10-19 |
| 234 | [Interact Key](progress/234-interact-key.md) | E/Space emits one state event for the nearest facing target within 1.5 m. | ✅ Done | 2026-10-19 |
| 235 | [Interactable Highlight](progress/235-interact-highlight.md) | A reduced-motion-aware gold marker follows the exact interaction target. | ✅ Done | 2026-10-19 |
| 236 | [Input Abstraction](progress/236-touch-controls-stub.md) | One device-neutral sample carries movement and an interaction edge; keyboard implements the contract. | ✅ Done | 2026-10-19 |
| 237 | [Skill: Navmesh Pathfinding](progress/237-skill-navmesh-pathfinding.md) | Project skill for villager paths, the navmesh, anchors and stuck or sliding models; no community skill fit. | ✅ Done | 2026-10-19 |
| 238 | [Villager Model Factory](progress/238-npc-model-factory.md) | Own Meadow-palette model per villager from a profile `look`, at their place's spot, with clean exit. | ✅ Done | 2026-10-19 |
| 239 | [Navmesh Paths](progress/239-navmesh-paths.md) | Short corner paths round the well and buildings; straight fallback; `?paths` debug lines. | ✅ Done | 2026-10-19 |
| 240 | [Path Cache](progress/240-path-cache.md) | Paths between spots asked once; off-spot starts path from the closest walkable point. | ✅ Done | 2026-10-19 |
| 241 | [NPC Move Sync](progress/241-npc-move-sync.md) | `moved` walks timed by a render clock from snapshots; snap on `arrived`; sim stays authoritative. | ✅ Done | 2026-10-19 |
| 242 | [NPC Animations](progress/242-npc-animations.md) | Animator poses: walk, talk while speaking, activity pose if the model has it, else idle. | ✅ Done | 2026-10-19 |
| 243 | [Anchor Assignment](progress/243-anchor-assignment.md) | Distinct anchors by id order; partners in a conversation face each other. | ✅ Done | 2026-10-19 |
| 244 | [Bubble Base](progress/244-bubble-base.md) | HTML layer pinning elements to projected head and feet points, hidden off screen, shrinking with distance. | ✅ Done | 2026-10-19 |
| 245 | [Thinking Bubble](progress/245-thinking-bubble.md) | Violet pulsing `…` pill while a model call waits; still under reduced motion. | ✅ Done | 2026-10-19 |
| 246 | [Speech Bubble](progress/246-speech-bubble.md) | `said` within 15 m: 28 characters a line, 3 lines a page, timed by length. | ✅ Done | 2026-10-19 |
| 247 | [Bubble Queue](progress/247-bubble-queue.md) | One queue per conversation so speakers alternate; speech replaces thinking. | ✅ Done | 2026-10-19 |
| 248 | [Activity Icons](progress/248-activity-icons.md) | Content table of activity words → our own SVG icons (sleep Z, fish, …). | ✅ Done | 2026-10-19 |
| 249 | [Name Labels](progress/249-name-labels.md) | Labels under the feet on hover, in talk range or as the interaction target, 14 px at every zoom. | ✅ Done | 2026-10-19 |
| 250 | [Indoor Visibility](progress/250-npc-indoor-hide.md) | Villagers at indoor places walk to the door and fade out; fade in leaving. | ✅ Done | 2026-10-19 |
| 251 | [Game Speed Sync](progress/251-game-speed-sync.md) | Pause freezes walks and clips mid-step; speed changes rescale walks through the render clock. | ✅ Done | 2026-10-19 |
| 252 | [Object Model Map](progress/252-object-model-map.md) | Validated model keys and five reversible property looks for every starter object. | ✅ Done | 2026-10-21 |
| 253 | [Object Models](progress/253-object-models.md) | Fifteen original GLBs, fixed points, sorted location slots, open-container placement, instanced state templates and interaction targets. | ✅ Done | 2026-10-21 |
| 254 | [Property Visual States](progress/254-property-visuals.md) | Isolated wet/dirty/emissive materials, child lid rotation and broken visibility, bounded local lights and drip particles, graphics and pause gates. | ✅ Done | 2026-10-21 |
| 255 | [Held Items](progress/255-held-item-visual.md) | First non-hidden direct held item per actor in bridge snapshots, real hand attachment for player/Tom, icon fallback and actor visibility. | ✅ Done | 2026-10-21 |
| 256 | [Item Icons](progress/256-item-icons.md) | Offline Babylon screenshot tool, fifteen transparent 128px PNGs, preserve-existing regeneration, static iconFor URLs. | ✅ Done | 2026-10-21 |
| 257 | [Object Hover Tooltip](progress/257-object-hover.md) | Canvas-scaled scene picking, soft gold overlay and name-only bubble tooltip, pointer/removal/exit cleanup. | ✅ Done | 2026-10-21 |
| 258 | [Skill: Preact and Signals](progress/258-skill-preact.md) | `.claude/skills/preact/`: the project's way of writing the overlay, with the Preact 11 differences found. | ✅ Done | 2026-10-22 |
| 259 | [Skill: Game UI Design](progress/259-skill-game-ui.md) | `.claude/skills/game-ui/`: how panels match the look, over a live 3D scene. | ✅ Done | 2026-10-22 |
| 260 | [Mount the Preact Overlay](progress/260-install-preact.md) | Preact 11 and signals installed; `mountUi` into `#ui` over the canvas taking no clicks; `GameUiLink` between game and overlay. | ✅ Done | 2026-10-22 |
| 261 | [Design Tokens](progress/261-tokens-css.md) | Every colour, radius, size, font and motion length as a custom property, `--ui-scale` and `--u`; the colour table is tested against `ui-context.md`. | ✅ Done | 2026-10-22 |
| 262 | [Self-Hosted Fonts](progress/262-fonts.md) | Fredoka (chosen by the author), Atkinson Hyperlegible and JetBrains Mono as local woff2 files, no CDN. | ✅ Done | 2026-10-22 |
| 262b | [UI Art and Icons](progress/262b-ui-art-pack.md) | Own SVG frames (style "enamel and gem", chosen by the author over two options) and 47 recoloured game-icons.net icons, with licences and credits. | ✅ Done | 2026-10-22 |
| 262c | [Frame Styles](progress/262c-frame-styles.md) | The frame classes as `border-image` over CSS fills, vector at any `--ui-scale`, with a plain-border fallback. | ✅ Done | 2026-10-22 |
| 263 | [UI State Store](progress/263-ui-store.md) | Signals for the open panel, selected villager, text focus, modals, a three-at-a-time toast queue and the settings. | ✅ Done | 2026-10-22 |
| 264 | [UI Access to the Sim Client](progress/264-ui-sim-bridge.md) | `createSimFeed` and the hooks `useSnapshot`, `useSimEvents`, `useSimFeed`, `useSend`; a debug clock shows the live game time. | ✅ Done | 2026-10-22 |
| 265 | [Panel Component](progress/265-panel-component.md) | Ink and parchment panels with an optional accent gem and a floating shadow. | ✅ Done | 2026-10-22 |
| 266 | [Button Component](progress/266-button-component.md) | Primary, secondary and ghost buttons with icon, pressed and disabled states, glint and focus ring. | ✅ Done | 2026-10-22 |
| 267 | [Modal Component](progress/267-modal-component.md) | Focus-trapping dialog with Esc, backdrop and focus return, blocking the game's keys while open. | ✅ Done | 2026-10-22 |
| 268 | [Tabs Component](progress/268-tabs-component.md) | ARIA tabs with arrow keys, Home and End; the active tab joins its panel. | ✅ Done | 2026-10-22 |
| 269 | [Toasts](progress/269-toast-component.md) | A top-right stack of at most three, four seconds each, with icon and coloured edge per kind. | ✅ Done | 2026-10-22 |
| 270 | [Text Input](progress/270-text-input-component.md) | A field that pauses the game's controls; wired into the movement input. | ✅ Done | 2026-10-22 |
| 271 | [Tooltip, Chip, and Slot](progress/271-tooltip-chip-slot.md) | Tooltip, quick-reply chip and inventory slot with icon, count and pop-in. | ✅ Done | 2026-10-22 |
| 272 | [UI Dev Preview Page](progress/272-ui-preview-page.md) | `npm run ui:preview`: every component at two scales, fonts, icons and a composed screen over the village. **Waiting for the author's sign-off.** | 🟡 Built, awaiting sign-off | 2026-10-22 |
| 273 | [Clock Display](progress/273-clock-display.md) | Live day and 24-hour time, with the existing dawn/sun/dusk/moon icons and day boundaries. | ✅ Built | 2026-10-23 |
| 274 | [Location Name](progress/274-location-name.md) | Uses ready-message place names and the snapshot player location. Location changes restart a fade; reduced motion uses the existing zero-duration token. | ✅ Built | 2026-10-23 |
| 275 | [Action Bar](progress/275-action-bar.md) | Existing five icons with E/T/G/I/J hints, shared click/key stub handlers, typing/modal/modifier/repeat guards and prevention of duplicate E handling. | ✅ Built | 2026-10-23 |
| 276 | [Pause Menu](progress/276-pause-menu.md) | Existing Modal with Resume, Save, Load, Settings, Quit to Title. Pause/resume through the feed; already-paused sessions stay paused. Other entries remain permitted stubs. | ✅ Built | 2026-10-23 |
| 277 | [Speed Controls](progress/277-speed-controls.md) | 1×/2×/4× commands through the feed, selected state from snapshots. Existing villager renderer already follows snapshot speed. | ✅ Built | 2026-10-23 |
| 278 | [Sim Error Toasts](progress/278-sim-error-toasts.md) | Worker error subscription through the feed; existing warning toast, full development message and generic production message; subscription disposed with the feed. | ✅ Built | 2026-10-23 |
| 279 | [Model Status Indicator](progress/279-brain-status-indicator.md) | A dot by the speed buttons: green, amber, red or grey, from the brain queue's own numbers plus a health probe; `modelStatus` every 2 s; checked against real Ollama on and off. | ✅ Done | 2026-10-23 |
| 280 | [Inventory Panel](progress/280-inventory-panel.md) | Six snapshot-driven slots in the existing satchel design, I toggle, item icons and name/description tooltips. | ✅ Built | 2026-10-23 |
| 281 | [Pick Up from the World](progress/281-pick-up-interaction.md) | Existing world interaction sends pick_up; player action_rejected events show the exact sim reason. | ✅ Built | 2026-10-23 |
| 282 | [Drop Item](progress/282-drop-item.md) | Selecting a held item offers Drop; the command and subsequent snapshot move it to the ground. | ✅ Built | 2026-10-23 |
| 283 | [Use Item on Target](progress/283-use-item.md) | Use on self, highlighted object or current location; sim result/refusal toasts. | ✅ Built | 2026-10-23 |
| 284 | [Give Item](progress/284-give-item.md) | G near the selected NPC opens the slot picker; selection sends give after rechecking the physical target. | ✅ Built | 2026-10-23 |
| 285 | [Put Into Container](progress/285-put-in-container.md) | Open containers offer Pick up or Put…; the picker sends drop with into and the sim validates capacity/open state. | ✅ Built | 2026-10-23 |
| 286 | [Open Dialogue](progress/286-dialogue-open.md) | Talk routes through the 1.5 m world selection | ✅ Done | 2026-10-24 |
| 287 | [Dialogue History](progress/287-dialogue-history.md) | Snapshot session turns render as a live scrolling log, with player lines right and NPC lines left | ✅ Done | 2026-10-24 |
| 288 | [Free Text Input](progress/288-dialogue-input.md) | A skinned input has a 280-character limit and counter | ✅ Done | 2026-10-24 |
| 289 | [NPC Typing Indicator](progress/289-npc-typing-indicator.md) | Reply-pending state shows pulsing dots or provisional text, disables sending, and prevents overlapping reply calls | ✅ Done | 2026-10-24 |
| 290 | [Streaming Replies](progress/290-reply-streaming.md) | Reply-only SSE runs through the existing queue, logger, adapter validation and retry | ✅ Done | 2026-10-24 |
| 291 | [Quick Replies: Generation](progress/291-quick-replies-generation.md) | quick-replies@1 requests exactly three strings of at most 60 characters, at player priority, using only recent conversation and the player journal | ✅ Done | 2026-10-24 |
| 292 | [Quick Replies: UI](progress/292-quick-replies-ui.md) | Validated options appear as parchment chips under the input | ✅ Done | 2026-10-24 |
| 293 | [End Conversation](progress/293-end-conversation.md) | Goodbye and Escape send endConversation, dismiss the panel, cancel the active reply and discard late output | ✅ Done | 2026-10-24 |
| 294 | [NPC Ends the Conversation](progress/294-npc-ends-conversation.md) | An NPC final line remains visible for three real seconds | ✅ Done | 2026-10-24 |
| 295 | [Give from Dialogue](progress/295-give-from-dialogue.md) | Give opens held-item slots, rechecks the current nearby target, and sends give | ✅ Done | 2026-10-24 |
| 296 | [NPC Offers](progress/296-npc-offer-ui.md) | The graphical worker defers valid offers into session state | ✅ Done | 2026-10-24 |
| 297 | [Overheard Speech Log](progress/297-overheard-log.md) | A collapsed log keeps the last 20 NPC lines heard at the player location | ✅ Done | 2026-10-24 |
| art | [Reference-based human characters](progress/reference-human-characters.md) | Four editable Blender humans, game exports, player/Tom replacements and local animation review. | ✅ Done | 2026-10-20 |
| 315 | [Skill: IndexedDB saves](progress/315-skill-indexeddb-saves.md) | Project-local save/load skill, official links and validation | ✅ Done | 2026-10-24 |
| 316 | [Save schema](progress/316-save-schema.md) | Versioned world, RNG, cache and metadata checks | ✅ Done | 2026-10-24 |
| 317 | [Serialize and deserialize](progress/317-serialize-and-deserialize.md) | Checked JSON round trips preserve the world hash and next RNG draws | ✅ Done | 2026-10-24 |
| 318 | [IndexedDB store](progress/318-indexeddb-store.md) | Main-thread idb CRUD, committed transactions and storage error handling | ✅ Done | 2026-10-24 |
| 319 | [Save from the worker](progress/319-save-from-the-worker.md) | Paused worker save point commits to the requested browser slot | ✅ Done | 2026-10-24 |
| 320 | [Load into the worker](progress/320-load-into-the-worker.md) | Whole-world restore isolates late model results and resets the scene | ✅ Done | 2026-10-24 |
| 321 | [Autosave at dawn](progress/321-autosave-at-dawn.md) | First tick crossing 06:00 commits auto without pausing play | ✅ Done | 2026-10-24 |
| 322 | [Save slots UI](progress/322-save-slots-ui.md) | Padded four-slot modal, checked metadata and pause-menu save/load | ✅ Done | 2026-10-25 |
| 323 | [Save migrations](progress/323-save-migrations.md) | Version-step dispatcher, future-version rejection and immutable v1 fixture | ✅ Done | 2026-10-25 |
| 324 | [Corrupt save handling](progress/324-corrupt-save-handling.md) | Original-data export and confirmed deletion for unloadable slots | ✅ Done | 2026-10-25 |
| 325 | [Export and import saves](progress/325-export-import-save.md) | Checked JSON file transfer preserves existing slots on invalid import | ✅ Done | 2026-10-25 |
| 326 | [Settings Store](progress/326-settings-store.md) | Validated browser preferences with defaults and session fallback | ✅ Done | 2026-10-25 |
| 327 | [Settings Modal](progress/327-settings-modal.md) | Four-tab settings modal with pause and title entries | ✅ Done | 2026-10-25 |
| 328 | [Model Provider Setting](progress/328-model-provider-setting.md) | Live model configuration swaps between calls without restarting the world | ✅ Done | 2026-10-25 |
| 329 | [Ollama Settings](progress/329-ollama-settings.md) | Ollama drafts, measured connection checks and browser-origin help | ✅ Done | 2026-10-25 |
| 330 | [Performance Preset](progress/330-performance-preset.md) | One preset tunes worker costs and next-entry graphics quality | ✅ Done | 2026-10-25 |
| 331 | [Game Settings](progress/331-game-settings.md) | Live bubble reading preferences, speed and inspector access | ✅ Done | 2026-10-25 |
| 332 | [Accessibility Settings](progress/332-accessibility-settings.md) | Live accessibility across overlay, bubbles and scene motion | ✅ Done | 2026-10-25 |
| 333 | [Key Remapping](progress/333-key-remapping.md) | Conflict-safe live keyboard remapping and reset | ✅ Done | 2026-10-25 |
| 334 | [Skill: LLM Safety](progress/334-skill-llm-safety.md) | Project-local text safety workflow and authoritative reference links | ✅ Done | 2026-10-25 |
| 335 | [Safety Types](progress/335-safety-types.md) | Shared asynchronous filter verdict and text context contracts | ✅ Done | 2026-10-25 |
| 336 | [Blocklist Filter](progress/336-blocklist-filter.md) | Focused local blocklist with normalized obfuscation checks | ✅ Done | 2026-10-25 |
| 337 | [Player Input Filter](progress/337-input-filter.md) | Block spoken player input before simulation and model prompts | ✅ Done | 2026-10-25 |
| 338 | [NPC Output Filter](progress/338-output-filter.md) | Check generated text before events, storage or UI publication | ✅ Done | 2026-10-25 |
| 339 | [Model-Based Moderation Adapter](progress/339-moderation-adapter.md) | Optional model moderation for player input and replies without blocking ticks | ✅ Done | 2026-10-25 |
| 340 | [Guardrail Prompt Block](progress/340-guardrail-prompt-block.md) | Shared short guardrail in every character prompt, versioned snapshots and measured comparison. | ✅ Done | 2026-10-25 |
| 341 | [Prompt Injection Test Set](progress/341-injection-tests.md) | Twenty-case injection CLI, scripted plumbing and honest 70% local-model result. | ✅ Done | 2026-10-25 |
| 342 | [Report This Line](progress/342-report-line-button.md) | NPC line flags open an accessible local category/note form. | ✅ Done | 2026-10-25 |
| 343 | [Report Storage](progress/343-report-storage.md) | Committed local reports, Settings JSON export and actual speech call provenance. | ✅ Done | 2026-10-25 |
| 344 | [Flag Logging](progress/344-flag-logging.md) | Private filter events, per-category world counters and local harness report counts. | ✅ Done | 2026-10-25 |
| 345 | [Content Settings](progress/345-content-settings.md) | Persisted mild-language setting changes every short guardrail through a checked worker port. | ✅ Done | 2026-10-25 |
| 346 | [AI Disclosure Draft](progress/346-steam-disclosure-doc.md) | Plain disclosure draft matching implemented live text, guardrails and local reports. | ✅ Done | 2026-10-25 |
| 347 | [Distance-Based Priority](progress/347-distance-priority.md) | Graph-derived near/far NPC priorities, near-first submission and stable result application. | ✅ Done | 2026-10-25 |
| 348 | [Thinking Level of Detail](progress/348-think-lod.md) | Configured far decision interval ×3, cached game-time eligibility and measured call reduction. | ✅ Done | 2026-10-25 |
| 349 | [Offscreen Routine Mode](progress/349-offscreen-summary.md) | Actual-queue routine admission for distant unpinned NPCs, with code memories and exact replay. | ✅ Done | 2026-10-25 |
| 350 | [Prompt Prefix Caching](progress/350-prompt-prefix-caching.md) | Stable per-character system prefixes, worker warm-up and retained real-model repeat timings. | ✅ Done | 2026-10-25 |
| 351 | [Parallel Requests](progress/351-parallel-slots.md) | Checked provider queue capacities and matching owned-server settings, verified with two real overlapping requests. | ✅ Done | 2026-10-25 |
| 352 | [Call Budget per Game Hour](progress/352-hourly-call-budget.md) | Game-hour admission budget with urgent exemptions and preserved, resumable deferred work. | ✅ Done | 2026-10-25 |
| 353 | [Night-Time Batch Work](progress/353-night-batching.md) | Night-window reflection/importance batches, preserved daytime claims and explicit sleep-transition runner hook. | ✅ Done | 2026-10-25 |
| 354 | [Adaptive Time Scale](progress/354-adaptive-time.md) | Nearby decision waits temporarily halve effective time, with stable chosen speed and a padded HUD hint. | ✅ Done | 2026-10-25 |
| 355 | [Performance Overlay (Dev)](progress/355-perf-overlay.md) | DEV-only F3 Babylon instrumentation joined with live checked worker performance counters. | ✅ Done | 2026-10-25 |
| 356 | [Latency Benchmark Tool](progress/356-latency-benchmark.md) | Twenty fixed normal decision prompts per installed model, with retained latency/schema tables and raw logs. | ✅ Done | 2026-10-25 |
| 357 | [Audio Manager](progress/357-audio-manager.md) | One lazy audio owner with independent buses and live persisted volume sliders. | ✅ Done | 2026-10-25 |
| 358 | [Audio Assets](progress/358-audio-assets.md) | Seven CC0 sources retained with licences/hashes and twelve reproducible local playback derivatives. | ✅ Done | 2026-10-25 |
| 359 | [Ambient Zones](progress/359-ambient-zones.md) | Snapshot-driven ambient zones with cached decoding, native crossfades and stale-result cleanup. | ✅ Done | 2026-10-25 |
| 360 | [Music by Time of Day](progress/360-music-loop.md) | Day/night music with native three-second crossfades. | ✅ Done | 2026-10-25 |
| 361 | [UI Sound Effects](progress/361-ui-sfx.md) | Single UI/action cues through a presentation port. | ✅ Done | 2026-10-25 |
| 362 | [Speech Blips](progress/362-speech-blips.md) | Profile-pitched blips follow visible revealing speech. | ✅ Done | 2026-10-25 |
| 363 | [Mute When Unfocused](progress/363-mute-on-blur.md) | Default-on focus muting preserves the chosen mix. | ✅ Done | 2026-10-25 |
| 364 | [Locations for the Full Cast](progress/364-cast-locations.md) | Six connected full-cast homes/workplaces as data. | ✅ Done | 2026-10-26 |
| 365 | [Village Map v2](progress/365-map-v2.md) | Six map areas with connected nav and preserved legacy assets. | ✅ Done | 2026-10-26 |
| 366 | [Objects for the Full Cast](progress/366-cast-objects.md) | Fifteen original trade props, composed content/use rules and mapped placement points. | ✅ Done | 2026-10-26 |
| 367 | [Villager: Pip](progress/367-villager-pip.md) | Pip profile, child-sized animated model, private seed hook reserved; model quality deferred. | Implemented; GPU check deferred | 2026-10-26 |
| 368 | [Villager: Bram](progress/368-villager-bram.md) | Bram blacksmith profile with forge habits, distinct tint/pitch; GPU check deferred. | Implemented; GPU check deferred | 2026-10-26 |
| 369 | [Villager: Hollis](progress/369-villager-hollis.md) | Hollis farmer profile and harvest habits; GPU behavior check deferred. | Implemented; GPU check deferred | 2026-10-26 |
| 370 | [Villager: Wren](progress/370-villager-wren.md) | Wren herbalist profile and gathering habits; GPU check deferred. | Implemented; GPU check deferred | 2026-10-26 |
| 371 | [Villager: Jory](progress/371-villager-jory.md) | Jory tavern-helper profile, errands and Elda family link; GPU check deferred. | Implemented; GPU check deferred | 2026-10-26 |
| 372 | [Villager: Old Cass](progress/372-villager-cass.md) | Old Cass gossip profile with campaign stories and daily news rounds; GPU check deferred. | Implemented; GPU check deferred | 2026-10-26 |
| 373 | [Villager: Lune](progress/373-villager-lune.md) | Lune peddler completes ten profiles, market/trade habits; GPU check deferred. | Implemented; GPU check deferred | 2026-10-26 |
| 374 | [Relationship Matrix](progress/374-relationship-matrix.md) | Directed notable relationships for ten villagers; neutral pairs and player strangers preserved. | ✅ Done | 2026-10-26 |
| 375 | [Relic Seed v2](progress/375-relic-seed-v2.md) | Expanded relic seed with eight facts, multiple witnesses and false beliefs; same culprit/solution. | ✅ Done | 2026-10-26 |
| 376 | [Peddler Arrival](progress/376-peddler-arrival.md) | Generic scheduled cast arrival, Lune off-map until Day2 08:00, optional saved presence. | ✅ Done | 2026-10-26 |
| 377 | [Switch to the Full Cast](progress/377-full-cast-switch.md) | Game/harness default to full cast; explicit starter option, recorded casts and exact offline replay. | ✅ Done | 2026-10-26 |
| 379 | [Title Screen](progress/379-title-scene.md) | Static title with New Game, checked-save Continue, Settings and desktop-only Quit. | ✅ Done | 2026-10-26 |
| 380 | [New Game](progress/380-new-game-flow.md) | Visible random/editable seed picker with checked fixed-mystery startup. | ✅ Done | 2026-10-26 |
| 381 | [Arrival Intro](progress/381-intro-text.md) | Skippable fixed-premise parchment intro once per fresh run, with paused simulation. | ✅ Done | 2026-10-26 |
| 382 | [Tutorial Hints](progress/382-tutorial-hints.md) | Optional contextual control hints with persisted shown IDs and remapped-key text. | ✅ Done | 2026-10-26 |
| 383 | [Player Sleeping](progress/383-player-sleep.md) | Checked inn rest with ordinary overnight NPC work. | ✅ Done | 2026-10-26 |
| 384 | [Day Card](progress/384-day-card.md) | Two-second morning cards at ordinary dawn. | ✅ Done | 2026-10-26 |
| 385 | [Quit to Title](progress/385-quit-to-title.md) | Confirm, optionally save, and terminate the run before title. | ✅ Done | 2026-10-26 |
| 386 | [Credits](progress/386-credits.md) | Coverage-checked source and font credits on title and pause. | ✅ Done | 2026-10-26 |

## In Progress

- Authorized phases23–31 implementation and media complete. External GPU quality evaluations remain deferred by author; no local inference authorized.
- Twitter wording request (2026-10-25): [18 unposted drafts refreshed](progress/twitter-copy-refresh.md) using the early posts as the style reference. Social checks pass; future drafts follow the updated voice rule.

## Next Up

| # | Spec |
|---|---|
| 387 | Skill: Hono Proxy Server |
| 388 | Proxy Server Scaffold |
| 389 | Choose the Cloud Provider |
| 390 | Proxy Chat Route |
| 391 | Proxy Streaming |

## Follow-ups

- **HUD (20):** the model dot's numbers (3 failed calls, 30 s quiet before a probe, 10 s probes while down, amber at 3 waiting calls or over 10 s average) are first choices and were checked against a real Ollama on and off (red 13 to 23 s after stopping, green 7 to 13 s after starting, in two runs), not tuned on a long run. The probe is a real model call (16 tokens) every 30 s of quiet, so it can briefly delay a villager's turn at the model; measure with the phase 28 performance work. The cloud brain (32) has no queue stats and would show as offline until it provides them. The dot is not in the production-build performance numbers yet.
- **UI foundation (19):** the overlay now has the full HUD (273–279) and inventory (280–285). No sounds on controls (29), and nothing sets the text scale or reduced motion except the preview page until the settings panel (26). `--ui-scale` is set from the window size, so a very small window (below 1280 × 720) gets the 0.85 floor and panels may not fit: phase 28 (performance and small screens) should look. The tooltip has no positioning engine (a fixed side of its wrapper). The mood icons (a rainbow star and a tear-streaked face) are stand-ins: game-icons.net has no plain smiley. Fonts are Latin subsets: add `latin-ext` before translating. The Preact 11 passive-effect cleanup arrives after the next paint: use `useLayoutEffect` for cleanup that must be immediate (see the `preact` skill). The app entry grew from 330.73 kB to 543.70 kB (147.59 kB gzip) with Preact, the inlined icons and frame SVGs; the phase 28 bundle review should include the icons (47 × 2 tones).
- **Villagers on screen (17):** with the browser's default `mock` brain villagers stay home all day (their routine activity at home, hidden indoors), so nothing walks unless the build uses Ollama (`VITE_BRAIN_PROVIDER=ollama`, `VITE_OLLAMA_MODEL`, `OLLAMA_ORIGINS`). At the default speed sim walks of 5–20 minutes over 20–50 m are fast (walk clip capped at 3×). The tavern and other indoor places have 2 anchors for 3 villagers (hidden at the door since 250, so it doesn't show). `sit` plays on bare ground (no seats). No fishing or sleeping clips in the pack. Frame cost of the villagers and bubble layer beside a running model is unmeasured (phase 28). Phase 18 now registers rendered objects with `interaction`.
- **Village scene (15):** Babylon 9.31's default meshopt decoder address returns 404; since 219 the game bundles the decoder (`useBundledMeshoptDecoder`, the `meshoptimizer` package). glTF Transform's `optimize` defaults delete the named nodes the game reads: use the prune-then-optimize recipe in the `gltf-scenes` skill (216 record). Blender 5.2.2 is installed (Homebrew); `npm run map:build` needs it on the PATH. The village's recolour is automatic: review it now that it is lit (220). The largest Babylon chunk is 665.59 KB (143.17 KB gzipped) in the completed 15b build (the build reports a chunk-size warning); lazy-loading them is a phase 28 option. The shadow map is cached for scenery and refreshed for the animated player (230); phase 242 will include villagers.
- **Babylon bootstrap (14):** the starter Kenney packs are about 1 unit to 2.5 m and use Kenney's colours: scale ×2.5 and recolour to the Meadow palette when making the `assets/art/` copies (218). Their models keep textures in a separate `colormap.png`; every model the game loads is packed with `gltf-transform copy` first. Mini Characters have no talk or wave animation (230 maps `interact-right` / `emote-yes` as future placeholders without playing emotes). The title state is now in the normal flow (31), with no simulation worker until a run is chosen. Frame cost on real hardware next to a running model is unmeasured: the browser checks so far ran on a software renderer. The loading bar fills per asset, not per byte (revisit at 219 for the village file).
- **Worker bridge (13):** phase 25 now restores checked saves and clears pending thinking with generation isolation; no silent-worker watchdog in the client yet; the browser uses the `mock` brain (health check only, so villagers fall back to routines) unless the build sets `VITE_BRAIN_PROVIDER=ollama` and `VITE_OLLAMA_MODEL` (Ollama then needs `OLLAMA_ORIGINS`). The game's rounds run conversations every game minute and background work every 10, so its call volume differs from the harness; measure once a real model runs in the browser.
- **Phase0 gate follow-up (2026-10-26):** code repairs verified in [the repair record](progress/phase0-gate-repairs.md). Both long quality batches are deferred by the author until the external GPU is available. No local model evaluations are authorized. Remaining phase30/31 implementation proceeds under that explicit direction; quality targets remain open.
- **The mystery on a real model: first signs (197 record).** The harness applies `STOLEN_RELIC` to every run and reports progress, nudges and the outcome. On `qwen2.5:1.5b`, Mara's secret leaked on day 1, from her own mouth, in the first real run; the 10-seed gate batch will say how often.
- `decision@6`, `turn@2` and `reply@2` (the persona note, 175) were bumped without a harness before/after run; add them to the `prompt-change` comparison.
- A timeline scene happens at the tick's time, not exactly at its `at`, so a long tick makes it late (177 record). The harness ticks every 10 minutes, so a scene is at most 9 minutes late.
- The stolen relic isn't marked final in the tracker yet, so its facts aren't protected; mark it once real-model runs show it plays.
- **Player conversations:** the harness sends player commands (scripted or typed). `reply@2` has run on a real model only in harness runs so far, never against a player deliberately trying to break the quoting.
- **Conversations:** the harness calls `runConversationStep` at every stop (every 10 game minutes, not every minute, so a conversation's lines are 10 minutes apart there). Whether a small model holds a sensible back-and-forth with `turn@2` is still to be read from real runs. `findEncounters` is still unused.
- **Claim checking runs on scripted answers only.** The stolen relic seed (174) now gives the village facts, so the prefilter has subjects to find once a run applies it. Whether a small model maps lines to the right fact ids is unknown; measure it with the harness (the run report's hallucination rate, 190).
- `runClaimChecks` runs inside `runBackgroundWork`, which the harness calls at every stop (the worker will too). In the first real run the claim check turned the player's own questions into rumours ("The newcomer said the relic is hidden under the loose stone…"); see the 197 record.
- Claim `confidence` is validated but not used. The 197 fix checks the line's words instead (`lineSupportsFact`); revisit confidence only if real-model runs still let bad matches through.
- `decision@4` and `@5` (and the new `claims@1`) were made without a harness before/after run; add them to the `prompt-change` comparison once the harness exists.
- **Nothing has run the minds against a real model.** `runMindStep` and the prompts are tested with scripted brains only. Whether a small model writes good decisions from `decision@3`, and whether most villagers sleep most of the night (109), need a real model and the harness (phase 12).
- `runMindStep` is called by the harness at every stop. The viewer could show thoughts (its event list collapses the new multi-line decision text).
- A world saved while a villager is `thinking` would load with them stuck as thinking. The save system (`25-save-load`) must clear `thinking` and `thinkingSince` on load.
- **Referee quality is unproven.** `npm run eval:referee` on `qwen2.5:1.5b` agreed with 16 of 22 cases (73%) and made 0 of 4 expected property changes (118 record). Try a 3–8B model and a `referee@2` prompt revision, comparing with the eval; the model also needs to actually fill in `propertyChanges` for the referee to be worth its cost.
- The referee judges the situation as it is when asked (what is here or carried now), not at the place a later step would reach, so a change to something at a place not yet reached is ignored and logged. Verdict steps are pre-checked before its property changes are applied (116 record).
- **Memory runs on scripted answers only.** Whether a small model asks useful reflection questions, reaches sensible beliefs, scores importance sensibly, or uses recalled memories in decisions is unknown. Check with a real model once the harness exists.
- The harness calls `runBackgroundWork` at every stop; the worker (13) must too. The harness runs without memory vectors (recall by recency and importance only), so relevance isn't in harness runs yet.
- Memory vectors (`createMemoryVectors`) are kept outside the world and are not in the call log. Saves (`25-save-load`) must save them beside the world, and an exact replay needs the same embedder.
- Three prompt changes were made without a harness before/after run (`decision@1` → `@3`, plus the new `importance@1`, `reflect-questions@1`, `reflect-insights@2`, `plan-day@2`). Do the `prompt-change` comparison once the harness exists.
- Mystery objects are marked by the `mystery` tag (relic, reliquary, chapel key). The mystery seed (174) should confirm or extend that list.
- The `helped` relationship rule exists but nothing reports help yet. (`lied` is now applied by `discoverLies`.)
- Only a per-villager daily referee limit exists; there is no village-wide cap. Referee calls run one villager at a time inside `runMindStep`, so a round with several odd plans takes several model calls in a row.
- Plan steps are a union of seven shapes (spec 093). If a real small model has trouble with that in structured output, flatten it (only `map-plan.ts` reads steps).
- Distance priority does not exist yet: every decision is asked at `far`.
- **Real Ollama (done 2026-10-11, see 092b):** `brain:ping` (078) and `embed:ping` (091) pass on `qwen2.5:1.5b` and `nomic-embed-text`. Still open: the 088 check (the first real decision is not the slowest call); the harness's `calls.jsonl` now has the numbers. Ollama stops by itself when a wrapped command ends; after a `kill -9`, run `npm run ollama:stop`.
- A server started by `with-ollama` already has `OLLAMA_KEEP_ALIVE=30m`. If you run `ollama serve` by hand for a long session, set it yourself: `/v1` requests can't set `keep_alive`, so the model unloads after the default 5 quiet minutes.
- When spec 093 adds the real decision schema, check that `toJsonSchema` converts it (077's check used a decision-shaped test schema).
- `src/brain/fake-ollama.ts` and `tools/brain/toy-mind.ts` are test and tool helpers added during this phase. The toy mind is replaced by `src/minds` in phase 05+.
- Nothing chooses a villager's actions yet: plans are set by hand (the viewer's queue checkbox, the demo, tests). The brain and minds phases will fill `NpcState.plan` from a model's decision.
- `NpcState.watchFor` is always empty. Something in the minds phase needs to decide who a villager watches for.
- Villagers don't yet eat, sleep, or look for rest on their own, so needs decay with no consequences until the minds phase gives them reasons to act.
- The dev viewer (`npm run viewer`): its first screen was looked at on 2026-10-11 through a headless-browser screenshot (used in the first article) and the layout is fine: the map, the villager panel, due-to-think, events, and invariants all show. Clicking through it (selecting a villager, using things, queueing plans) has still not been checked in a browser; say what looks wrong. `tools/viewer/` is temporary; the only hand edit left is Teleport, and the viewer is replaced by the game UI later.
- `src/sim/test-world.ts` builds the starter village for tests and is the only non-test sim file that imports `src/content`. The harness uses `tools/shared/starter-world.ts`, as the demo does.
- A villager who walks to a place still hears speech said there before they arrived (see 052b). The `arrived` event now exists (056), so this can be fixed: when a villager arrives, set their `heardUpTo` to the latest event number at that moment. Do it as a small spec before the minds phase.
- The 030 cottages were moved to match the cast (see the 030 and 039 records). If you want different travel times, they are plain numbers in `src/content/locations.ts`.
- `.gitignore` contains `.claude/`, which keeps the project skills in `.claude/skills/` out of git. Confirm whether that's intended (ignoring only `.claude/settings.local.json` would keep the skills tracked).

## Open Questions

- **2026-10-24 — Phase 22:** author authorized the whole dialogue phase on `feature/22-dialogue`, using the existing 1.5 m interaction range and deferring the phase 0 gate fixes. Author also approved a minimal rumor-detail panel for 297, a three-second closing delay, and holding the panel open until an offer is accepted or declined. Remaining implementation choices are delegated. Implemented; see phase 22 verification.

- **2026-10-23 — Phase 20:** resolved. 279 was paused for a missing reachability rule and busy threshold; the author told me to go ahead with my proposal (red after 3 unreachable calls in a row or a failed health probe, amber at 3 waiting calls or calls over 10 s, grey for the offline mock and while checking) and it is built. Save/Load/Settings/Quit, Talk and Journal remain stubs; inventory actions are implemented in phase 21.

- 249 / phase 22: resolved 2026-10-24. Author confirmed the existing 1.5 m interaction range for talking.
- 220o/220q: ui-context has no numeric whole-scene triangle budget or metres-per-sim-minute conversion. Report scene cost and per-edge distance/time for review; enforce catalog category budgets. Phase 28 will establish measured scene budgets.

- **How should Mara keep her secret (197)?** On `qwen2.5:1.5b` she often states where the relic is hidden on day 1–3, even while denying the rest. Options: a code guard that checks her line before it is said (the claim support check can tell when a line states one of her `will_lie` facts) and has her deflect unless a confession is earned (trust, being asked directly, a later day); a stronger secret block in the turn and reply prompts; a bigger model for villagers who hold secrets; or a mix. When should a confession be allowed?

- **UI art pack (262b): decided 2026-10-22.** Our own SVG frames, style "enamel and gem" (over a "lantern rim" and a recoloured Kenney pack), with game-icons.net icons recoloured to the palette, and Fredoka as the display face. Recorded in the 262, 262b and 262c records.


- **Talking to a busy villager (found by the harness, 197):** the player can only start a conversation with a villager who is free (`isFreeToTalk`, spec 165), so not while they are in a wait, a walk or another conversation. With a real model villagers are nearly always in a wait, and the scripted player's tries were refused 6 times out of 6 on the first real day. Should the player be able to interrupt a wait (as an arrival interrupts it for villagers), or should the talk wait until the villager is free? Until decided, the fixture just tries every 10 minutes.

- **Web model hosting:** web players can't be expected to run Ollama. The plan is a cloud proxy (`32-cloud-brain`). Which provider, and what cost per player-hour is acceptable?
- **Phase 0 dev model:** which 3–8B instruction model gives the best JSON reliability and latency on the dev machine? Decide with `bench:models` once it exists; until then pick one Qwen/Llama/Gemma/Mistral instruct model in Ollama and record it here. Current stand-in: `qwen2.5:1.5b` (986 MB, chosen for size; decisions unmeasured, referee eval 16/22).
- **Game title:** "Kithmoor" is the working title (renamed from "Hollowmere", which is used by many existing games). Check trademarks and Steam before the store page goes live.
- **Gift refusal:** should NPCs be able to refuse a `give`? (Currently automatic acceptance — spec `give`.)
- **Mind Inspector access:** always on, gated behind an in-game "read minds" item, or off in a hard mode?
- **Streaming format for replies:** resolved in phase 22: conservative leading-`say` JSON parsing for display, complete JSON validation before effects.
- **WebGPU:** Babylon.js is pinned at 9.31.0 (209) on WebGL 2. Try WebGPU later if frame time needs it. The navigation plugin V2 is newer than V1 (its worker variant was not supported at announcement); confirm its state at 221.
- **Blender MCP:** worth trying for blocking out the village (218), or build it by hand?
- **Future ideas (`future-ideas/`), decide before scheduling:** same backstory every run or seeded variants? Real-time or turn-based combat? Death = wake up in the village or reload? Is the village a safe zone? Can villagers be harmed? Which trainer conditions exactly?

## Architecture Decisions

- The simulation (`src/sim`) is pure and deterministic; rendering and UI never own game truth.
- NPC decisions return free-text intent plus proposed primitives in one call; code validates first and the LLM referee runs only for intents code can't map.
- A code-level fact layer grounds what NPCs may claim; invented claims become rumors, never clues.
- The simulation, minds, and brain run in a Web Worker in the browser; Babylon.js and Preact run on the main thread.
- **The game is 3D, rendered with Babylon.js (2026-10-18).** The author chose 3D over 2D pixel art after comparing the same village moment both ways, and Babylon.js over Three.js (a library, not an engine) and Godot (would mean rewriting or running beside the TypeScript sim). Babylon is a full engine written in TypeScript, so phases 00–13 plug in unchanged, and the Steam route stays Electron + steamworks.js. The village is built in Blender and exported as glTF with named nodes for zones, anchors, spawns and object points; walking uses a navmesh; the camera is a fixed high angle with zoom steps; the UI overlay keeps its palette but drops pixel art for smooth vector frames. Specs 207–257 were rewritten for it, with small changes in 259–272, 298, 320, 330, 355, 365–373, 405, 408, 412–414, 418, 450, 452 and 470.
- **The village is edited in our own map editor (2026-10-18, phase `15b-map-editor`).** The author wants to move, rotate, swap and add models without asking each time. The village becomes a layout file (placed models, ground, paths, water, scatter, markers) instead of one baked `.glb`; models are made by scripts in Blender (the art kit) or imported with their licence; the editor is a dev-only browser page on Babylon.js with the game's own look, writing to the repo through the Vite dev server. Chosen over Blender-only layout editing (no game look, no live map checks) and over a ready-made engine editor (own project format, or a new engine).
- All model access goes through one `Brain` interface over the OpenAI-compatible API, with a priority queue and JSONL call logs.
- **Starter 3D art is Kenney's, all CC0 (214, 2026-10-18):** Fantasy Town Kit 2.0, Nature Kit, Survival Kit and Mini Characters, one style, unmodified in `assets/third-party/` with licence files and `SOURCE.md`; credited in `assets/CREDITS.md`. Edited copies (scaled ×2.5, recoloured to the Meadow palette, textures packed with glTF Transform) go in `assets/art/` from 218.
- **Game client structure (211, 2026-10-18):** named states with `enter` / `exit` over one shared Babylon scene, a `GameContext` passed in (never globals), each state disposing what it made; the world state owns the sim client (`WorldServices`). Babylon is code-split (an entries-aware chunk group, glTF loaders registered on demand).

## Session Notes

- **2026-10-26 — phase31 complete:** specs379–386,340 files/2462 tests, typecheck/lint/build, native lifecycle/overnight checks, article43 and new124.20s videos verified. No old branches/assets/exports removed or rewritten. Model evaluations remain deferred by author; no local inference. [Record](progress/31-game-flow-verification.md).

- 2026-10-25: Article 38, T108–T109/R43/I30 drafted for phase 27. New readable scripted-villager safety/report videos recorded; separate real-model injection result remains 14/20 for both tone settings. Earlier media and posted drafts preserved.

- **2026-10-24 — Dialogue:** `reply@2` → `reply@3` adds leading `say`, carried items and gift acknowledgement; `quick-replies@1` is new. Same-seed 42, three-day mock before/after runs both made 302 calls with no fallbacks and ended at hash `0ac3ec6522bbb4`; the default fixture has no player dialogue, so this comparison checks NPC baseline regression, not reply quality. Separate real Ollama smoke confirmed streaming, gift context and suggestions. Browser checks cover the real UI/client/worker/sim with scripted replies. Article 32 and T97/R37/I21 drafts added locally, not published.

- 2026-10-24: Added two inventory video demos in the existing HUD/UI template, each in landscape and vertical. Real UI/simulation, scripted setup and targets, static village backdrop, no model calls. Local T95–T96/I19–I20 drafts. [Video verification](progress/inventory-videos.md). No game code or UI design changes, publication or commit.

- 2026-10-23: Phase 21 complete (280–285). Use targeting resolved under the author’s go-ahead. All 2,231 tests pass. Article 31 and T94/R36/I18 with inspected scripted-fixture screenshots are local drafts in ignored `socials/21-inventory/`; no publication or commit.

- 2026-10-23: Phase 20 finished. 279 (the model status dot) was paused for missing rules, then built with the author's go-ahead on my proposed thresholds; checked against a real Ollama (red 13 to 23 s after stopping it, green 7 to 13 s after starting it). Guide `guides/20-hud/`, article 30 (`socials/20-hud/30-a-dot-that-tells-the-truth.md`), T91–T93, R35, I16–I17 and four videos are local drafts. Nothing published or committed.

- 2026-10-22: Phase 19 (258–272) built on `feature/19-ui-foundation`. The author chose Fredoka, the "enamel and gem" frames and the game-icons.net icon set after seeing the options. Verification and the open sign-off: [phase 19 verification](progress/19-ui-foundation-verification.md). New local drafts: article 29 and T88–T90, R34, I14–I15 in `socials/19-ui-foundation/`, with two new videos (each landscape and vertical) made from a new template (`socials/video-source/render_ui.py`), not the 16–18 ones. Nothing published or committed.

- 2026-10-19: NPC speech readability fix on `feature/environment-detail`: pages increased to 5–12 real seconds; overlapping solo/conversation queues no longer replace or age covered speech; visible speakers finish their pages before fading indoors. Nearby presence still only overhears new speech; player dialogue remains phase 22. Guides and regression tests updated. Verified: 2,085 tests / 238 files (outside sandbox for local fake servers), typecheck, lint, build, formatting and social checks. Real-village/model renderer tests use scripted events with `NullEngine`; no browser or real-model dialogue check in this fix. The Ollama endpoint at `localhost:11434` was unreachable during the read-only check.

- 2026-10-19: Phase 17 (237–251) finished. Article 24 (`socials/17-npc-rendering/24-villagers-walk-where-the-sim-says.md`) and posts T78–T79, R29, I05 written as drafts. Browser checks ran on headless Brave (Metal) with `qwen2.5:1.5b` through Ollama, started for the check and stopped after. Later the same day: a 32-second video of the villagers with the real model (`socials/17-npc-rendering/videos/`, landscape and portrait, posts T81 and I07), from `capture_villagers.mjs` and `render_villagers.py`.

- 2026-10-18: Imported own-art batches B–D (82 catalog entries, 148 total), generated thumbnails, and upgraded matching placeholders in the current map (300 items). Markers, ground, paths and water preserved. Details: [art-batches-bcd](progress/art-batches-bcd.md). No branch change or push.

- 2026-10-18: Completed 220m–220r on the existing branch. Browser checks cover well-marker recreation/undo, graphical prefab updates across two copies, all help entries, all preset samples and isolated unsaved Play. Village unchanged. Added article 21 and posts T72/R26 as local drafts in ignored `socials/`; nothing published.

- **Phase 14 done (2026-10-18, 207–215):** Babylon.js 9.31.0, `src/game` (engine, config, graphics settings, states, asset manifest and loader, loading bar, dev Inspector on F8), four Kenney CC0 packs, the world state starting the sim worker; skills `babylonjs` and `asset-licensing`; guides `guides/14-babylon-bootstrap/`. Checked in a headless Chromium (Playwright, software WebGL) and the Babylon Sandbox. Article 20 (`socials/14-babylon-bootstrap/20-the-first-thing-on-screen-is-a-box.md`), posts T69–T71 and R25, pictures `render-scale.png` and `villager-walk-sandbox.png`.
- **The game goes 3D with Babylon.js (2026-10-18):** a comparison page of the same village moment in 2D pixel art and in 3D (made as a claude.ai artifact) helped the author choose 3D; then Babylon.js as the engine. Every context file and spec for phases 14–41 updated (folder `14-phaser-bootstrap` → `14-babylon-bootstrap`, renamed specs listed in the feature-spec index), `ui-context.md` rewritten for 3D (art direction, visual style, lighting, game view, radius rules), `art-sources-3d.md` expanded and made the main source list, `art-sources-2d.md` kept as an archive. Article 19 and posts T66–T68, R24.
- **Phase 13 done (2026-10-17, 198–206):** the sim in a Web Worker (`src/bridge`), the live-world `…On(ref)` minds steps, `npm run worker:page`; guides `guides/13-worker-bridge/`. Article 18 (`socials/13-worker-bridge/18-the-clock-doesnt-wait.md`), posts T63–T65 and R23, the diagram `the-clock-doesnt-wait.png` and the screenshot `worker-page.png`.
- **Look references and a more vibrant palette (2026-10-17):** two *Tiny Delivery* screenshots saved in `context/references/look/` (reference only, credited in its README). `ui-context.md` → Theme rewritten to be vibrant and sunlit: night-blue enamel panels with lantern-gold trim, butter parchment, saturated accents, plus a **Meadow** world palette (grass, path, wood, stone, water, flower ramps; warm light, cool blue shadows, never black). `ui-art-sources.md` renamed `art-sources-2d.md`; new `art-sources-3d.md` (the look broken down, Three.js and postprocessing, free CC0 models, Blender, references).

- **UI look raised before phase 19 (2026-10-17):** the author wants a finished game look, not a styled web page. `ui-context.md` gains a Visual Style section (sliced pixel frames from a UI pack, real icons, texture, small stepped motion, integer `--ui-scale`, no stock web look) and an art pipeline note (packs in `assets/third-party/`, edited copies in `assets/art/ui/`; Blender optional for item icons, never for frames). New specs 262b (pick the pack by comparing the same inventory panel built from each) and 262c (`frames.css`, 9-slice classes with a plain-border fallback); 259, 265–268, 271 and 272 now use the frames, and 272 ends with a sample screen the author signs off before the HUD.

- **Claim check fix for the phase 0 gate (2026-10-17):** `claims@1` → `claims@2` (questions are never claims; naming the same people is not enough; a denial doesn't state what it denies; three examples). New `src/minds/claims/support.ts`: questions are dropped before the prefilter (no call), and a matched fact stands only if a sentence of the line names everyone it is about plus one thing or place, and uses one of its cue words (new optional `Fact.cues`, set on every stolen-relic fact), denied only if the fact is a denial. On the logged claim calls of the first real-model runs, 464 fact matches become 11, none of them Mara's secret. The offline gate is unchanged (0 crashes, median leak day 3, 10/10 solved). The after run (3 seeds × 3 days on a desktop GPU, `runs/batch-2026-10-16-51ebee`) found one more leak ("The relic was indeed taken…, and I've been…"), fixed the same day by requiring the actors just before the cue word; see the 197 record.
- **Guide map: code graph and walkthroughs (2026-10-16, branch `feature/guide-map-code-graph`):** every guide in `npm run guides` now has four tabs: Visual, Guide text, **Code graph** (files, imports, functions and calls, built from the source by `tools/guide-map/code-graph.ts` with the TypeScript parser and served by the dev server as `virtual:code-graph`; folder view above 16 files; VS Code links) and **Walkthrough & quiz** (65 walkthroughs in `tools/guide-map/walkthroughs/`, each running one example on the real code, with 2–3 questions; `walkthroughs.test.ts` runs them all). Source links in guide text open in VS Code. Writing them found and fixed wrong claims in several examples by reading their real output (merging needs the exact same text; sleeping needs a running wait). The harness's file-reading code moved to `player-script-file.ts`, and its tables to `table.ts`, so the browser can use the pure parts. Rule added to `code-standards.md` (Guides), `AGENTS.md` and the `next-spec` skill. Then (2026-10-17) an **Animated** tab: each walkthrough played as the village map (from the worlds its steps return: real routes walked, bubbles, verdicts, scenes) beside the parts of the code (from the functions it names), in `anim-view.ts`. And a **Types & examples** tab (each exported type beside a real value from a two-day run, `samples.ts`, `types-view.ts`; the code graph now records types) and folding phases in the left-hand list.
- **Phase 12 built (2026-10-16, 184–196; 197 in progress):** the harness in `tools/sim-cli/` (`npm run sim`, `sim:ollama`, `sim:batch`, `sim:compare`; scripted and interactive players; replays checked by `hashWorld`), the `harness-eval` skill, guides in `guides/12-sim-harness/`. Fixed a memory-order bug a 30-day batch found (`rememberOverheard`). First real-model runs found that the claim check lets anyone who holds a fact "say" it by mentioning the topic, which leaks Mara's secret and solves the mystery on day 1 (open question). Article 17 (`socials/12-sim-harness/17-running-the-village-for-days.md`), posts T60–T62 and R22, card `card-a-confession-read-in.png`.
- **Socials reorganised and new media (2026-10-14):** `socials/` is now one folder per spec phase (`00-01-project-and-setup`, `02-03-world-model-and-actions`, `04-brain` … `10-player-in-sim`), each with its articles, `twitter.md`, `reddit.md`, `images/`, `videos/` and a `README.md` (specs, guides, progress records, and where each picture and video is used). Post numbers are unchanged and shared across folders; `post_links.py` writes the full posting order into `socials/README.md`, and `check_posts.py` walks every folder. Video source moved to `socials/video-source/`. New: three videos and three cards for phases 08–10 from real simulation output with scripted answers (`dump-phase-output.mts`), tweets T49–T51, R17–R19 switched to the videos, cover cards on articles 13–15 at the author's request. Making the phase 09 video found a bug in the 147 claim prefilter ("I owe…" was never checked); fixed, see the 147 record. `socials/` is in `.gitignore`, so none of this is in git.
- **Phase 11 done (2026-10-16):** specs 172–183 on branch `feature/11-mystery`. Article 16 (`socials/11-mystery/16-the-stolen-relic.md`), posts T55–T57 and R21, the card `card-the-relic-solved.png`, and the videos `the-stolen-relic.mp4` (41 s) and `three-ways-to-accuse.mp4` (27 s, T58–T59), all from a scripted playthrough (`dump-mystery-output.mts`). The guide map's visual village now runs the stolen relic, with a mystery panel (progress, timeline, director, accuse) for the four new guides.
- **Guide story and guide map (2026-10-15):** `context/guide-story.md` goes through every guide in reading order with what it adds, builds on, changes and leads to; `npm run guides` (`tools/guide-map/`) shows it as a timeline beside every guide and context file. `tools/guide-map/story.test.ts` fails if a guide file has no entry. Each guide also has a Visual tab: a basic village UI built up step by step (`scenes.ts`), running the real sim and minds with scripted answers (`lab.ts`, `stage.ts`). Rule added to `code-standards.md` (Guides), `AGENTS.md` and the `next-spec` skill; guide in `guides/dev-tools/guide-map.md`.
- **Village map videos (2026-10-15):** three videos drawn on a sketch of the village map from real simulation output with scripted answers (`socials/video-source/dump-village-output.mts` → `real-output-village.json`): `08-knowledge/videos/a-rumour-spreads.mp4` (31 s), `08-knowledge/videos/caught-in-a-lie.mp4` (29 s), `00-01-project-and-setup/videos/a-day-in-the-village.mp4` (54 s, 06:00–22:30, three conversations). New posts T52–T54 and R20. No code in `src/` changed.
- **Phase `10-player-in-sim` built in one pass (2026-10-14, 163–171):** player commands (`applyPlayerCommand`: the seven actions, `talk`, `accuse`), player conversations (`startPlayerConversation`, `playerSay`), the `reply@1` prompt and `replyToPlayer` at player priority with offers, player conversation memories (importance ≥ 6, two quotes, a floor on model scoring), the player as a listener, and the journal. New event `accused`, rejection `not_free`, world field `journal`; `KnowledgeSourceSchema` moved to `knowledge/source.ts`. Guides in `guides/10-player-in-sim/`. Medium article 15 written. No harness yet for the new prompt.
- **Phase `09-npc-conversations` built in one pass (2026-10-14, 153–162):** encounters, the 3-hour pair cooldown, conversations as world data (`conversations`, `conversationCooldowns`, `NpcState.inConversation`), a `say` to a free villager starting or joining one (`settleConversations`, called by `performAction` and `tick`), the `turn@1` prompt and `runConversationStep`, six ways to end (`finished`, `max_turns`, `left`, `interrupted`, plus `idle` and `no_reply`), one memory per participant from the new `conversation_ended` event, "On your mind" gossip, and overhearing. New events `conversation_started` and `conversation_ended`; `said` gained `conversationId`; memories gained `conversationId`. Guides in `guides/09-npc-conversations/`. Medium article 14 written. No harness yet for the new prompt.
- **Phase `08-knowledge` built in one pass (2026-10-14, 140–152):** facts (with `contradicts` and `witnessedBy`), the fact registry, the knowledge map, secrets, facts learned by witnessing (inside `recordObservations`), the known-facts block and grounding rule (`decision@4`), the claim schema built from candidates, the `claims@1` prompt with a keyword prefilter and `runClaimChecks` in the background work, claim judging (valid / hallucinated / lie / mistaken / unverified), rumors, fact transfer by speech, lies with the deny instruction (`decision@5`) and the −3 trust drop when the truth comes out, and `claim_checked` transcript lines with counts. New world fields: `facts`, `knowledge`, `secrets`, `rumors`, `lies`, `claimCounts`, `claimsCheckedUpTo`; new id prefix `rumor:`; new event `claim_checked`. Guides in `guides/08-knowledge/`. Medium article 13 written. No harness yet, so no before/after run for the prompt changes.
- **Phase `07-memory` built in one pass (2026-10-12, 120–139):** memory records and streams in the world, observations from events with merging, the importance heuristic, recency, memory vectors and relevance in the minds layer, retrieval and recall, the memory and relationship prompt blocks (`decision@3`), the 400 cap, nightly reflection (questions, insights, goals with pinned goals kept), model importance scoring, relationships with gift and reflection nudges, and the opinion of the player. New world fields: `memories`, `observedUpTo`, `reflections`, `relationships`; new villager fields `pinnedGoals`, `opinionOfPlayer`; profiles may give starting `relationships`; three objects tagged `mystery`. Guides in `guides/07-memory/`. Medium article 12 written.

- **Social posts started (2026-10-12):** `socials/` now holds the Medium articles (moved from the top-level `medium-articles/`), 37 numbered Twitter posts (`socials/twitter/posts.md`, T02 to T38, with hashtags, media and alt text), 15 numbered Reddit posts (`socials/reddit/posts.md`, R02 to R16), 10 picture cards in `socials/images/` and 9 short videos with music and sound effects in `socials/videos/` (made by `socials/videos/source/make_videos.py` and `audiolib.py` from boxes, text, real simulation output and synthesised sound). Each row of the post tables has an `Open` column with a link to the post's text and a link that opens the site's new-post page with the text filled in (`socials/post_links.py`). T01 and R01 were posted by the author before. The rules for keeping them going are in `context/social-posts.md`, and `python3 socials/check_posts.py` checks them. Nothing is posted yet except T01 and R01; the author marks each post in its table.
- **Medium articles started (2026-10-11):** `socials/medium-articles/` now has an index and the first eleven articles (draft), covering everything built up to the end of `06-referee`, with 11 images in `socials/medium-articles/images/` (a real viewer screenshot, a card of real demo output, a chart of the real referee eval run, and diagrams, with their SVG sources). The rules (one important step = one new article; written articles are never reworked for new material) are in `context/medium-articles.md`, `context/AGENTS.md`, and `context/ai-workflow-rules.md`. The articles are drafts for the author to edit and publish; check Medium's rules about AI-assisted writing first.
- Phase `05-npc-decisions` built in one pass (093–111): the decision schema, the prompt blocks and builder (`decision@1`), name resolution, plan mapping and pre-check, `decide` / `applyDecision` / the fallback, the mind loop, the thinking state, routines, sleep, the repeat guard, and readable decision transcripts. Guides are in `guides/05-npc-decisions/`. Sim changes: new villager fields (`goals`, `recentIntents`, `thinking`, `thinkingSince`, `fallbacks`), two events, `routine` on profiles, `aliases` on places and objects, the perception labels ("People here", "Things here"), and `dueThinkers` skipping thinkers.
- Phase `04-brain` built in one pass (071–092): the `Brain` contract, mock/Ollama/replay adapters, one retry, timeouts, a priority queue with stats, call logs (memory and JSONL), the factory, health check and warm-up, token budgeting, and embeddings with a cache. Guides are in `guides/04-brain/`. New scripts: `npm run brain:ping`, `npm run embed:ping`. New shared helper: `src/shared/hash.ts`.
- Added `guides/`: plain-language explanations of how the finished code works (an overview, 12 topic guides for `02-world-model`, and `dev-tools/` guides for the viewer and the demo). Keeping them current is now a rule in `code-standards.md` ("Guides"), `ai-workflow-rules.md`, `AGENTS.md`, and the `next-spec` skill.
- Added a "Time and Space Complexity" section to `code-standards.md` (lowest complexity that stays correct, deterministic, and readable; state complexity in doc comments for non-O(1) functions). Existing code audited: all already at the lower bound; complexity comments added to `buildLocationGraph` and `timeOfDay`.
- Added 25 unscheduled future-idea specs (`feature-specs/future-ideas/F01–F25`): amnesia/identity storyline in a second village, magic world with monsters, forest/lake/river regions, code-driven combat, trainers and progression.
- Context files written from `Game Plan.md`: project overview, architecture, UI context, code standards, workflow rules, and the feature specs (index at `context/feature-specs/README.md`).
- Progress notes split out of this file: each finished spec now has its own file in `context/progress/`, and this file keeps only tables and short lists.
- Added a skills phase `01-agent-skills` (016–024: skills README, existing skills, and 7 tooling skills) plus 23 more "Skill:" specs, each placed first in the phase that first uses its tech. That makes 30 skill specs in total, each with verified doc links. Everything from the old 016 onward was renumbered: old 016–439 → new 027–471, and phase folders 01–40 → 02–41. The five existing skills, AGENTS.md, ai-workflow-rules.md, and this tracker were updated to the new numbers. The phase 0 gate is now spec 197 (`12-sim-harness/197-phase0-gate.md`); the worker bridge phase is now `13-worker-bridge`.
- Added root `CLAUDE.md` containing only `@context/AGENTS.md`, so every Claude Code session loads the context instructions automatically. Edit `context/AGENTS.md`, not `CLAUDE.md`.
- 001–003 were changed from manual setup to "scaffold with create-vite, then adjust", and each got a `## Progress` checklist. The target moves from ES2022 to ES2023 to match the scaffold.
- 008 now also covers extending `tsconfig.json` `include` beyond `src` (the scaffold only includes `src`).

- **Phase 15 complete (2026-10-18, 221–228):** checked navigation and places, following camera, wind/water and clock lighting. Full check: 221 files / 2,019 tests. Article 22, posts T73–T75/R27/I01–I03, three Instagram videos and two Twitter videos in local ignored `socials/15-maps/`. No commits or publishing.

- **Phase 16 complete (2026-10-19):** 229–236, all 2,037 tests plus lint/typecheck/build, GPU keyboard/focus/animation/interaction checks. Article 23 and T76–T77, R28, I04 drafts in ignored `socials/16-player-movement/`, with inspected landscape and portrait gameplay captures, original audio and reproducible source. No publication, commit or push.

- **Environment detail pass (2026-10-19):** on `feature/environment-detail`, added local CC0 2K/4K grass/soil/stone maps, paint-weighted PBR detail, denser curved grass, river normal/foam/shore detail, road/bank stones and outer hills. Typecheck/lint/build and all 2,079 tests pass (four workers), all three WebGL presets checked. [Research and verification](environment-detail.md). Article 25 and T80/R30/I06 drafts in ignored `socials/15-maps/`. No publication or commit, prior work preserved. Phase 18 remains next.
- **Environment in the editor (2026-10-19):** the viewport now uses the shared textured terrain, grass, water, pebbles and hills. Brush/feature previews reuse textures, decoration refreshes after 180 ms, committed changes and undo/redo refresh immediately. Browser checks verify all presets, picking and stable resource counts after repeated edits. No map saved during verification. See [environment detail](environment-detail.md).

- **Reference humans (2026-10-20):** four supplied references renamed and hash-checked, four distinct clothed Blender models with 53-bone rigs, four clips, packed original maps and compressed GLBs. Player/Tom use the cloak/workwear models. [Results and limits](reference-human-characters.md). Article 26 and T82/R31/I08 local drafts. Typecheck/lint/build and export/browser checks pass; final suite in the [progress record](progress/reference-human-characters.md). No staging, commit or publishing.

- **Four-human village videos (2026-10-20):** `npm run render` now shows all four reference humans together with staged navmesh walks, poses and close orbit views. New 30-second landscape/portrait H.264/AAC videos and article 27/T83/R32/I09 drafts. All 26 earlier MP4s hash-checked unchanged. Typecheck/lint/build, 16 relevant tests and browser/video checks pass. [Verification](progress/reference-human-videos.md). No publication or commit.

- **Phase 18 complete (2026-10-21):** 252–257, original props, property effects, held items, generated icons and hover. [Verification](progress/18-object-rendering-verification.md). Article 28 and T84/R33/I10 are local drafts in ignored `socials/18-object-rendering/`; nothing published or committed.

- **Open design question (305):** What grants the read-minds item, which villagers can it inspect, and what cost or duration should it have? `item` access remains locked until scheduled item implementation.

- **Phase 23 (2026-10-24):** Mind Inspector specs 298–305, article 33, T100/R38/I24 local drafts and landscape/vertical videos. Social images skipped at author request. Socials are gitignored.

- **Live 3D demos (2026-10-24, author request):** added a development page using the real renderer/worker/navmesh and scripted brains. New inspector and dialogue captures retain worker events and sampled movement. Earlier media preserved. Raised thought clouds after live speech overlap. Article 34 and T101/R39/I25 drafts, no images generated or publishing. Journal 308 resumes after this update.

- **Prompt privacy (311):** quick-replies@1 → @2 removes private journal notes. Same-seed three-day mock comparison unchanged: 302 calls, no fallbacks/stalls, hash 0da69ff2bcb291. Focused prompt snapshot/test confirms exclusion; headless harness does not generate quick replies.

- **Readable live captures (2026-10-24):** author approved about-minute videos, normal speed and longer reading pauses, leaving existing exports untouched. Inspector padding increased and checked on all tabs at scales 1/1.5. Relaxed scripted demo sends Mara to chapel separately. Phase 24 final regression: 271 files, 2,272 tests pass, typecheck/lint/build pass. Article 35 and T102–T103/R40/I26–I27 added as local drafts. Details: `context/progress/phase24-verification.md`.

- **Twitter voice (2026-10-25):** refreshed 18 unposted drafts against the early posts, retaining posted text, statuses and media. Future posts use distinct concrete stories instead of stock renderer/AI-assistance endings. [Verification](progress/twitter-copy-refresh.md).

- **Phase 25 (2026-10-25):** 315–325 complete, 2,302 tests plus type/lint/build pass. Article 36 and T104–T105/R41/I28 drafts with 60.37-second landscape/portrait videos, no images or uploads. [Verification](progress/25-save-load-verification.md).

- **Ongoing authority (2026-10-25):** the author reiterated completion through phase 31 without stopping between phases. Later feedback extends the same task. Routine implementation choices, local phase commits and successor branches remain authorized; preserve existing branches/history and media, skip social image generation, create readable videos and varied social copy.

- **Phase 26 (2026-10-25):** 326–333 complete with 2,324 implementation tests, 152 guide checks, 5 type-example checks and type/lint/build passing. Article 37/T106–T107/R42/I29 with landscape/portrait videos. Live browser controls verified, temporary Ollama stopped, no uploads. [Verification](progress/26-settings-verification.md).

- **2026-10-26 — Phase29:** audio complete,313 files/2410 tests plus typecheck/lint/build and native audio checks. Article40,T112–T113,R45,I32 and new70.87-second videos use actual licensed game audio. No uploads/pushes. See [verification](progress/29-audio-verification.md). Required deferred gate fixes follow before phase30.

## Active gate repair decisions (2026-10-26)

The author explicitly deferred all local model evaluations until the RTX5090 endpoint becomes available and instructed continuation of other work. The interrupted local baseline is retained at runs/2026-10-25-42-2380e6 (Day1 07:10,9 calls), not a completed comparison. No further local-model runs are authorized. Both the phase0 and full-cast10×30 quality batches remain pending GPU availability; this deferral permits the remaining phase30/31 implementation.

Stationary waits can be interrupted by a player conversation, including waking someone in the same named place. Movement, thinking and existing conversations remain protected. NPC-to-NPC encounter eligibility stays unchanged.

A will_lie secret uses a code speech guard. Confession is permitted only in a direct player question on or after day3, with neutral-or-better trust and two already-held nonsecret required clues. Spontaneous decisions, planned speech and NPC turns keep the secret. The guard uses the existing lexical fact-support checker and retains its paraphrase limits; model evaluation is pending.

Retained seed1 evidence includes57 Elda/player conversations and270 Elda lines despite missing her clue, so busy eligibility alone does not establish a complete fix. Known-fact retention and explicit grounded question handling will be addressed separately in the reply prompt, with versioned snapshots and mock comparisons. No model-quality improvement will be claimed before the deferred evaluation.

- **2026-10-26 — Gate code repairs:**315 files/2416 tests, typecheck/lint/build and exact mock replay pass. Article41,T114–T115,R46 record retained Elda evidence and deferred quality checks. See [repair record](progress/phase0-gate-repairs.md). Next:364 on feature/30-full-cast.

- 2026-10-26: Phase30 implementation and media verified. Article42,T116–T117,R47,I33; two80.57s normal-speed live videos, no generated images. Spec378 real-model evaluation remains deferred by author. [Verification](progress/30-full-cast-verification.md).
