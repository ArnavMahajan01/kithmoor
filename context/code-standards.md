# Code Standards

## General

- Keep modules small and single-purpose.
- Fix root causes — do not layer workarounds.
- Do not mix unrelated concerns in one module, scene, or component.
- Respect the system boundaries and import directions defined in `architecture-context.md`.

## Time and Space Complexity

- Choose the algorithm and data structure with the lowest time and space complexity that keeps the code correct, deterministic, and readable. Reaching the lower bound for the problem is the goal; e.g. building from N items is at least O(N), so aim for O(N) or O(N log N).
- Look things up by id with a `Map` or `Set` (O(1)), not by scanning an array (O(N)). No nested loops over the same collection (O(N²)) unless N is fixed and tiny, and say so in a comment.
- Don't copy data you don't need to. Allocate once, reuse where it stays pure, and avoid building intermediate arrays in loops.
- Code that runs every tick, per NPC, or per event is the hot path: keep it at O(1) or O(log N) per call, and precompute anything derived from static content (graphs, lookup tables) once instead of on every call.
- Determinism and correctness win over speed. A sort that makes iteration order stable (O(N log N)) is required even when an unsorted O(N) version would be faster.
- For any function that isn't O(1), state its time and space complexity in its doc comment (e.g. `Time O(L + E log E), space O(L + E).`).

## TypeScript

- Strict mode is required throughout the project.
- Avoid `any`; use explicit interfaces or narrowly scoped types. Use `unknown` for untrusted input and narrow it.
- Validate unknown external input at system boundaries with Zod before trusting it: model output, worker messages, save files, env vars, village scene node names and their custom properties.
- Read environment variables only through `loadEnv()` in `src/shared/env.ts` (browser keys use the `VITE_` prefix).
- Log through `createLogger(scope)` from `src/shared/logger.ts`; `console.*` is a lint error outside the logger and `tools/`.
- Import across folders with the path aliases (`@shared/*`, `@sim/*`, …). Import boundaries are enforced by `eslint-plugin-boundaries` in `eslint.config.js`.
- Use `interface` for object contracts; use discriminated unions for events, actions, and messages.
- Prefer returning a `Result` over throwing for expected failures (rejected action, invalid model output).

## Simulation (`src/sim`)

- Pure functions over plain data. A function takes state and input and returns new state and events.
- No `Math.random` — use the seeded RNG from `src/shared/rng.ts`, passed in explicitly.
- No `Date.now` or timers — use the game clock.
- No imports from `@babylonjs/*`, `preact`, DOM globals, `src/brain`, or `src/minds`.
- Every state change emits a typed event.
- IDs are stable strings (`npc:mara`, `obj:relic`, `loc:river`), never array indexes. Build them with the helpers in `src/shared/ids.ts`; the name after the prefix is lowercase letters, digits, `_`, or `-`. Runtime IDs come from `nextId` counters, never UUIDs or timestamps.

## Minds and Prompts (`src/minds`)

- Each prompt is a pure builder function in `src/minds/prompts/` that returns `{ system, messages }` (it may also return extra facts such as the token count and what was dropped) and exports a `PROMPT_VERSION` string.
- Each model call has a Zod schema for its output, defined in `src/minds` beside the code that uses it (the decision's is `src/minds/decide/schema.ts`, the referee's `src/minds/referee/schema.ts`).
- A model's output is a proposal. Names are resolved to ids in code, steps are pre-checked against the world's rules, and only what passes is applied. Villagers' fixed profiles are passed in as a `Cast`, not stored in the world.
- A referee verdict may only change properties from the closed vocabulary, only on things within the villager's reach, and never create, delete, or move anything; whatever else it asks for is ignored and reported. Every refusal (`action_rejected`) is flagged `memorable: true`.
- Memory records, merging, pruning, reflection jobs and relationships are pure sim code (`src/sim/memory`, `src/sim/relationships.ts`). Embeddings, retrieval and reflection calls live in `src/minds`. Background work (reflection, importance scoring) runs at `background` priority and never holds up a decision; its results are applied in villager id order.
- An async step that waits on the model has an `…On(ref: WorldRef)` form: after every await it reads the world from `ref.get()` and writes its result back with `ref.set()` in one synchronous stretch, never across an await. The `(world) => Promise<world>` form wraps it with `onPrivateWorld`. Add both forms for any new async minds step the game loop runs.
- Relationship scores reach prompts only as words, never numbers.
- Player text is inserted only through the shared quoting helper, never concatenated into instructions.
- Keep prompts short. Measure token counts; do not add context blocks without a reason in the spec.

## Brain (`src/brain`)

- All model calls go through `Brain.think`. No direct `fetch` to a model server anywhere else.
- Adapters speak the OpenAI-compatible API unless the backend cannot.
- Every call is cancellable via `AbortSignal` and has a timeout.
- Failures are returned as `BrainError` values (see `src/brain/errors.ts`), never thrown. Throwing is for setup bugs only, such as `createBrain` with a missing model name.
- Code that needs Node (`node:fs`, `node:http`) lives in its own file and is not exported from `src/brain/index.ts`, so the browser build never bundles it.
- Tests never call a real model: use `createMockBrain`, a stubbed `fetch`, or the fake Ollama server.

## Game (`src/game`)

- Game states are thin: they compose systems (village, actors, bubbles, camera, input) from their own modules.
- Never compute game rules in Babylon code. If it changes the world, it is a command to the sim.
- Import Babylon from deep paths in `@babylonjs/core` (never the package root) so the bundle tree-shakes; keep every `@babylonjs/*` package on the same version.
- Dispose what you create (meshes, materials, textures, observers) when a state ends; freeze what never moves.
- Every frame is shared with the local model's GPU work: heavy effects (shadows, grass, post-processing, point lights) go through `graphics-settings.ts` and can be turned off, and their cost is measured.
- Models are `.glb`, optimised with glTF Transform, 1 unit = 1 metre, and self-contained (textures embedded), so the hashed production build never loses a texture. Model urls come from `src/game/assets/manifest.ts`, or, for the models a layout places, from the catalog through `src/game/map/model-urls.ts`.
- A village is a layout (`src/game/map/layout.ts`) built by `createLayoutScene`: one template per model and one thin instance per placed item, never one mesh per item.
- Register Babylon loaders with `registerBuiltInLoaders()` (`@babylonjs/loaders/dynamic`), so loader code downloads only when a file needs it.
- Game state is passed in through the `GameContext` and a state's own services (the world state's sim client), never module-level globals.

## UI (`src/ui`)

- Use tokens from `src/ui/styles/tokens.css` — no hardcoded colors. Write sizes as `calc(N * var(--u))`, never a bare `px`, so `--ui-scale` scales them.
- Components render state and emit intents; no game logic in components. They read the village only through the hooks in `src/ui/sim-context.tsx` and import sim code as types only.
- UI state is `@preact/signals` in `src/ui/state.ts`; no game truth in it.
- Follow the radius and border rules in `ui-context.md`. Panels, buttons, slots, tabs and chips are drawn with the frame classes in `frames.css`, not with ad-hoc borders.
- Function props are properties (`onClose: () => void`), DOM types come from `preact` (not `JSX.*`), and cleanup that must run as a component goes uses `useLayoutEffect` (Preact 11 delays a passive effect's cleanup until after the next paint). See the `preact` skill.
- Every control is keyboard-reachable with a visible focus ring and an accessible name; motion uses the `--motion-*` tokens so reduced motion turns it off.
- Component tests opt in to happy-dom with `// @vitest-environment happy-dom` and use `src/ui/test-utils.tsx`.

## Testing

- Every `src/sim` module ships with Vitest unit tests.
- `src/minds` prompt builders have snapshot tests; model-dependent behavior is tested with the `mock` brain.
- Do not call a real model in unit tests.
- Harness runs (`npm run sim`) are the integration test for behavior quality.

## Guides (`guides/`)

The guides explain how the finished code works, in plain language, for a reader who did not write it. They are part of the code: **a change is not finished until the matching guide is updated.**

- When you add, change, rename, move, or remove a function, module, content file, event or property, or a control on the dev viewer, update the guide that covers it **in the same change**. That means its behavior, the files and function names it points to, any numbers or example output, the tables, and the file map in `12-file-map-and-glossary.md`.
- A new area of code gets a new guide file (or a new section in the right one). A new phase gets a folder `NN-phase-name/` with a `00-overview.md` summary, and an entry in `guides/README.md`.
- Every guide starts with a `Covers:` line (the specs it describes) and a `Last updated:` date. Change the date when you change the guide.
- Link to files by path and name functions by name. **Never use line numbers**; they go stale.
- Explain the *why* and the *method* (the strategy used, its cost), not just what the code does. Keep a worked example where it helps.
- The dev tools are documented too: `guides/dev-tools/viewer.md` for the browser page (every panel and control, how a click flows through the code) and `demo.md` for the terminal walkthrough. Changing either means updating its guide.
- **The guide story.** [guide-story.md](guide-story.md) says, for every guide in reading order, what it adds, builds on, changes and leads to. Adding, renaming or removing a guide file means adding, renaming or removing its entry in the same change (`tools/guide-map/story.test.ts` fails otherwise). A change that alters how parts fit together (a new hook into `tick` or `performAction`, a new prompt block, a new world field) also updates the `Changes` and `Leads to` lines of the entries it touches. A new guide also needs a scene in `tools/guide-map/scenes.ts` (what it switches on in the visual village, what it improved, what is not there yet, what to try); a test checks this too.
- **Walkthrough and quiz.** Every guide in the story has a walkthrough in `tools/guide-map/walkthroughs/` (4–8 steps that run one example on the real code, each naming the functions doing the work as `path#name`) and 2–3 questions. `walkthroughs.test.ts` runs every walkthrough and fails if one is missing, breaks, names a function that no longer exists, or has a malformed question. When code changes what a walkthrough shows, update its step text and questions in the same change; read its real output, don't assume it. The **Types & examples** tab shows real values from `tools/guide-map/samples.ts`, keyed `path#TypeName`: renaming or moving a type there fails `samples.test.ts` until its key is updated, and a new type the game keeps as data deserves an example. A step that changes the village also returns the `world` after it, so the **Animated** tab can play it on the map (its code-flow side comes from the functions the step names). The **Code graph** tab is built from the code, so it needs nothing by hand, but a guide's source links decide which files it draws.
- Check before finishing: every link resolves, and every function or constant a guide names still exists in the code.

## Content (`src/content`)

- Content files export typed data validated by the same Zod schemas the sim uses.
- No logic in content files beyond simple composition.

## File Organization

- `src/shared/` — ids, rng, result, logger, env.
- `src/sim/` — simulation state, actions, events, rules.
- `src/content/` — game data.
- `src/brain/` — model access.
- `src/minds/` — prompts and model-driven NPC behavior.
- `src/safety/`, `src/persistence/`, `src/bridge/`, `src/game/`, `src/ui/` — as named.
- `tools/` — command-line tools.
- Tests live next to the code as `*.test.ts`.
- File names are kebab-case and named after the responsibility they contain, not the technology.

## Scripts

- `npm run demo:live` — full 3D inspector/dialogue demonstration with scripted brains, real worker, navmesh and actors (dev only)
- `npm run dev` — Vite dev server
- `npm run build` — production web build
- `npm run typecheck` — `tsc --noEmit`
- `npm run lint` — ESLint
- `npm test` — Vitest (`npm run test:watch` for watch mode)
- `npm run check` — typecheck, lint, and test in sequence
- `npm run format` / `npm run format:check` — Prettier
- `npm run sim -- [args]` — headless harness: `--days --seed --brain mock|ollama --mystery --out --player-script --interactive --replay <runDir> --quiet`; each run writes `runs/<date>-<seed>-<id>/` (`--help` lists everything)
- `npm run sim:ollama -- [args]` — the harness with the Ollama model, starting Ollama if needed and stopping it after
- `npm run sim:batch -- --seeds 1..10 --days 30 [args]` — the same run over several seeds, one table, and the phase 0 gate lines
- `npm run sim:compare -- <runA> <runB>` — metric means for two runs or two batches, and the change
- `npm run demo -- [--seed N]` — short scripted tour of the world model's parts (the harness is the way to run the village over days)
- `npm run map:build` — builds `assets/maps/village.glb` and `village.blend` with Blender (on the PATH, or `BLENDER=<path>`), optimises it with glTF Transform and checks it (spec 218)
- `npm run map:check -- [file]` — checks a village `.glb` against the scene conventions and the content
- `npm run map:to-layout` — writes `assets/maps/village.layout.json` from the old village script (its Kenney pieces and land into the model library), with three cottages replaced by the art kit's homes (spec 220d)
- `npm run art:build -- [name ...]` — builds our own models from `tools/art/<category>/build_<name>.py` in Blender, optimises and measures them into `assets/models/` and the catalog (spec 220c)
- `npm run art:check` — checks every catalog model: file, triangles and size, budget, credit, source
- `npm run editor` — the map editor (dev only): edits `assets/maps/*.layout.json` with the game's renderer (phase 15b)
- `npm run import:model -- inspect|commit <id>` — the editor's model import, run by the editor on files it staged in `assets/third-party/.incoming/<id>/` (spec 220j)
- `npm run ui:preview` — dev-only page (`ui-preview.html`) showing every overlay component at two scales, the fonts and icons, and a composed sample screen over the village
- `npm run ui:options` — dev-only page comparing the three frame-style options (spec 262b)
- `npm run ui:art -- [--icons <game-icons checkout>] [--options]` — draws the UI frames (and recolours the icons, and writes the comparison art) into `assets/art/ui/` (`tools/ui-art/`)
- `npm run worker:page` — dev-only browser page that starts the sim worker through the sim client and logs `ready`, snapshots, events and the thinking set to the console (never in the production build)
- `npm run viewer` — dev-only browser page that draws the world and lets you poke it (temporary; never in the production build)
- `npm run brain:ping` — asks the configured Ollama model for one structured reply (reads `.env`; starts Ollama if needed and stops it after)
- `npm run embed:ping -- [--a "text"] [--b "text"]` — embeds two sentences and prints their cosine similarity (needs `EMBED_MODEL`; same start/stop as above)
- `npm run eval:referee -- [--case id]` — asks the configured model the 22 referee cases in `tools/fixtures/referee-cases.json` and prints a table and an agreement score (calls a real model; not part of `npm test`; same Ollama start/stop)
- `npm run viewer:ollama` — the viewer with Ollama running beside it; Ollama stops when the viewer does
- `npm run ollama:stop` — stops any `ollama serve` on this machine (for one left behind by a hard kill)

Art-library bridge pieces tagged `bridge` use the supplied river-art brief's 20,000-triangle ceiling through `triangleBudget`; ordinary `path-piece` models retain 4,000. Whole terrain/crop patches use the existing `land` category.
