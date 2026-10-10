# Progress Tracker

Update this file whenever the current phase, active feature, or implementation state changes.

**How to record a finished spec:** write `context/progress/<spec file name>.md` (what was done, how it was verified, notes), then add a row to **Completed** and refresh **Next Up**. Keep details in the progress file, not here.

## Current Phase

- **Phase 0 — Headless Simulation** (`00-project-setup` through `12-sim-harness`, specs 001–197).
- **Feature:** `02-world-model` is complete. `03-actions` (053–070, plus the 056b, 061b, and 070b additions) is complete. Next is `04-brain`, starting at 071.
- **Goal:** build the headless village simulation and terminal harness, then pass the phase 0 gate (`12-sim-harness/197-phase0-gate.md`) before any Phaser work begins.

## Completed

| # | Spec | What it does | Status | Date |
|---|------|--------------|--------|------|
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

## In Progress

- None.

## Next Up

| # | Spec | What it does | Status |
|---|------|--------------|--------|
| 071 | [Skill: Ollama](feature-specs/04-brain/071-skill-ollama.md) | Create the `ollama` Claude Code skill so every session runs and debugs the local dev model correctly. | ⏳ Next |
| 072 | [Skill: OpenAI-Compatible API](feature-specs/04-brain/072-skill-openai-compatible-api.md) | Create the `openai-compatible-api` Claude Code skill so every session talks to every model backend through one client. | ⬜ Not started |
| 073 | [Skill: Structured Output from Small Models](feature-specs/04-brain/073-skill-structured-output.md) | Create the `structured-output` Claude Code skill so every session gets reliable JSON from 3–8B models. | ⬜ Not started |
| 074 | [Brain Interface](feature-specs/04-brain/074-brain-types.md) | The single contract all model calls go through. | ⬜ Not started |
| 075 | [Mock Brain](feature-specs/04-brain/075-mock-brain.md) | A deterministic brain for tests. | ⬜ Not started |

## Follow-ups

- Nothing chooses a villager's actions yet: plans are set by hand (the viewer's queue checkbox, the demo, tests). The brain and minds phases will fill `NpcState.plan` from a model's decision.
- `NpcState.watchFor` is always empty. Something in the minds phase needs to decide who a villager watches for.
- Villagers don't yet eat, sleep, or look for rest on their own, so needs decay with no consequences until the minds phase gives them reasons to act.
- The dev viewer (`npm run viewer`) has not been looked at in a browser by me; check the layout and CSS and say what looks wrong. `tools/viewer/` is temporary; the only hand edit left is Teleport, and the viewer is replaced by the game UI later.
- `src/sim/test-world.ts` builds the starter village for tests and is the only non-test sim file that imports `src/content`. The harness (`12-sim-harness`) should use `tools/shared/starter-world.ts`, which the demo already uses.
- A villager who walks to a place still hears speech said there before they arrived (see 052b). The `arrived` event now exists (056), so this can be fixed: when a villager arrives, set their `heardUpTo` to the latest event number at that moment. Do it as a small spec before the minds phase.
- The 030 cottages were moved to match the cast (see the 030 and 039 records). If you want different travel times, they are plain numbers in `src/content/locations.ts`.
- `npm run sim` does not load `.env` (tsx doesn't read it automatically). When the harness starts reading env (`12-sim-harness`), use Node's `--env-file-if-exists=.env` or similar.
- `.gitignore` contains `.claude/`, which keeps the project skills in `.claude/skills/` out of git. Confirm whether that's intended (ignoring only `.claude/settings.local.json` would keep the skills tracked).

## Open Questions

- **Web model hosting:** web players can't be expected to run Ollama. The plan is a cloud proxy (`32-cloud-brain`). Which provider, and what cost per player-hour is acceptable?
- **Phase 0 dev model:** which 3–8B instruction model gives the best JSON reliability and latency on the dev machine? Decide with `bench:models` once it exists; until then pick one Qwen/Llama/Gemma/Mistral instruct model in Ollama and record it here.
- **Game title:** "Kithmoor" is the working title (renamed from "Hollowmere", which is used by many existing games). Check trademarks and Steam before the store page goes live.
- **Gift refusal:** should NPCs be able to refuse a `give`? (Currently automatic acceptance — spec `give`.)
- **Mind Inspector access:** always on, gated behind an in-game "read minds" item, or off in a hard mode?
- **Streaming format for replies:** partial-JSON parsing vs a two-part output (decided in the `reply-streaming` spec).
- **Phaser version:** confirm Phaser 4 is stable enough at setup time; fall back to Phaser 3 if not and record it here.
- **Future ideas (`future-ideas/`), decide before scheduling:** same backstory every run or seeded variants? Real-time or turn-based combat? Death = wake up in the village or reload? Is the village a safe zone? Can villagers be harmed? Which trainer conditions exactly?

## Architecture Decisions

- The simulation (`src/sim`) is pure and deterministic; rendering and UI never own game truth.
- NPC decisions return free-text intent plus proposed primitives in one call; code validates first and the LLM referee runs only for intents code can't map.
- A code-level fact layer grounds what NPCs may claim; invented claims become rumors, never clues.
- The simulation, minds, and brain run in a Web Worker in the browser; Phaser and Preact run on the main thread.
- All model access goes through one `Brain` interface over the OpenAI-compatible API, with a priority queue and JSONL call logs.

## Session Notes

- Added `context/guides/`: plain-language explanations of how the finished code works (an overview, 12 topic guides for `02-world-model`, and `dev-tools/` guides for the viewer and the demo). Keeping them current is now a rule in `code-standards.md` ("Guides"), `ai-workflow-rules.md`, `AGENTS.md`, and the `next-spec` skill.
- Added a "Time and Space Complexity" section to `code-standards.md` (lowest complexity that stays correct, deterministic, and readable; state complexity in doc comments for non-O(1) functions). Existing code audited: all already at the lower bound; complexity comments added to `buildLocationGraph` and `timeOfDay`.
- Added 25 unscheduled future-idea specs (`feature-specs/future-ideas/F01–F25`): amnesia/identity storyline in a second village, magic world with monsters, forest/lake/river regions, code-driven combat, trainers and progression.
- Context files written from `Game Plan.md`: project overview, architecture, UI context, code standards, workflow rules, and the feature specs (index at `context/feature-specs/README.md`).
- Progress notes split out of this file: each finished spec now has its own file in `context/progress/`, and this file keeps only tables and short lists.
- Added a skills phase `01-agent-skills` (016–024: skills README, existing skills, and 7 tooling skills) plus 23 more "Skill:" specs, each placed first in the phase that first uses its tech. That makes 30 skill specs in total, each with verified doc links. Everything from the old 016 onward was renumbered: old 016–439 → new 027–471, and phase folders 01–40 → 02–41. The five existing skills, AGENTS.md, ai-workflow-rules.md, and this tracker were updated to the new numbers. The phase 0 gate is now spec 197 (`12-sim-harness/197-phase0-gate.md`); the worker bridge phase is now `13-worker-bridge`.
- Added root `CLAUDE.md` containing only `@context/AGENTS.md`, so every Claude Code session loads the context instructions automatically. Edit `context/AGENTS.md`, not `CLAUDE.md`.
- 001–003 were changed from manual setup to "scaffold with create-vite, then adjust", and each got a `## Progress` checklist. The target moves from ES2022 to ES2023 to match the scaffold.
- 008 now also covers extending `tsconfig.json` `include` beyond `src` (the scaffold only includes `src`).
