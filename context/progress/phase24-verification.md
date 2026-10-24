# Phase 24 final verification and capture preferences

Date: 2026-10-24
Branch: feature/24-journal
Specs: 306–314

## Completed

The journal now presents verified clues, heard rumors, persistent meetings/visits, private notes, reviewed accusations and final endings through the real worker. The guide, story, scene and executable seven-step walkthrough cover the complete flow. The title destination remains the existing state until phase 31 adds its menu.

Private notes were removed from quick-replies@2. Three-day seed-42 scripted harness comparison retained 302 calls, no fallbacks/stalls and world hash 0da69ff2bcb291. Since the headless harness does not generate quick replies, the focused prompt snapshot and private-note exclusion test establish the privacy boundary.

## Author's follow-up

Future videos may last about a minute, with normal simulation speed and readable pauses. Existing exports are preserved. `?relaxed` on the development live demo runs at 1×, gives conversation lines longer waits, and sends Mara to the chapel while Tom and Elda meet at the well. This changes only the explicitly scripted fixture, not production villager behavior. Capture events confirm Mara arrived at the chapel and the other two at the well in both new recordings.

Inspector content now has 24 design pixels of padding and more paragraph/list spacing. Browser inspection found the earlier content had 16 pixels, rather than literally zero. Verified all five tabs at UI scales 1 and 1.5: padding 24/36 pixels, no horizontal overflow. Enlarged panels scroll vertically within their viewport bounds.

The live browser also exposed modal width rules being overridden by shared component CSS. Journal and ending selectors now include `.ui-modal` so the book uses its intended width and the ending fills the viewport. New Game creates a fresh demo client as the ordinary game does, rather than reusing a stopped worker.

## Checks

- Typecheck, lint, production build pass. Existing Babylon chunk-size warning remains.
- Full suite: 271 files, 2,272 tests passed with two workers.
- Browser recordings: zero page errors, actual NPC speech and arrival events. New journal-book and making-a-case sources retain timings and observed worker events.
- Article 35, T102–T103, R40 and I26–I27 are local drafts. No social images generated and nothing uploaded.
- Earlier inspector/dialogue videos and shorter journal draft exports are unchanged. New video names avoid overwriting those files.

## Media checks

New journal-book exports: 59.87 seconds. New making-a-case exports: 49.37 seconds. Both formats are 30 fps H.264/yuv420p with AAC stereo, landscape 1280×720 and portrait 1080×1920. Beginning/middle/end frames and enlarged portrait content inspected. The ending no longer reuses a cropped journal detail inset. Original audio comes from the existing synthesized audio library. Social link/media/style checker passes: 35 articles and 27 Instagram drafts. Capture/render sources and earlier draft exports are retained locally.
