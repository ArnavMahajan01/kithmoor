# Phase 20 HUD — implementation and verification

2026-10-23, branch `feature/20-hud`.

Specs 273–279 are implemented (279 after a pause, below). Existing enamel frames, Fredoka typography, icons, palette and primitives are reused. No art assets or shared design styles were changed. Ready-message names now travel with the sim client to the UI feed.

- Typecheck and lint pass.
- Production build passes, with the existing large-chunk advisory.
- Full suite: **257 files, 2,192 tests passed**. The initial sandbox run could not bind local HTTP servers; the authorized run with localhost access passed.
- Six new HUD tests exercise snapshot clock/location/speed, all five shortcuts, typing/modifier guards, pause/resume ownership, clock icons, production error sanitization and forced worker error toasts.
- Headless Brave browser: inspected the live village at 1280×720 and 390×844. Confirmed the menu opens, clock stays fixed while open, and resumes after closing. Screenshots in `/tmp/npc-hud.png`, `/tmp/npc-hud-pause.png`, `/tmp/npc-hud-small.png`.
- Browser inspection found the shared frame stylesheet overriding HUD positioning; fixed only the HUD selectors. Narrow layout places the location below the clock/speed group.
- NPC motion's existing snapshot-speed integration is covered by the passing renderer tests. No real-Ollama walking test was performed in this change.

## Spec 279, the model status dot (finished later the same day)

279 was paused because it left three things open: how reachability is measured, when green becomes amber, and what to show before a result or with the offline brain. The author told me to go ahead with my proposal. Record: [279](279-brain-status-indicator.md). Summary: the brain queue now counts calls in a row that could not reach the model; the worker posts a `modelStatus` message every 2 s and sends a tiny health probe after 30 quiet seconds (10 s while down); the HUD shows a green, amber, red or grey dot with an icon and words for each state.

- Real Ollama check, two runs: red 23 s and 13 s after stopping `ollama serve`, green 7 s and 13 s after starting it again.
- Typecheck, lint and the full suite pass (numbers in the checks below).

## Checks after 279

- `npm run typecheck` and `npm run lint` pass. Prettier is clean for every file this phase touched (seven older files in `src/game/map` and `player-actor.test.ts` were already unformatted and were left alone).
- Full suite with `npm test -- --maxWorkers=4`: **259 files, 2,219 tests passed**. (As in earlier phases, the default worker count can time out `navmesh.test.ts` under load.)
- `npm run build` passes. App entry 551.94 kB (150.77 kB gzip), up from 543.70 kB (147.59 kB gzip) after phase 19; CSS 52.32 kB (8.09 kB gzip).
- `check-invariants`: the sim is untouched; `src/ui` and `src/game` import sim code as types only; no `fetch` outside `src/brain`.
- Real Ollama, in headless Brave on `npm run dev` (`qwen2.5:1.5b`): green while Ollama ran, red 23 s (first run) and 13 s (second run) after `ollama serve` was stopped, green 7 s and 13 s after it was started again; no console errors. Screenshots inspected.

## Still stubs, by design

Action bar and Save/Load/Settings/Quit to Title remain stub handlers as explicitly permitted by 275/276. They show a short unavailable notification, without opening future panels or altering game state.

Local social drafts (nothing published): article 30, T91–T93, R35, I16–I17 in `socials/20-hud/`, with four videos (two clips, landscape and vertical) in the phase 19 template with a new "shown at 3x" badge. In the filmed dot run the dot turned red 13.0 s after Ollama was stopped and green 13.2 s after it was started, found frame by frame in the recording.

No commits or publication.
