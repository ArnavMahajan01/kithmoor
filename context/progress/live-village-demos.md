# Live 3D inspector and dialogue demonstrations

Date: 2026-10-24
Branch: feature/live-village-demos
Request: show live villagers walking and talking behind inspector/dialogue panels, preserve earlier media, then resume phases 23–31.

## Implementation

`npm run demo:live` opens the full game renderer with a real dedicated worker, standard worker host, navmesh, actor models/animations, conversation rules, bubbles and UI. GameOptions permits a supplied sim-client factory; the ordinary game keeps its default worker. Demo brains and starting positions are explicitly scripted. Capture controls position the real player/camera near Tom, use actual interaction selection, and log worker events plus sampled rendered coordinates. No new prompt or game rules.

Three new recordings: inspector-live, dialogue-live-talk and dialogue-live-offer, each in landscape and portrait. Earlier backdrop recordings remain available. Capture/render sources and timing evidence are retained in ignored socials/video-source and phase video source folders. All footage is labelled scripted. No social image generation, no uploads.

Live inspection exposed thought clouds overlapping speech. Their pin was raised from 2.5 m to 4.2 m above the feet; inspector-only visibility and lifecycle remain unchanged.

## Verification

- Typecheck, lint, production build pass. Existing Babylon chunk warning remains.
- Full suite: 269 files, 2,262 tests passed with two workers.
- Browser: all three captures have no page errors. Inspector recording observed eight NPC lines and two conversations. Actor movement measured between 15.4 and 19.3 metres across the three villagers. Dialogue captures show actual conversation sessions, gift/offer transfer and inventory.
- The development page and its scripted brain are outside the production entry graph.
- Article 34 and T101/R39/I25 are new local drafts. Existing unpublished inspector/dialogue video posts point to live versions, earlier image posts remain fixtures. Socials are gitignored.
- Journal work remains uncommitted and preserved separately; resume spec 308 after this update.

## Final media checks

Six exports verified: inspector 23.83 s, dialogue talk 15.83 s, dialogue offer 26.23 s, each as 1280×720 landscape and 1080×1920 portrait, 30 fps H.264/yuv420p with AAC stereo. Beginning/middle/end frames extracted and inspected locally. The renderer's dialogue detail crop was narrowed to keep its source box within the recording. Social link/media checker passes for all 34 articles and numbered drafts. Existing recordings were preserved.
