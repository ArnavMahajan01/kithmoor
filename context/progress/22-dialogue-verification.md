# Phase 22 dialogue verification

Date: 2026-10-24. Branch: `feature/22-dialogue`. Specs: 286–297.

## Decisions and scope

The author approved completing the whole phase, the existing 1.5 m talk range, deferring the phase 0 gate fixes, a minimal rumor-detail destination ahead of phase 24, three seconds before automatic close, and keeping final offers open until resolved. Remaining implementation choices were delegated. Portraits remain placeholders. The complete journal, safety filters, anger and trading systems remain outside this phase.

## Automated checks

- `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` passed during implementation; the final rerun is recorded below.
- Focused dialogue/guide checks: 12 files / 162 tests passed. Coverage includes split UTF-8/SSE records, incomplete escapes, no private streaming fields, configured queue/log integration, stale replies, duplicate sends, gifts, offers, ownership changes, full inventories, final-line delay, keyboard input, heard-line cap and rumor navigation.
- Prompt snapshot reviewed: `say` must be the first key and `offer` now proposes a transfer. Gift/carrying blocks are conditionally supplied; the player quoting rule is preserved.
- Production build includes a separate sim worker. Existing chunk-size warning remains; app entry measured 564.54 kB (154.55 kB gzip) in this build.

## Real model

Ran `node --import tsx tools/dialogue-smoke.ts` against the installed local `qwen2.5:1.5b` via Ollama. The final recorded warm run produced 24 distinct provisional updates, first at 396 ms and last at 735 ms. Validated final reply:

> Thank you! I'm doing well, thank you. The rope will come in handy for tying up some fishing lines.

The reply used 480 prompt / 67 completion tokens; suggestions used 175 / 50, returning three schema-valid options. No call error. Early runs acknowledged a gift without naming it and sometimes suggested awkward quoted or placeholder text, so the prompt was clarified to name the gift and write complete player utterances. Suggestion relevance remains model-dependent; this is not a quality gate or proof that secrets are protected.

The local-service check initially could not run because automatic approval review reported an account usage limit. After the stated retry time and the author's continuation, review succeeded and the check ran. No dependency or model download was needed.

## Final rerun

Date: 2026-10-24, on `feature/22-dialogue`. `npm run typecheck`, `npm run lint` and `npm run build` pass. `npx prettier --check` on every file this phase added or changed passes (the repository-wide `format:check` still reports 77 older files, mostly reference notes, none from this phase). `npx vitest run --maxWorkers=4`: 265 files, 2,247 tests passed. The build's app entry is 564.54 kB (154.55 kB gzip), unchanged.

## Harness comparison

Before: `/tmp/dialogue-before/2026-10-23-42-e19d7c`. After: `/tmp/dialogue-after/2026-10-24-42-4fd965`.

Both used seed 42, three days, mock brain and the stolen relic. Both made 302 model calls, had zero fallbacks and hallucinations, and ended at world hash `0ac3ec6522bbb4`. The comparison reported no metric delta. The default harness run has no player dialogue; this proves baseline regression stability, not changed-prompt quality. Reply behavior has separate mock integration and real-model smoke coverage.

## Browser and visual checks

Headless Brave with the existing Playwright installation exercised `/ui-preview.html?dialogue`, a real overlay/client/worker/simulation fixture with scripted replies and fixed nearby selection over the existing village backdrop. No console page errors. Checked:

- Enter sends text; a focused suggestion sends with Enter.
- Give opens the item picker and passes the held rope through the real sim.
- A final fishing-rod offer stays open beyond three seconds.
- Accept moves Fishing Rod into the player's actual inventory; the panel closes after its delay.
- Escape closes while the input has focus.
- Desktop, 1.5× scale, fallback art and narrow screenshots inspected.

Visual testing caught and fixed frame-class positioning precedence and inherited scale tokens. The narrow dialogue controls wrap without clipping; the pre-existing narrow HUD layout is not a new mobile design. Preview art/scale switches are dev-only.

## Architecture audit

| Invariant | Result |
|---|---|
| 1: pure deterministic sim | Pass; no new timers, I/O, DOM or randomness in sim |
| 2: model proposes, code validates | Pass; offered names resolve against inventory; Accept uses give |
| 3: schemas and fallbacks | Pass; final replies, quick replies, stream records and worker snapshots validated |
| 4: ticks do not await models | Pass; replies/suggestions run beside the loop |
| 5: knowledge/claims | Existing claim checks preserved; earlier gate fixes remain deferred |
| 6: code-judged mystery | Unchanged |
| 7: UI reads snapshots | Pass; commands own changes, UI owns only presentation/drafts |
| 8: quoted player text | Pass; turns and notes use quotePlayerText |
| 9: closed properties | Unchanged |
| 10: content as data | Unchanged |

## Remaining limitations

The default offline brain still does not invent dialogue; use configured Ollama or the explicit scripted preview. The agreed secret guard, busy-villager and claim-support fixes remain deferred. Headless callers retain immediate offers unless they opt into `deferOffers`. Future load support must clear transient `replyPending` flags. No commit, push or publication was performed.

## Videos (2026-10-24)

Two demos in landscape and vertical (`socials/22-dialogue/videos/`): talking to Tom and Tom offers a fishing rod, with posts T98–T99 and I22–I23. Footage is the real overlay, host and simulation from `/ui-preview.html?dialogue` (scripted replies, fixed nearby villager, no model calls), recorded by `socials/video-source/capture_dialogue.mjs` and composed by `render_dialogue.py` on the unchanged HUD/UI template. All four MP4s decode, H.264 yuv420p 30 fps with AAC stereo (1280 × 720 and 1080 × 1920); frames from each beat inspected. `check_posts.py` passes. No game source changed for the videos.

Noticed while recording: the fishing-rod item icon (`assets/art/icons/fishing-rod.png`, phase 18) is a thin stick about 12 px wide in a 128 px image, so it is barely visible in a satchel slot. The video shows its hover tooltip instead. Redrawing the icon is not part of this phase.
