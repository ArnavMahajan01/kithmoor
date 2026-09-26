# Progress Tracker

Update this file whenever the current phase, active feature, or implementation state changes.

## Current Phase

- Phase 0 — Headless Simulation (feature specs `00-project-setup` through `12-sim-harness`, specs 001–197).
- Feature: `00-project-setup` is complete (001–015). Next is `01-agent-skills`, starting at 016.

## Current Goal

- Build the headless village simulation and terminal harness, then pass the phase 0 evaluation gate (`12-sim-harness/197-phase0-gate.md`) before any Phaser work begins.

## Completed

- Vite scaffold (`npm create vite@latest . -- --template vanilla-ts`, "Ignore files and continue"): installed TypeScript 6.0.3 and Vite 8.3.1 and created `package.json` (`kithmoor`), `tsconfig.json`, `.gitignore`, `index.html`, and demo files in `src/` and `public/`. Verified: TypeScript 6 has `strict` on by default, `tsc --noEmit` passes, `npm run build` passes.
- 001-init-repo.md — done: git repo initialized on branch `master`, first commit `Feat: Initial Setup` pushed to `origin`; `.gitignore` extended with `runs/`, `saves/`, `.env*`, `!.env.example`; `README.md` points to `context/AGENTS.md`. Verified: `package.json` is valid JSON, `git check-ignore` confirms the new entries, `.env.example` is not ignored, and `git status` lists only project files.
- 002-typescript-config.md — done: `tsconfig.json` sets `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` explicitly; `lib` is `ES2023`, `DOM`, `WebWorker`; `typecheck` script added. Verified: `npm run typecheck` passes; assigning `xs[0]` of `number[]` to `number` fails with `number | undefined`.
- 003-vite-setup.md — done: demo removed (`src/counter.ts`, `src/style.css`, `src/assets/`, `public/icons.svg`); `index.html` has `#game` and `#ui`; `src/main.ts` logs `kithmoor boot` via `console.info` (switch to the logger in spec 010); `vite.config.ts` sets `worker.format: 'es'`. Verified: dev server serves both divs and the boot module; `npm run build` produces `dist/`.
- 004-eslint-config.md — done: ESLint 10.11 + `typescript-eslint` 8.70 + `@eslint/js` in flat config (`eslint.config.js`, `defineConfig`), `recommendedTypeChecked` with `projectService`, `no-explicit-any` as error, `lint` script (`eslint .`). Root `*.config.ts` files use `allowDefaultProject` until spec 008 widens `include`; `.js` files get `disableTypeChecked` (no Node types for `import.meta.dirname`). Verified: `npm run lint` passes; an `any` annotation is reported as an error.
- 005-prettier-config.md — done: Prettier 3.9.9; `.prettierrc` (`printWidth: 100`, double quotes, `trailingComma: all`); `.prettierignore` covers `dist/`, `runs/`, `assets/`, plus `context/` and `Game Plan.md` so hand-written design Markdown is never reformatted; `format` / `format:check` scripts. Existing code reformatted to double quotes and semicolons. Verified: `npm run format:check` passes.
- 006-vitest-setup.md — done: Vitest 5.0.2; `test` (`vitest run`) and `test:watch` (`vitest`) scripts; `vite.config.ts` now uses `defineConfig` from `vitest/config` with `test.environment: "node"`; placeholder `src/shared/sanity.test.ts` (delete once real tests exist). Verified: `npm test` passes (1 test); lint, typecheck, build still pass.
- 007-folder-skeleton.md — done: `src/{shared,content,sim,brain,minds,safety,persistence,bridge,game,ui}` and `tools/sim-cli`, each with an `index.ts` holding only a one-line role comment; `assets/{third-party,art,maps,fonts,audio}/.gitkeep`. There was no placeholder `src/index.ts` to remove. `tools/*/*.ts` added to ESLint `allowDefaultProject` until spec 008 widens tsconfig `include` (remove it then). Verified: typecheck, lint, test, format:check, build pass.
- 008-path-aliases.md — done: `paths` for `@shared|content|sim|brain|minds|safety|persistence|bridge|game|ui/*` in `tsconfig.json` (no `baseUrl`); Vite and Vitest read them via Vite 8's native `resolve.tsconfigPaths: true`; tsx 4.23 reads them natively. `include` is now `src`, `tools`, `vite.config.ts` (tests live in `src`); `@types/node` added to `types`. The temporary ESLint `allowDefaultProject` entries were removed (`projectService: true`). Verified: an `@shared/*` alias probe resolved in tsx, Vitest, the Vite build, and tsc (probe files removed).
- 009-env-config.md — done: Zod 4.6.5; `src/shared/env.ts` with `envSchema`, `parseEnv(raw)` and cached `loadEnv()`. Node reads `process.env`; the browser reads `VITE_`-prefixed keys from `import.meta.env`. Defaults: `BRAIN_PROVIDER=mock`, `OLLAMA_URL=http://localhost:11434`, `LOG_LEVEL=info`; `OLLAMA_MODEL`, `EMBED_MODEL`, `CLOUD_PROXY_URL` are optional with no default (dev model is an open question). Blank values count as missing. Invalid values throw one error listing every bad key. `.env.example` added. Verified by `env.test.ts`; the production bundle inlines `import.meta.env` correctly.
- 010-logger.md — done: `src/shared/logger.ts` `createLogger(scope, { level?, sink? })`, level defaults to `LOG_LEVEL`, lines prefixed `[scope]`. `no-console` is an error everywhere except `src/shared/logger.ts` and `tools/**`. `src/main.ts` now logs the boot message through the logger. Verified: `logger.test.ts` covers level filtering; a stray `console.log` in `src/sim` fails lint.
- 011-seeded-rng.md — done: `src/shared/rng.ts`, sfc32 seeded via splitmix32 (12 warm-up rounds); `createRng(seed)` → `{ next, int (inclusive), pick (throws on empty), state }`, `restoreRng(state)` validates 4 uint32 words. Not used anywhere yet. Verified by `rng.test.ts`: same seed → same sequence; restored state (also via JSON) continues exactly.
- 012-id-helpers.md — done: `src/shared/ids.ts`, branded template-literal types `NpcId`, `ObjectId`, `LocationId`, `FactId`, `MemoryId`, `EventId`, `ConversationId`; constructors (`npcId`, …) throw `TypeError` on a wrong prefix or bad name (name = lowercase letters, digits, `_`, `-`); `isId` guard; pure `nextId(prefix, counters)` → `{ id, counters }` (`mem:1`, `mem:2`, …). Verified by `ids.test.ts`, including `@ts-expect-error` checks that an `ObjectId` or plain string isn't accepted as an `NpcId`.
- 013-result-type.md — done: `src/shared/result.ts` with `Result<T, E>`, `ok`, `err`, `isOk`, `mapResult`; no `any`. Verified by `result.test.ts` (runtime and `expectTypeOf`).
- 014-npm-scripts.md — done: `sim` (`tsx tools/sim-cli/main.ts`, stub prints `sim harness not built yet`) and `check` (typecheck → lint → test) added; `dev`, `build`, `typecheck`, `lint`, `test`, `format:check` exist. The 006 placeholder `sanity.test.ts` was deleted now that real tests exist. Verified: `npm run check` and `npm run sim` pass.
- 015-boundary-lint.md — done: `eslint-plugin-boundaries` 7.2 (v7 `policies` API) + `eslint-import-resolver-typescript`; elements = the ten `src/*` folders plus `tools/*`; `default: "allow"` with `checkAllOrigins: true` (without it package imports aren't checked). Policies: sim ✗ brain/minds/game/ui/phaser/preact; game/ui ✗ brain/minds and ✗ value imports of sim (`import type` allowed); content ✗ everything except shared, content, and sim types (no packages either). `no-restricted-properties` bans `Math.random` and `Date.now` in `src/sim`. Verified with scratch files (removed): every forbidden import was reported for both alias and relative paths, and `@shared/*` and `import type` from sim were not.
- Added 25 unscheduled future-idea specs (`feature-specs/future-ideas/F01–F25`): amnesia/identity storyline in a second village, magic world with monsters, forest/lake/river regions, code-driven combat, trainers and progression.
- Context files written from `Game Plan.md`: project overview, architecture, UI context, code standards, workflow rules, and 439 feature specs in 41 phase folders (now 471 in 42; see session notes) (index at `context/feature-specs/README.md`).

## In Progress

- 002–003 (remaining checklist items in each spec).

## Next Up

- `01-agent-skills` (016–024): tooling skills for phase 0. 017 (existing project skills) is mostly done; only listing them in `.claude/skills/README.md` is left.
- Follow-up: `npm run sim` does not load `.env` (tsx doesn't read it automatically). When the harness starts reading env (12-sim-harness), use Node's `--env-file-if-exists=.env` or similar.
- Follow-up: `.gitignore` contains `.claude/`, which keeps the project skills in `.claude/skills/` out of git. Confirm whether that's intended (ignoring only `.claude/settings.local.json` would keep the skills tracked).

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

- Added a skills phase `01-agent-skills` (016–024: skills README, existing skills, and 7 tooling skills) plus 23 more "Skill:" specs, each placed first in the phase that first uses its tech. That makes 30 skill specs in total, each with verified doc links. Everything from the old 016 onward was renumbered: old 016–439 → new 027–471, and phase folders 01–40 → 02–41. The five existing skills, AGENTS.md, ai-workflow-rules.md, and this tracker were updated to the new numbers. The phase 0 gate is now spec 197 (`12-sim-harness/197-phase0-gate.md`); the worker bridge phase is now `13-worker-bridge`.
- Added root `CLAUDE.md` containing only `@context/AGENTS.md`, so every Claude Code session loads the context instructions automatically. Edit `context/AGENTS.md`, not `CLAUDE.md`.
- 001–003 were changed from manual setup to "scaffold with create-vite, then adjust", and each got a `## Progress` checklist. The target moves from ES2022 to ES2023 to match the scaffold.
- 008 now also covers extending `tsconfig.json` `include` beyond `src` (the scaffold only includes `src`).
