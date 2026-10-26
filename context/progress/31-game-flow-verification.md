# Phase31 game flow verification

Date:2026-10-26
Branch: `feature/31-game-flow`
Scope: specs379–386 complete. The author's authorized implementation range23–31 is complete. Real-model quality checks remain explicitly deferred until the external GPU server is available; no local model inference/evaluations were run.

## Implementation

- Static title without a simulation worker; checked latest-save Continue, Settings and desktop-only Quit.
- Random/editable unsigned32-bit starting seed, fixed stolen-relic selection and skippable public-premise arrival. Continue does not repeat arrival.
- Optional contextual hints with checked persistent shown IDs and current bindings. Temporary pause suspends rather than loses a hint.
- Original procedural inn bed; night eligibility and player availability checked by the simulation. Ordinary ten-minute ticks run NPC decisions, conversations and background reflections through06:00. Final awake world autosaves; no player stamina system.
- Two-second skippable morning cards at ordinary05:00 dawn, with load baselines and sleep suppression until the completed night.
- Shared cancel/save-and-return/return-without-save confirmation. Save waits for durable storage; failures keep the run; stale completion cannot leave another world. World disposal terminates the simulation worker.
- Scrollable title/pause credits from22 source entries, covering all retained packs and three fonts, icon authors and derivative notices.

Implementation commits:379 `1c10aab` plus additive new-file correction `de0d898`;380 `17a64ac`;381 `095b8bd`;382 `6375d25`;383 `0e47cd3`;384 `233bf9c`;385 `7f9f764`;386 `9b0c145`. Existing phase branches/history are preserved. No reset, deletion, amend, force push or upload was used.

## Checks

- Final full suite:340 files,2462 tests pass,59.52s. Typecheck, lint and production build pass. Existing large-chunk build warning remains.
- An earlier full-suite run hit the existing scatter-layout test's5s limit while browser/build ran concurrently. A quiet rerun passed without changing that test. Final run also passes.
- Final guide scene/story/walkthrough checks:3 files/111 tests pass. Guides and story are updated; completed-table blank separators are normalized so rows remain a valid Markdown table.
- Layout validation:0 errors/22 existing travel-scale review warnings; original map item IDs/assets retained.
- Native scripted browser checks: actual bed interaction reaches Day2 06:00 with all9 present villagers' reflection jobs done and0 page errors. Ordinary dawn card appears and expires. Save/return/Continue/cancel and return-without-save work across two cycles with0 simulation workers at each title and0 page errors. Credits show23 sections including original work, on both title/pause, with0 title simulation workers and0 page errors. Intro/settings/hints and fixed-seed checks are in the individual records.

## New media and copy

Article43: `socials/31-game-flow/43-a-night-at-the-inn.md`. New varied drafts T118–119, R48 and I34, with concrete night/rest and unfinished-case hooks. Earlier posted drafts and exports are unchanged. No social image generation, publication or upload.

Capture: `socials/video-source/capture_game_flow.mjs`; renderer: `render_game_flow.py`. Source video, tapped game audio and timing metadata are retained under `socials/31-game-flow/videos/source/`.

The main clip records105.070s of title/seed/intro, distributed live villagers, Pip/Jory conversation, quit confirmation, Continue and credits. The rest clip records14.448s including the actual product night skip. Both scripted sessions report0 page errors. Footage is normal1× and unaccelerated; authored-zone visits are capture controls. The bed's fast overnight simulation is the product feature. Source decisions are mock/scripted, not model-quality evidence. The first capture attempt waited for an intro button whose label had already changed to Begin investigation; its raw video is retained and the capture selector was corrected.

Final exports:

| File | Duration | Picture | Audio |
|---|---|---|---|
| `socials/31-game-flow/videos/twitter-game-flow.mp4` |124.20s|1280×720,30fps,H264 High,yuv420p|AAC LC,44.1kHz stereo|
| `socials/31-game-flow/videos/instagram-game-flow.mp4` |124.20s|1080×1920,30fps,H264 High,yuv420p|AAC LC,44.1kHz stereo|

Both audio decodes:124.1803s, peak0.537001, RMS0.0925792, no clipping. Captured actual credited CC0 game output, fixed3× export gain, no replacement soundtrack. Export metadata is retained beside the source clips. Final frames at1,24,57,73,97,113s were inspected in each layout: intro, conversation, padded confirmation, credits and morning card fit. Social link/post checks pass across43 articles,142 Twitter blocks,47 Reddit posts and34 Instagram posts.

## Deferred work

The phase0 repaired quality gates, new-profile behavior assessments367–373 and full-cast quality batch378 remain pending on the external RTX5090/Ollama server. The author explicitly prohibited running them here until the server is available. Offline tests, scripted live captures and exact mock replays do not substitute for those quality results. No code beyond phase31 was implemented.
