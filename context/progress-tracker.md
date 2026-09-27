# Progress Tracker

Update this file whenever the current phase, active feature, or implementation state changes.

**How to record a finished spec:** write `context/progress/<spec file name>.md` (what was done, how it was verified, notes), then add a row to **Completed** and refresh **Next Up**. Keep details in the progress file, not here.

## Current Phase

- **Phase 0 — Headless Simulation** (`00-project-setup` through `12-sim-harness`, specs 001–197).
- **Feature:** `02-world-model` (025–052). 025–029 done.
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

## In Progress

- None.

## Next Up

| # | Spec | What it does | Status |
|---|------|--------------|--------|
| 030 | [Starter Village Locations](feature-specs/02-world-model/030-starter-locations.md) | The phase 0 village locations as data. | ⏳ Next |
| 031 | [Location Pathfinding](feature-specs/02-world-model/031-location-pathing.md) | Shortest route between two places on the graph. | ⬜ Not started |
| 032 | [Property Vocabulary](feature-specs/02-world-model/032-property-vocabulary.md) | The closed list of properties objects can have; the referee may only use these. | ⬜ Not started |
| 033 | [World Object Type](feature-specs/02-world-model/033-object-type.md) | Things in the world, described by tags and properties instead of scripted interactions. | ⬜ Not started |
| 034 | [Object Placement](feature-specs/02-world-model/034-object-placement.md) | Where each object is: at a location, held by an actor, or inside a container. | ⬜ Not started |

## Follow-ups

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

- Added a "Time and Space Complexity" section to `code-standards.md` (lowest complexity that stays correct, deterministic, and readable; state complexity in doc comments for non-O(1) functions). Existing code audited: all already at the lower bound; complexity comments added to `buildLocationGraph` and `timeOfDay`.
- Added 25 unscheduled future-idea specs (`feature-specs/future-ideas/F01–F25`): amnesia/identity storyline in a second village, magic world with monsters, forest/lake/river regions, code-driven combat, trainers and progression.
- Context files written from `Game Plan.md`: project overview, architecture, UI context, code standards, workflow rules, and the feature specs (index at `context/feature-specs/README.md`).
- Progress notes split out of this file: each finished spec now has its own file in `context/progress/`, and this file keeps only tables and short lists.
- Added a skills phase `01-agent-skills` (016–024: skills README, existing skills, and 7 tooling skills) plus 23 more "Skill:" specs, each placed first in the phase that first uses its tech. That makes 30 skill specs in total, each with verified doc links. Everything from the old 016 onward was renumbered: old 016–439 → new 027–471, and phase folders 01–40 → 02–41. The five existing skills, AGENTS.md, ai-workflow-rules.md, and this tracker were updated to the new numbers. The phase 0 gate is now spec 197 (`12-sim-harness/197-phase0-gate.md`); the worker bridge phase is now `13-worker-bridge`.
- Added root `CLAUDE.md` containing only `@context/AGENTS.md`, so every Claude Code session loads the context instructions automatically. Edit `context/AGENTS.md`, not `CLAUDE.md`.
- 001–003 were changed from manual setup to "scaffold with create-vite, then adjust", and each got a `## Progress` checklist. The target moves from ES2022 to ES2023 to match the scaffold.
- 008 now also covers extending `tsconfig.json` `include` beyond `src` (the scaffold only includes `src`).
