# 379 — Title Screen

Spec: [379](../feature-specs/31-game-flow/379-title-scene.md)
Status: Done
Date: 2026-10-26
Branch: feature/31-game-flow

## What was done

Normal startup now boot/loading/title without starting the simulation. New static padded Preact title uses existing frames/fonts, reads checked save metadata through a short-lived database connection and chooses newest valid slot. New Game enters the world; Continue pauses startup, builds renderer/load listeners, restores chosen slot and resumes. Failed loads return to title with an error. Quit is available only from an explicit desktop host callback. Existing dev tools retain direct world startup; labelled title fixture uses mock decisions. Added guide/story/scene/walkthrough and lifecycle/menu tests.

## Verified

Typecheck/lint/build pass; full327 files/2439 tests pass. Native mock-only browser verifies Settings/New Game/Continue, saved Well location restored and0 simulation workers on initial title and after returning. A temporary blob asset-decoder worker is distinguished from the sim worker. Browser0 errors, inspected padded title/Continue screenshots. Test fixes: four-step walkthrough minimum and void promise annotation. No local model inference; no animated background. Existing large-chunk warning only.
