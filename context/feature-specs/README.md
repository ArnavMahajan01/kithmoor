# Feature Specs Index

Implement specs in number order, one at a time. Each folder is a phase. Numbers are global so order is never ambiguous.

- Phases 00–12 are the headless simulation (phase 0). Do not start `13-worker-bridge` until spec 197 (`12-sim-harness/197-phase0-gate.md`) passes, or is accepted as passed with known issues (it was, on 2026-10-17; see the progress tracker's Follow-ups).
- Claude Code skills: `01-agent-skills` holds the tooling skills for phase 0. Skills for later tech are the first spec(s) of the phase that first uses that tech (titles start with "Skill:").

## 00-project-setup — Project Setup (001–015)

Tooling, folder skeleton, and shared helpers. No game behavior.

| # | Spec |
|---|---|
| 001 | [Initialize the Repository](00-project-setup/001-init-repo.md) |
| 002 | [TypeScript Strict Config](00-project-setup/002-typescript-config.md) |
| 003 | [Vite Dev Server](00-project-setup/003-vite-setup.md) |
| 004 | [ESLint](00-project-setup/004-eslint-config.md) |
| 005 | [Prettier](00-project-setup/005-prettier-config.md) |
| 006 | [Vitest](00-project-setup/006-vitest-setup.md) |
| 007 | [Source Folder Skeleton](00-project-setup/007-folder-skeleton.md) |
| 008 | [Path Aliases](00-project-setup/008-path-aliases.md) |
| 009 | [Env Config Loader](00-project-setup/009-env-config.md) |
| 010 | [Logger Utility](00-project-setup/010-logger.md) |
| 011 | [Seeded RNG](00-project-setup/011-seeded-rng.md) |
| 012 | [Stable ID Helpers](00-project-setup/012-id-helpers.md) |
| 013 | [Result Type](00-project-setup/013-result-type.md) |
| 014 | [Script Conventions](00-project-setup/014-npm-scripts.md) |
| 015 | [Import Boundary Lint Rules](00-project-setup/015-boundary-lint.md) |

## 01-agent-skills — Agent Skills (016–024)

Claude Code skills for the tools used in phase 0. Skills for later tech (Babylon.js, glTF scenes, Preact, Electron, …) are the first spec of the phase that first uses that tech.

| # | Spec |
|---|---|
| 016 | [Skills Conventions and Index](01-agent-skills/016-skills-readme.md) |
| 017 | [Existing Project Skills](01-agent-skills/017-existing-project-skills.md) |
| 018 | [Skill: TypeScript](01-agent-skills/018-skill-typescript.md) |
| 019 | [Skill: Vite](01-agent-skills/019-skill-vite.md) |
| 020 | [Skill: Vitest](01-agent-skills/020-skill-vitest.md) |
| 021 | [Skill: ESLint and Prettier](01-agent-skills/021-skill-lint-format.md) |
| 022 | [Skill: Zod](01-agent-skills/022-skill-zod.md) |
| 023 | [Skill: Deterministic Simulation](01-agent-skills/023-skill-deterministic-sim.md) |
| 024 | [Skill: Node CLI Tools](01-agent-skills/024-skill-node-cli.md) |

## 02-world-model — World Model (025–052)

Pure simulation data: time, places, objects, actors, events, perception.

| # | Spec |
|---|---|
| 025 | [Game Clock Type](02-world-model/025-clock-type.md) |
| 026 | [Advance the Clock](02-world-model/026-clock-advance.md) |
| 027 | [Time-of-Day Phases](02-world-model/027-time-of-day.md) |
| 028 | [Location Type](02-world-model/028-location-type.md) |
| 029 | [Location Graph](02-world-model/029-location-graph.md) |
| 030 | [Starter Village Locations](02-world-model/030-starter-locations.md) |
| 031 | [Location Pathfinding](02-world-model/031-location-pathing.md) |
| 032 | [Property Vocabulary](02-world-model/032-property-vocabulary.md) |
| 033 | [World Object Type](02-world-model/033-object-type.md) |
| 034 | [Object Placement](02-world-model/034-object-placement.md) |
| 035 | [Container Objects](02-world-model/035-container-objects.md) |
| 036 | [Starter Objects](02-world-model/036-starter-objects.md) |
| 037 | [Actor Base Type](02-world-model/037-actor-base.md) |
| 038 | [NPC Profile Type](02-world-model/038-npc-profile-type.md) |
| 039 | [Three Starter Villagers](02-world-model/039-starter-npcs.md) |
| 040 | [NPC Runtime State](02-world-model/040-npc-runtime-state.md) |
| 041 | [Inventory Helpers](02-world-model/041-inventory-helpers.md) |
| 042 | [World State Aggregate](02-world-model/042-world-state.md) |
| 043 | [Create World from Content](02-world-model/043-world-create.md) |
| 044 | [World Snapshot](02-world-model/044-world-snapshot.md) |
| 045 | [World Event Type](02-world-model/045-event-type.md) |
| 046 | [Event Log](02-world-model/046-event-log.md) |
| 047 | [Perception: What an Actor Sees](02-world-model/047-perception-visible.md) |
| 048 | [Perception: What an Actor Heard](02-world-model/048-perception-heard.md) |
| 049 | [Perception to Text](02-world-model/049-perception-text.md) |
| 050 | [World Invariant Checker](02-world-model/050-world-invariants.md) |
| 051 | [Tick Scheduler](02-world-model/051-tick-scheduler.md) |
| 052 | [Next Think Time](02-world-model/052-think-schedule.md) |
| 052b | [Heard Cursor](02-world-model/052b-heard-cursor.md) |
| 052c | [Demo Script](02-world-model/052c-demo-script.md) |
| 052d | [Dev Viewer: Map and Clock](02-world-model/052d-viewer-map.md) |
| 052e | [Dev Viewer: Inspector and Controls](02-world-model/052e-viewer-inspector.md) |

## 03-actions — Action Primitives (053–070)

The physics of the world: move, pick up, drop, give, say, use, wait.

| # | Spec |
|---|---|
| 053 | [Action Primitive Types](03-actions/053-action-types.md) |
| 054 | [Rejection Reasons](03-actions/054-rejection-type.md) |
| 055 | [Move-To Precondition](03-actions/055-move-to-check.md) |
| 056 | [Move-To Execution](03-actions/056-move-to-exec.md) |
| 056b | [Viewer: Walk To](03-actions/056b-viewer-walk.md) |
| 057 | [Pick Up](03-actions/057-pick-up.md) |
| 058 | [Drop](03-actions/058-drop.md) |
| 059 | [Give](03-actions/059-give.md) |
| 060 | [Say](03-actions/060-say.md) |
| 061 | [Wait](03-actions/061-wait.md) |
| 061b | [Viewer: Handling, Speaking, and Waiting](03-actions/061b-viewer-actions.md) |
| 062 | [Use Rule Type](03-actions/062-use-rule-type.md) |
| 063 | [Use Rule Matching](03-actions/063-use-rule-match.md) |
| 064 | [Use Execution](03-actions/064-use-exec.md) |
| 065 | [Starter Use Rules](03-actions/065-starter-use-rules.md) |
| 066 | [Action Executor](03-actions/066-action-executor.md) |
| 067 | [Plan Queue](03-actions/067-plan-queue.md) |
| 068 | [Plan Interruption](03-actions/068-plan-interrupt.md) |
| 069 | [Events to Text](03-actions/069-action-events-text.md) |
| 070 | [Needs Decay](03-actions/070-need-decay.md) |
| 070b | [Viewer: Use, Plans, and Readable Events](03-actions/070b-viewer-use-and-plans.md) |

## 04-brain — Brain: Model Access (071–092)

One interface for every model backend, with validation, queueing, and logging.

| # | Spec |
|---|---|
| 071 | [Skill: Ollama](04-brain/071-skill-ollama.md) |
| 072 | [Skill: OpenAI-Compatible API](04-brain/072-skill-openai-compatible-api.md) |
| 073 | [Skill: Structured Output from Small Models](04-brain/073-skill-structured-output.md) |
| 074 | [Brain Interface](04-brain/074-brain-types.md) |
| 075 | [Mock Brain](04-brain/075-mock-brain.md) |
| 076 | [OpenAI-Compatible Client](04-brain/076-openai-client.md) |
| 077 | [Zod to JSON Schema](04-brain/077-schema-to-json.md) |
| 078 | [Ollama Adapter](04-brain/078-ollama-adapter.md) |
| 079 | [Parse and Validate Output](04-brain/079-parse-validate.md) |
| 080 | [One Retry on Invalid Output](04-brain/080-retry-once.md) |
| 081 | [Timeouts](04-brain/081-timeouts.md) |
| 082 | [Priority Queue](04-brain/082-priority-queue.md) |
| 083 | [Queue Metrics](04-brain/083-queue-metrics.md) |
| 084 | [Call Logging](04-brain/084-call-log.md) |
| 085 | [Replay Brain](04-brain/085-replay-brain.md) |
| 086 | [Brain Factory](04-brain/086-brain-factory.md) |
| 087 | [Brain Health Check](04-brain/087-brain-health.md) |
| 088 | [Model Warm-Up](04-brain/088-model-warmup.md) |
| 089 | [Token Estimation](04-brain/089-token-estimate.md) |
| 090 | [Embedding Interface](04-brain/090-embedding-interface.md) |
| 091 | [Ollama Embedder](04-brain/091-ollama-embedder.md) |
| 092 | [Embedding Cache](04-brain/092-embedding-cache.md) |
| 092b | [Ollama On Demand](04-brain/092b-ollama-on-demand.md) |

## 05-npc-decisions — NPC Decisions (093–111)

The mind call: from perception and memory to intent and a proposed plan.

| # | Spec |
|---|---|
| 093 | [Decision Output Schema](05-npc-decisions/093-decision-schema.md) |
| 094 | [Prompt Building Helpers](05-npc-decisions/094-prompt-helpers.md) |
| 095 | [Persona Block](05-npc-decisions/095-persona-block.md) |
| 096 | [World Rules Block](05-npc-decisions/096-world-rules-block.md) |
| 097 | [Perception Block](05-npc-decisions/097-perception-block.md) |
| 098 | [Goals Block](05-npc-decisions/098-goals-block.md) |
| 099 | [Decision Prompt Builder](05-npc-decisions/099-decision-prompt.md) |
| 100 | [Name to ID Resolution](05-npc-decisions/100-name-resolution.md) |
| 101 | [Map Proposed Plan to Actions](05-npc-decisions/101-plan-mapping.md) |
| 102 | [Pre-Check the Mapped Plan](05-npc-decisions/102-plan-precheck.md) |
| 103 | [Decide Call](05-npc-decisions/103-decide-call.md) |
| 104 | [Apply a Decision](05-npc-decisions/104-apply-decision.md) |
| 105 | [Decision Fallback](05-npc-decisions/105-decision-fallback.md) |
| 106 | [Mind Loop](05-npc-decisions/106-mind-loop.md) |
| 107 | [Thinking State](05-npc-decisions/107-thinking-state.md) |
| 108 | [Routine Hints](05-npc-decisions/108-routine-hints.md) |
| 109 | [Night and Sleep](05-npc-decisions/109-sleep-cycle.md) |
| 110 | [Repeat Guard](05-npc-decisions/110-repeat-guard.md) |
| 111 | [Decision Transcript Lines](05-npc-decisions/111-decision-transcript.md) |

## 06-referee — World Referee (112–119)

Only for intents code can't map: judge them and apply limited effects.

| # | Spec |
|---|---|
| 112 | [When to Call the Referee](06-referee/112-referee-trigger.md) |
| 113 | [Referee Output Schema](06-referee/113-referee-schema.md) |
| 114 | [Referee Prompt](06-referee/114-referee-prompt.md) |
| 115 | [Referee Call](06-referee/115-referee-call.md) |
| 116 | [Apply Referee Verdict](06-referee/116-referee-apply.md) |
| 117 | [Referee Budget](06-referee/117-referee-budget.md) |
| 118 | [Referee Test Fixtures](06-referee/118-referee-fixtures.md) |
| 119 | [Rejections Feed Memory](06-referee/119-rejection-memory-hook.md) |

## 07-memory — Memory and Reflection (120–139)

Memory stream, retrieval, reflection into beliefs, relationships.

| # | Spec |
|---|---|
| 120 | [Skill: Agent Memory](07-memory/120-skill-agent-memory.md) |
| 121 | [Memory Record Type](07-memory/121-memory-record.md) |
| 122 | [Memory Stream Store](07-memory/122-memory-store.md) |
| 123 | [Observations from Events](07-memory/123-observation-creation.md) |
| 124 | [Observation Dedupe](07-memory/124-observation-dedupe.md) |
| 125 | [Importance Heuristic](07-memory/125-importance-heuristic.md) |
| 126 | [Model Importance Scoring](07-memory/126-importance-model.md) |
| 127 | [Recency Score](07-memory/127-recency-score.md) |
| 128 | [Relevance Score](07-memory/128-relevance-score.md) |
| 129 | [Memory Retrieval](07-memory/129-retrieval.md) |
| 130 | [Memory Block in the Decision Prompt](07-memory/130-memory-block.md) |
| 131 | [Memory Cap and Pruning](07-memory/131-memory-cap.md) |
| 132 | [Reflection Trigger](07-memory/132-reflection-trigger.md) |
| 133 | [Reflection Questions](07-memory/133-reflection-questions.md) |
| 134 | [Reflection Insights](07-memory/134-reflection-insights.md) |
| 135 | [Goal Update After Reflection](07-memory/135-goal-update.md) |
| 136 | [Relationship Scores](07-memory/136-relationship-type.md) |
| 137 | [Relationship Updates from Events](07-memory/137-relationship-events.md) |
| 138 | [Relationship Block](07-memory/138-relationship-block.md) |
| 139 | [Opinion of the Player](07-memory/139-player-opinion.md) |

## 08-knowledge — Knowledge and Facts (140–152)

Ground truth in code: who knows what, and checking what NPCs claim.

| # | Spec |
|---|---|
| 140 | [Fact Type](08-knowledge/140-fact-type.md) |
| 141 | [Fact Registry](08-knowledge/141-fact-registry.md) |
| 142 | [Knowledge Map](08-knowledge/142-knowledge-map.md) |
| 143 | [Secrets](08-knowledge/143-secret-flag.md) |
| 144 | [Facts from Witnessed Events](08-knowledge/144-witnessed-facts.md) |
| 145 | [Known Facts Block](08-knowledge/145-known-facts-block.md) |
| 146 | [Claim Extraction Schema](08-knowledge/146-claim-schema.md) |
| 147 | [Claim Extraction Prompt](08-knowledge/147-claim-prompt.md) |
| 148 | [Validate Claims](08-knowledge/148-claim-validate.md) |
| 149 | [Rumors](08-knowledge/149-rumors.md) |
| 150 | [Fact Transfer by Speech](08-knowledge/150-fact-transfer.md) |
| 151 | [Intentional Lies](08-knowledge/151-lie-support.md) |
| 152 | [Claims in the Transcript](08-knowledge/152-claims-in-transcript.md) |

## 09-npc-conversations — NPC Conversations (153–162)

Villagers meet, talk, gossip, and move facts between each other.

| # | Spec |
|---|---|
| 153 | [Encounter Detection](09-npc-conversations/153-encounter-detection.md) |
| 154 | [Conversation Cooldown](09-npc-conversations/154-conversation-cooldown.md) |
| 155 | [Conversation Session](09-npc-conversations/155-conversation-type.md) |
| 156 | [Starting a Conversation](09-npc-conversations/156-conversation-start.md) |
| 157 | [Conversation Turn Prompt](09-npc-conversations/157-turn-prompt.md) |
| 158 | [Turn Taking](09-npc-conversations/158-turn-taking.md) |
| 159 | [Ending a Conversation](09-npc-conversations/159-conversation-end.md) |
| 160 | [Conversation Memory](09-npc-conversations/160-conversation-summary.md) |
| 161 | [Gossip Topic Selection](09-npc-conversations/161-gossip-selection.md) |
| 162 | [Overhearing](09-npc-conversations/162-overhearing.md) |

## 10-player-in-sim — Player in the Simulation (163–171)

The player as an actor, with no graphics yet.

| # | Spec |
|---|---|
| 163 | [Player Actor](10-player-in-sim/163-player-actor.md) |
| 164 | [Player Commands](10-player-in-sim/164-player-commands.md) |
| 165 | [Player Starts a Conversation](10-player-in-sim/165-player-conversation-start.md) |
| 166 | [Player Line Input](10-player-in-sim/166-player-line.md) |
| 167 | [NPC Reply to Player Prompt](10-player-in-sim/167-npc-reply-prompt.md) |
| 168 | [NPC Reply Call](10-player-in-sim/168-npc-reply-call.md) |
| 169 | [NPCs Remember the Player](10-player-in-sim/169-player-memories.md) |
| 170 | [Player Knowledge](10-player-in-sim/170-player-knowledge.md) |
| 171 | [Journal Data Model](10-player-in-sim/171-journal-model.md) |

## 11-mystery — Mystery and Director (172–183)

The first mystery, solvability, pacing, and the ending.

| # | Spec |
|---|---|
| 172 | [Mystery Seed Schema](11-mystery/172-mystery-seed-schema.md) |
| 173 | [Apply a Mystery Seed](11-mystery/173-apply-seed.md) |
| 174 | [The Stolen Relic Seed](11-mystery/174-relic-seed.md) |
| 175 | [Culprit Guardrails](11-mystery/175-culprit-behavior.md) |
| 176 | [Static Solvability Check](11-mystery/176-solvability-check.md) |
| 177 | [Timeline Events](11-mystery/177-timeline-events.md) |
| 178 | [Mystery Progress Metric](11-mystery/178-progress-metric.md) |
| 179 | [Director: Stall Detection](11-mystery/179-director-stall.md) |
| 180 | [Director: Nudge](11-mystery/180-director-nudge.md) |
| 181 | [Accusation](11-mystery/181-accusation.md) |
| 182 | [NPC Reactions to Accusations](11-mystery/182-npc-accusation-reaction.md) |
| 183 | [Ending State](11-mystery/183-ending-state.md) |

## 12-sim-harness — Simulation Harness (Phase 0 Gate) (184–197)

Run the village in the terminal and decide if the AI core works.

| # | Spec |
|---|---|
| 184 | [Skill: Harness Evaluation](12-sim-harness/184-skill-harness-eval.md) |
| 185 | [Harness Entry Point](12-sim-harness/185-cli-entry.md) |
| 186 | [Harness Arguments](12-sim-harness/186-cli-args.md) |
| 187 | [Run Directory](12-sim-harness/187-run-directory.md) |
| 188 | [Transcript Printer](12-sim-harness/188-transcript-printer.md) |
| 189 | [Day Summary](12-sim-harness/189-day-summary.md) |
| 190 | [Run Report](12-sim-harness/190-run-report.md) |
| 191 | [Scripted Player](12-sim-harness/191-player-script.md) |
| 192 | [Interactive Mode](12-sim-harness/192-interactive-mode.md) |
| 193 | [Replay Mode](12-sim-harness/193-replay-mode.md) |
| 194 | [World Hash](12-sim-harness/194-world-hash.md) |
| 195 | [Batch Runs](12-sim-harness/195-batch-runs.md) |
| 196 | [Compare Reports](12-sim-harness/196-report-compare.md) |
| 197 | [Phase 0 Evaluation Gate](12-sim-harness/197-phase0-gate.md) |

## 13-worker-bridge — Worker Bridge (198–206)

Run sim + minds + brain in a Web Worker; talk to it with typed messages.

| # | Spec |
|---|---|
| 198 | [Skill: Web Workers](13-worker-bridge/198-skill-web-workers.md) |
| 199 | [Worker Protocol Types](13-worker-bridge/199-protocol-types.md) |
| 200 | [Sim Worker Bootstrap](13-worker-bridge/200-worker-bootstrap.md) |
| 201 | [Worker Sim Loop](13-worker-bridge/201-worker-loop.md) |
| 202 | [Main-Thread Sim Client](13-worker-bridge/202-sim-client.md) |
| 203 | [Render Snapshot View](13-worker-bridge/203-snapshot-view.md) |
| 204 | [Event Stream](13-worker-bridge/204-event-stream.md) |
| 205 | [Inspector Query](13-worker-bridge/205-inspector-query.md) |
| 206 | [Worker Error Handling](13-worker-bridge/206-worker-errors.md) |

## 14-babylon-bootstrap — Babylon.js Bootstrap (207–215)

The 3D engine, render settings, game states, the asset manifest, the first 3D packs, and the sim client in the game. No gameplay yet. (Decided 2026-10-18: the game is 3D with Babylon.js; see the progress tracker.)

| # | Spec |
|---|---|
| 207 | [Skill: Babylon.js](14-babylon-bootstrap/207-skill-babylonjs.md) |
| 208 | [Skill: Asset Licensing](14-babylon-bootstrap/208-skill-asset-licensing.md) |
| 209 | [Install Babylon.js](14-babylon-bootstrap/209-install-babylonjs.md) |
| 210 | [Engine and Render Settings](14-babylon-bootstrap/210-engine-config.md) |
| 211 | [Game States](14-babylon-bootstrap/211-game-states.md) |
| 212 | [Asset Manifest](14-babylon-bootstrap/212-asset-manifest.md) |
| 213 | [Loading Bar](14-babylon-bootstrap/213-loading-bar.md) |
| 214 | [Choose the Starter 3D Packs](14-babylon-bootstrap/214-choose-3d-asset-packs.md) |
| 215 | [Connect Game to Sim](14-babylon-bootstrap/215-sim-client-in-game.md) |

## 15-maps — The Village in 3D (216–228)

The village built in Blender, exported as glTF, loaded in Babylon.js, tied to sim locations, with light, a navmesh, a following camera, water, wind and day and night.

| # | Spec |
|---|---|
| 216 | [Skill: glTF Village Scenes](15-maps/216-skill-gltf-scenes.md) |
| 217 | [Village Scene Conventions](15-maps/217-scene-conventions.md) |
| 218 | [Village Map v1](15-maps/218-village-map-v1.md) |
| 219 | [Load the Village Scene](15-maps/219-load-village-scene.md) |
| 220 | [Lighting, Shadows and the Look](15-maps/220-lighting-and-shadows.md) |
| 221 | [Navmesh](15-maps/221-navmesh.md) |
| 222 | [Location Zones](15-maps/222-zone-volumes.md) |
| 223 | [Map/Sim Consistency Check](15-maps/223-zone-consistency.md) |
| 224 | [Spawn and Anchor Points](15-maps/224-spawn-points.md) |
| 225 | [Object Points](15-maps/225-object-points.md) |
| 226 | [Camera Follow](15-maps/226-camera-follow.md) |
| 227 | [Water and Wind](15-maps/227-water-and-wind.md) |
| 228 | [Day/Night Lighting](15-maps/228-day-night-lighting.md) |

## 15b-map-editor — Map Editor (220a–220r)

Our own browser map editor on Babylon.js (`npm run editor`, dev only): the village becomes a layout file of placed models, ground, paths, water, scatter and markers; models come from the scripted Blender art kit or are imported with their licence; everything is placed, rotated, painted and checked in the editor, rendered with the game's own look. Built between 220 and 221 (decided 2026-10-18), so 221–228 build on an editable village.

| # | Spec |
|---|---|
| 220a | [Skill: Map Editor](15b-map-editor/220a-skill-map-editor.md) |
| 220b | [Layout File](15b-map-editor/220b-layout-file.md) |
| 220c | [Model Library](15b-map-editor/220c-model-library.md) |
| 220d | [Load the Village from a Layout](15b-map-editor/220d-load-layout.md) |
| 220e | [Editor Page and Viewport](15b-map-editor/220e-editor-page.md) |
| 220f | [Selection, Outliner and Inspector](15b-map-editor/220f-selection-outliner-inspector.md) |
| 220g | [Move, Rotate, Scale](15b-map-editor/220g-transform-tools.md) |
| 220h | [History, Clipboard and Groups](15b-map-editor/220h-history-clipboard-groups.md) |
| 220i | [Asset Browser](15b-map-editor/220i-asset-browser.md) |
| 220j | [Import a Model](15b-map-editor/220j-import-model.md) |
| 220k | [Ground: Shape and Paint](15b-map-editor/220k-ground-shape-paint.md) |
| 220l | [Paths, Water and Bridges](15b-map-editor/220l-paths-water-bridges.md) |
| 220m | [Scatter Brush](15b-map-editor/220m-scatter-brush.md) |
| 220n | [Game Markers](15b-map-editor/220n-game-markers.md) |
| 220o | [Live Checks](15b-map-editor/220o-live-checks.md) |
| 220p | [Prefabs](15b-map-editor/220p-prefabs.md) |
| 220q | [Play-Test and Performance](15b-map-editor/220q-playtest-performance.md) |
| 220r | [Editor Handbook](15b-map-editor/220r-editor-handbook.md) |

## 16-player-movement — Player Movement (229–236)

Walk around the village.

| # | Spec |
|---|---|
| 229 | [Player Model](16-player-movement/229-player-model.md) |
| 230 | [Player Animations](16-player-movement/230-player-animations.md) |
| 231 | [Keyboard Movement](16-player-movement/231-keyboard-input.md) |
| 232 | [Player Stays on Walkable Ground](16-player-movement/232-player-collision.md) |
| 233 | [Player Location Sync](16-player-movement/233-player-zone-sync.md) |
| 234 | [Interact Key](16-player-movement/234-interact-key.md) |
| 235 | [Interactable Highlight](16-player-movement/235-interact-highlight.md) |
| 236 | [Input Abstraction](16-player-movement/236-touch-controls-stub.md) |

## 17-npc-rendering — NPC Rendering (237–251)

Villager models walk where the sim says, animated, with bubbles over their heads.

| # | Spec |
|---|---|
| 237 | [Skill: Navmesh Pathfinding](17-npc-rendering/237-skill-navmesh-pathfinding.md) |
| 238 | [Villager Model Factory](17-npc-rendering/238-npc-model-factory.md) |
| 239 | [Paths on the Navmesh](17-npc-rendering/239-navmesh-paths.md) |
| 240 | [Path Cache](17-npc-rendering/240-path-cache.md) |
| 241 | [NPC Movement Sync](17-npc-rendering/241-npc-move-sync.md) |
| 242 | [NPC Animations](17-npc-rendering/242-npc-animations.md) |
| 243 | [Anchor Assignment](17-npc-rendering/243-anchor-assignment.md) |
| 244 | [Bubble Base](17-npc-rendering/244-bubble-base.md) |
| 245 | [Thinking Bubble](17-npc-rendering/245-thinking-bubble.md) |
| 246 | [Speech Bubble](17-npc-rendering/246-speech-bubble.md) |
| 247 | [Bubble Queue](17-npc-rendering/247-bubble-queue.md) |
| 248 | [Activity Icons](17-npc-rendering/248-activity-icons.md) |
| 249 | [Name Labels](17-npc-rendering/249-name-labels.md) |
| 250 | [Indoor Visibility](17-npc-rendering/250-npc-indoor-hide.md) |
| 251 | [Game Speed Sync](17-npc-rendering/251-game-speed-sync.md) |

## 18-object-rendering — Object Rendering (252–257)

Items and props in the world.

| # | Spec |
|---|---|
| 252 | [Object Model Map](18-object-rendering/252-object-model-map.md) |
| 253 | [Object Models](18-object-rendering/253-object-models.md) |
| 254 | [Property Visual States](18-object-rendering/254-property-visuals.md) |
| 255 | [Held Items](18-object-rendering/255-held-item-visual.md) |
| 256 | [Item Icons](18-object-rendering/256-item-icons.md) |
| 257 | [Object Hover Tooltip](18-object-rendering/257-object-hover.md) |

## 19-ui-foundation — UI Foundation (258–272, with 262b and 262c)

Preact overlay, tokens, fonts, and base components.

| # | Spec |
|---|---|
| 258 | [Skill: Preact and Signals](19-ui-foundation/258-skill-preact.md) |
| 259 | [Skill: Game UI Design](19-ui-foundation/259-skill-game-ui.md) |
| 260 | [Mount the Preact Overlay](19-ui-foundation/260-install-preact.md) |
| 261 | [Design Tokens](19-ui-foundation/261-tokens-css.md) |
| 262 | [Self-Hosted Fonts](19-ui-foundation/262-fonts.md) |
| 262b | [UI Art and Icons](19-ui-foundation/262b-ui-art-pack.md) |
| 262c | [Frame Styles](19-ui-foundation/262c-frame-styles.md) |
| 263 | [UI State Store](19-ui-foundation/263-ui-store.md) |
| 264 | [UI Access to the Sim Client](19-ui-foundation/264-ui-sim-bridge.md) |
| 265 | [Panel Component](19-ui-foundation/265-panel-component.md) |
| 266 | [Button Component](19-ui-foundation/266-button-component.md) |
| 267 | [Modal Component](19-ui-foundation/267-modal-component.md) |
| 268 | [Tabs Component](19-ui-foundation/268-tabs-component.md) |
| 269 | [Toasts](19-ui-foundation/269-toast-component.md) |
| 270 | [Text Input](19-ui-foundation/270-text-input-component.md) |
| 271 | [Tooltip, Chip, and Slot](19-ui-foundation/271-tooltip-chip-slot.md) |
| 272 | [UI Dev Preview Page](19-ui-foundation/272-ui-preview-page.md) |

## 20-hud — HUD (273–279)

Always-visible game info and controls.

| # | Spec |
|---|---|
| 273 | [Clock Display](20-hud/273-clock-display.md) |
| 274 | [Location Name](20-hud/274-location-name.md) |
| 275 | [Action Bar](20-hud/275-action-bar.md) |
| 276 | [Pause Menu](20-hud/276-pause-menu.md) |
| 277 | [Speed Controls](20-hud/277-speed-controls.md) |
| 278 | [Sim Error Toasts](20-hud/278-sim-error-toasts.md) |
| 279 | [Model Status Indicator](20-hud/279-brain-status-indicator.md) |

## 21-inventory — Inventory UI (280–285)

See and use what you carry.

| # | Spec |
|---|---|
| 280 | [Inventory Panel](21-inventory/280-inventory-panel.md) |
| 281 | [Pick Up from the World](21-inventory/281-pick-up-interaction.md) |
| 282 | [Drop Item](21-inventory/282-drop-item.md) |
| 283 | [Use Item on Target](21-inventory/283-use-item.md) |
| 284 | [Give Item](21-inventory/284-give-item.md) |
| 285 | [Put Into Container](21-inventory/285-put-in-container.md) |

## 22-dialogue — Dialogue UI (286–297)

Talking to villagers.

| # | Spec |
|---|---|
| 286 | [Open Dialogue](22-dialogue/286-dialogue-open.md) |
| 287 | [Dialogue History](22-dialogue/287-dialogue-history.md) |
| 288 | [Free Text Input](22-dialogue/288-dialogue-input.md) |
| 289 | [NPC Typing Indicator](22-dialogue/289-npc-typing-indicator.md) |
| 290 | [Streaming Replies](22-dialogue/290-reply-streaming.md) |
| 291 | [Quick Replies: Generation](22-dialogue/291-quick-replies-generation.md) |
| 292 | [Quick Replies: UI](22-dialogue/292-quick-replies-ui.md) |
| 293 | [End Conversation](22-dialogue/293-end-conversation.md) |
| 294 | [NPC Ends the Conversation](22-dialogue/294-npc-ends-conversation.md) |
| 295 | [Give from Dialogue](22-dialogue/295-give-from-dialogue.md) |
| 296 | [NPC Offers](22-dialogue/296-npc-offer-ui.md) |
| 297 | [Overheard Speech Log](22-dialogue/297-overheard-log.md) |

## 23-mind-inspector — Mind Inspector (298–305)

See inside a villager's head.

| # | Spec |
|---|---|
| 298 | [Inspector Panel Shell](23-mind-inspector/298-inspector-panel.md) |
| 299 | [Current Thought and Intent](23-mind-inspector/299-inspector-current.md) |
| 300 | [Goals and Needs](23-mind-inspector/300-inspector-goals.md) |
| 301 | [Top Memories](23-mind-inspector/301-inspector-memories.md) |
| 302 | [Relationships and Opinion of You](23-mind-inspector/302-inspector-relationships.md) |
| 303 | [Thought Bubbles in Inspector Mode](23-mind-inspector/303-inspector-thought-bubbles.md) |
| 304 | [Inspector Debug Tab (Dev)](23-mind-inspector/304-inspector-debug-tab.md) |
| 305 | [Inspector as a Game Mechanic](23-mind-inspector/305-inspector-game-mode.md) |

## 24-journal — Journal (306–314)

Clues, rumors, people, places, notes, and accusation.

| # | Spec |
|---|---|
| 306 | [Journal Shell](24-journal/306-journal-shell.md) |
| 307 | [Clues Tab](24-journal/307-journal-clues.md) |
| 308 | [Rumors Tab](24-journal/308-journal-rumors.md) |
| 309 | [People Tab](24-journal/309-journal-people.md) |
| 310 | [Places Tab](24-journal/310-journal-places.md) |
| 311 | [Player Notes](24-journal/311-journal-notes.md) |
| 312 | [New Entry Notifications](24-journal/312-new-entry-toast.md) |
| 313 | [Accuse Screen](24-journal/313-accuse-screen.md) |
| 314 | [Ending Screen](24-journal/314-ending-screen.md) |

## 25-save-load — Save and Load (315–325)

Versioned saves in the browser.

| # | Spec |
|---|---|
| 315 | [Skill: IndexedDB Saves](25-save-load/315-skill-indexeddb.md) |
| 316 | [Save Schema](25-save-load/316-save-schema.md) |
| 317 | [Serialize and Deserialize](25-save-load/317-serialize.md) |
| 318 | [IndexedDB Store](25-save-load/318-idb-store.md) |
| 319 | [Save from the Worker](25-save-load/319-save-command.md) |
| 320 | [Load into the Worker](25-save-load/320-load-command.md) |
| 321 | [Autosave at Dawn](25-save-load/321-autosave.md) |
| 322 | [Save Slots UI](25-save-load/322-save-slots-ui.md) |
| 323 | [Save Migrations](25-save-load/323-save-migrations.md) |
| 324 | [Corrupt Save Handling](25-save-load/324-corrupt-save.md) |
| 325 | [Export and Import Saves](25-save-load/325-export-import-save.md) |

## 26-settings — Settings (326–333)

Player-facing configuration including the model provider.

| # | Spec |
|---|---|
| 326 | [Settings Store](26-settings/326-settings-store.md) |
| 327 | [Settings Modal](26-settings/327-settings-modal.md) |
| 328 | [Model Provider Setting](26-settings/328-model-provider-setting.md) |
| 329 | [Ollama Settings](26-settings/329-ollama-settings.md) |
| 330 | [Performance Preset](26-settings/330-performance-preset.md) |
| 331 | [Game Settings](26-settings/331-game-settings.md) |
| 332 | [Accessibility Settings](26-settings/332-accessibility-settings.md) |
| 333 | [Key Remapping](26-settings/333-key-remapping.md) |

## 27-safety — Safety and Content (334–346)

Guardrails for live-generated content.

| # | Spec |
|---|---|
| 334 | [Skill: LLM Safety](27-safety/334-skill-llm-safety.md) |
| 335 | [Safety Types](27-safety/335-safety-types.md) |
| 336 | [Blocklist Filter](27-safety/336-blocklist-filter.md) |
| 337 | [Player Input Filter](27-safety/337-input-filter.md) |
| 338 | [NPC Output Filter](27-safety/338-output-filter.md) |
| 339 | [Model-Based Moderation Adapter](27-safety/339-moderation-adapter.md) |
| 340 | [Guardrail Prompt Block](27-safety/340-guardrail-prompt-block.md) |
| 341 | [Prompt Injection Test Set](27-safety/341-injection-tests.md) |
| 342 | [Report This Line](27-safety/342-report-line-button.md) |
| 343 | [Report Storage](27-safety/343-report-storage.md) |
| 344 | [Flag Logging](27-safety/344-flag-logging.md) |
| 345 | [Content Settings](27-safety/345-content-settings.md) |
| 346 | [AI Disclosure Draft](27-safety/346-steam-disclosure-doc.md) |

## 28-performance — Performance and Scheduling (347–356)

Make many villagers feasible on a local model.

| # | Spec |
|---|---|
| 347 | [Distance-Based Priority](28-performance/347-distance-priority.md) |
| 348 | [Thinking Level of Detail](28-performance/348-think-lod.md) |
| 349 | [Offscreen Routine Mode](28-performance/349-offscreen-summary.md) |
| 350 | [Prompt Prefix Caching](28-performance/350-prompt-prefix-caching.md) |
| 351 | [Parallel Requests](28-performance/351-parallel-slots.md) |
| 352 | [Call Budget per Game Hour](28-performance/352-hourly-call-budget.md) |
| 353 | [Night-Time Batch Work](28-performance/353-night-batching.md) |
| 354 | [Adaptive Time Scale](28-performance/354-adaptive-time.md) |
| 355 | [Performance Overlay (Dev)](28-performance/355-perf-overlay.md) |
| 356 | [Latency Benchmark Tool](28-performance/356-latency-benchmark.md) |

## 29-audio — Audio (357–363)

Sound makes the village feel alive.

| # | Spec |
|---|---|
| 357 | [Audio Manager](29-audio/357-audio-manager.md) |
| 358 | [Audio Assets](29-audio/358-audio-assets.md) |
| 359 | [Ambient Zones](29-audio/359-ambient-zones.md) |
| 360 | [Music by Time of Day](29-audio/360-music-loop.md) |
| 361 | [UI Sound Effects](29-audio/361-ui-sfx.md) |
| 362 | [Speech Blips](29-audio/362-speech-blips.md) |
| 363 | [Mute When Unfocused](29-audio/363-mute-on-blur.md) |

## 30-full-cast — Full Cast (364–378)

Grow the village from 3 to 10 villagers.

| # | Spec |
|---|---|
| 364 | [Locations for the Full Cast](30-full-cast/364-cast-locations.md) |
| 365 | [Village Map v2](30-full-cast/365-map-v2.md) |
| 366 | [Objects for the Full Cast](30-full-cast/366-cast-objects.md) |
| 367 | [Villager: Pip](30-full-cast/367-villager-pip.md) |
| 368 | [Villager: Bram](30-full-cast/368-villager-bram.md) |
| 369 | [Villager: Hollis](30-full-cast/369-villager-hollis.md) |
| 370 | [Villager: Wren](30-full-cast/370-villager-wren.md) |
| 371 | [Villager: Jory](30-full-cast/371-villager-jory.md) |
| 372 | [Villager: Old Cass](30-full-cast/372-villager-cass.md) |
| 373 | [Villager: Lune](30-full-cast/373-villager-lune.md) |
| 374 | [Relationship Matrix](30-full-cast/374-relationship-matrix.md) |
| 375 | [Relic Seed v2](30-full-cast/375-relic-seed-v2.md) |
| 376 | [Peddler Arrival](30-full-cast/376-peddler-arrival.md) |
| 377 | [Switch to the Full Cast](30-full-cast/377-full-cast-switch.md) |
| 378 | [Full Cast Evaluation](30-full-cast/378-full-cast-gate.md) |

## 31-game-flow — Game Flow (379–386)

Title, new game, intro, days, and endings.

| # | Spec |
|---|---|
| 379 | [Title Screen](31-game-flow/379-title-scene.md) |
| 380 | [New Game](31-game-flow/380-new-game-flow.md) |
| 381 | [Arrival Intro](31-game-flow/381-intro-text.md) |
| 382 | [Tutorial Hints](31-game-flow/382-tutorial-hints.md) |
| 383 | [Player Sleeping](31-game-flow/383-player-sleep.md) |
| 384 | [Day Card](31-game-flow/384-day-card.md) |
| 385 | [Quit to Title](31-game-flow/385-quit-to-title.md) |
| 386 | [Credits](31-game-flow/386-credits.md) |

## 32-cloud-brain — Cloud Brain and Proxy (387–397)

A hosted model for web players, without exposing keys.

| # | Spec |
|---|---|
| 387 | [Skill: Hono Proxy Server](32-cloud-brain/387-skill-hono.md) |
| 388 | [Proxy Server Scaffold](32-cloud-brain/388-server-scaffold.md) |
| 389 | [Choose the Cloud Provider](32-cloud-brain/389-provider-choice.md) |
| 390 | [Proxy Chat Route](32-cloud-brain/390-proxy-chat-route.md) |
| 391 | [Proxy Streaming](32-cloud-brain/391-proxy-streaming.md) |
| 392 | [Anonymous Sessions](32-cloud-brain/392-anonymous-session.md) |
| 393 | [Rate Limits](32-cloud-brain/393-rate-limits.md) |
| 394 | [Usage Metering](32-cloud-brain/394-usage-metering.md) |
| 395 | [Server-Side Moderation](32-cloud-brain/395-proxy-moderation.md) |
| 396 | [Cloud Brain Adapter](32-cloud-brain/396-cloud-adapter.md) |
| 397 | [Deploy the Proxy](32-cloud-brain/397-proxy-deploy.md) |

## 33-qa-testing — QA and Testing (398–407)

Regression safety for a non-deterministic game.

| # | Spec |
|---|---|
| 398 | [Skill: Playwright](33-qa-testing/398-skill-playwright.md) |
| 399 | [Skill: GitHub Actions](33-qa-testing/399-skill-github-actions.md) |
| 400 | [CI Pipeline](33-qa-testing/400-ci-pipeline.md) |
| 401 | [Golden Replay Tests](33-qa-testing/401-golden-replays.md) |
| 402 | [Prompt Snapshot Review](33-qa-testing/402-prompt-snapshot-review.md) |
| 403 | [Decision Quality Eval](33-qa-testing/403-eval-decisions.md) |
| 404 | [Secret-Keeping Eval](33-qa-testing/404-eval-secrets.md) |
| 405 | [Browser Smoke Test](33-qa-testing/405-playwright-smoke.md) |
| 406 | [Soak Test](33-qa-testing/406-soak-test.md) |
| 407 | [Bug Report Bundle](33-qa-testing/407-bug-report-bundle.md) |

## 34-polish — Art and Feel Polish (408–415)

Make it look and feel good.

| # | Spec |
|---|---|
| 408 | [Villager Portraits](34-polish/408-portraits.md) |
| 409 | [Portrait Moods](34-polish/409-portrait-moods.md) |
| 410 | [Emote Bubbles](34-polish/410-emotes.md) |
| 411 | [Screen Transitions](34-polish/411-screen-transitions.md) |
| 412 | [Rain and Mist Visuals](34-polish/412-weather-visuals.md) |
| 413 | [Footstep Dust](34-polish/413-footsteps-dust.md) |
| 414 | [Custom Art Pass Plan](34-polish/414-custom-art-pass.md) |
| 415 | [UI Polish Pass](34-polish/415-ui-polish-pass.md) |

## 35-web-release — Web Release (416–423)

Ship the browser version.

| # | Spec |
|---|---|
| 416 | [Skill: WebLLM](35-web-release/416-skill-webllm.md) |
| 417 | [Production Build Config](35-web-release/417-prod-build-config.md) |
| 418 | [Asset Size Budget](35-web-release/418-asset-size-budget.md) |
| 419 | [Web Hosting](35-web-release/419-web-hosting.md) |
| 420 | [Browser Support Check](35-web-release/420-browser-support.md) |
| 421 | [Local Ollama from the Web Build](35-web-release/421-local-ollama-web.md) |
| 422 | [Privacy Note](35-web-release/422-privacy-note.md) |
| 423 | [WebLLM Spike](35-web-release/423-webllm-spike.md) |

## 36-desktop — Desktop Build (424–436)

Electron shell with a bundled local model.

| # | Spec |
|---|---|
| 424 | [Skill: Electron](36-desktop/424-skill-electron.md) |
| 425 | [Skill: Desktop Packaging](36-desktop/425-skill-electron-builder.md) |
| 426 | [Skill: node-llama-cpp](36-desktop/426-skill-node-llama-cpp.md) |
| 427 | [Electron Shell](36-desktop/427-electron-shell.md) |
| 428 | [Desktop Packaging](36-desktop/428-electron-builder.md) |
| 429 | [Preload Bridge](36-desktop/429-preload-bridge.md) |
| 430 | [Local Model Runtime](36-desktop/430-node-llama-cpp.md) |
| 431 | [Desktop Brain Adapter](36-desktop/431-llama-cpp-adapter.md) |
| 432 | [Model License Check](36-desktop/432-model-license-check.md) |
| 433 | [Model Download Manager](36-desktop/433-model-download.md) |
| 434 | [Hardware Detection](36-desktop/434-hardware-detect.md) |
| 435 | [Desktop Save Location](36-desktop/435-desktop-saves.md) |
| 436 | [Code Signing](36-desktop/436-code-signing.md) |

## 37-steam — Steam Release (437–445)

Steamworks integration and store.

| # | Spec |
|---|---|
| 437 | [Skill: Steamworks](37-steam/437-skill-steamworks.md) |
| 438 | [Steamworks Setup](37-steam/438-steamworks-partner.md) |
| 439 | [Steamworks SDK Integration](37-steam/439-steamworks-js.md) |
| 440 | [Achievements](37-steam/440-achievements.md) |
| 441 | [Steam Cloud Saves](37-steam/441-steam-cloud-saves.md) |
| 442 | [SteamPipe Upload Script](37-steam/442-steampipe-upload.md) |
| 443 | [Store Page](37-steam/443-store-page.md) |
| 444 | [Demo Build](37-steam/444-demo-build.md) |
| 445 | [Launch Checklist](37-steam/445-launch-checklist.md) |

## 38-seasons-weather — Seasons and Weather (446–451)

The world changes over time.

| # | Spec |
|---|---|
| 446 | [Weather in the Sim](38-seasons-weather/446-weather-model.md) |
| 447 | [Weather in Perception](38-seasons-weather/447-weather-perception.md) |
| 448 | [Weather Rendering](38-seasons-weather/448-weather-render.md) |
| 449 | [Seasons](38-seasons-weather/449-season-model.md) |
| 450 | [Seasonal Palettes](38-seasons-weather/450-seasonal-palettes.md) |
| 451 | [Festivals](38-seasons-weather/451-festival-events.md) |

## 39-new-areas — New Areas (452–459)

Forest, interiors, and a second town.

| # | Spec |
|---|---|
| 452 | [Interior Maps](39-new-areas/452-interiors-support.md) |
| 453 | [Tavern Interior](39-new-areas/453-tavern-interior.md) |
| 454 | [Chapel Interior](39-new-areas/454-chapel-interior.md) |
| 455 | [Forest Area](39-new-areas/455-forest-area.md) |
| 456 | [Second Town: Data](39-new-areas/456-second-town-data.md) |
| 457 | [Second Town: Map](39-new-areas/457-second-town-map.md) |
| 458 | [Rumors Between Towns](39-new-areas/458-cross-town-rumors.md) |
| 459 | [Simple Trade](39-new-areas/459-trade-basics.md) |

## 40-mystery-system-v2 — More Mysteries (460–465)

Turn the relic mystery into a repeatable system.

| # | Spec |
|---|---|
| 460 | [Mystery Registry](40-mystery-system-v2/460-mystery-registry.md) |
| 461 | [Second Mystery: The Illness](40-mystery-system-v2/461-second-mystery.md) |
| 462 | [Sickness State](40-mystery-system-v2/462-sick-state.md) |
| 463 | [Third Mystery: The Missing Person](40-mystery-system-v2/463-third-mystery.md) |
| 464 | [Seeded Variation](40-mystery-system-v2/464-mystery-variation.md) |
| 465 | [Mystery Generator Spike](40-mystery-system-v2/465-mystery-generator-research.md) |

## 41-mobile — Mobile (466–471)

Capacitor wrap with a cloud brain.

| # | Spec |
|---|---|
| 466 | [Skill: Capacitor](41-mobile/466-skill-capacitor.md) |
| 467 | [Touch Controls](41-mobile/467-touch-controls.md) |
| 468 | [Responsive Overlay](41-mobile/468-responsive-ui.md) |
| 469 | [Capacitor Wrap](41-mobile/469-capacitor-wrap.md) |
| 470 | [Mobile Performance](41-mobile/470-mobile-performance.md) |
| 471 | [Mobile Saves](41-mobile/471-mobile-saves.md) |

## future-ideas — Future Ideas (not scheduled)

Ideas for later development. These are NOT part of the build order and must not be implemented until they are moved into a numbered phase and the context files are updated. Open decisions are listed in each spec and in `progress-tracker.md`.

| # | Idea |
|---|---|
| F01 | [Story Framing: The Second Village](future-ideas/F01-story-framing-second-village.md) |
| F02 | [Amnesia Opening](future-ideas/F02-amnesia-opening.md) |
| F03 | [Identity Storyline (Main Arc)](future-ideas/F03-identity-storyline.md) |
| F04 | [Identity Seed Data](future-ideas/F04-identity-seed-data.md) |
| F05 | [Identity Clue Sources](future-ideas/F05-identity-clue-sources.md) |
| F06 | [Journal: "Who Am I" Section](future-ideas/F06-identity-journal.md) |
| F07 | [Identity Arc Resolution](future-ideas/F07-identity-ending.md) |
| F08 | [Magic World Lore](future-ideas/F08-magic-world-lore.md) |
| F09 | [Region: Forest](future-ideas/F09-region-forest.md) |
| F10 | [Region: Lake](future-ideas/F10-region-lake.md) |
| F11 | [Region: River](future-ideas/F11-region-river.md) |
| F12 | [Open World Exploration](future-ideas/F12-open-world-exploration.md) |
| F13 | [Village Safety Rules](future-ideas/F13-village-safety.md) |
| F14 | [Monsters Are Game Code, Not Model Calls](future-ideas/F14-monsters-in-code.md) |
| F15 | [Monster Types](future-ideas/F15-monster-types.md) |
| F16 | [Monster Spawn Zones](future-ideas/F16-monster-spawning.md) |
| F17 | [Monster Events Feed Villager Minds](future-ideas/F17-monster-events-to-minds.md) |
| F18 | [Combat Core](future-ideas/F18-combat-core.md) |
| F19 | [Player Death and Respawn](future-ideas/F19-player-death.md) |
| F20 | [Villagers and Danger](future-ideas/F20-villager-harm.md) |
| F21 | [Trainer Villagers](future-ideas/F21-trainer-villagers.md) |
| F22 | [Training Conditions](future-ideas/F22-training-conditions.md) |
| F23 | [Skills and Magic](future-ideas/F23-skills-and-magic.md) |
| F24 | [Player Progression](future-ideas/F24-progression.md) |
| F25 | [Loot and Equipment](future-ideas/F25-loot-equipment.md) |
