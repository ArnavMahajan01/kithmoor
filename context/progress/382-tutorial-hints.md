# 382 — Tutorial Hints

Spec: [382](../feature-specs/31-game-flow/382-tutorial-hints.md)
Status: Done
Date: 2026-10-26
Branch: feature/31-game-flow

## What was done

Added movement/talk/journal/inspector/speed hints with matching context, one at a time,8-second reading windows and explicit dismissal. No focus capture or sim pause. Hints suspend during panels/modals/pause/intro and resume their existing presentation afterward. Checked unique seen IDs persist in settings; defaults remain compatible, denied storage keeps session history. Added Show control hints and explicit reset. Text follows current bindings and inspector access. Updated guide/story/scene/walkthrough/type example.

## Verified

Typecheck/lint/build and full333 files/2448 tests pass. Tests cover persisted history, context, duplicate rejection, remapped keys, nonblocking rendering, temporary-pause suspension and no repeat after remount. Native mock browser initially exposed a hint cleared by a brief pause after being marked; fixed and regression-covered. Final native movement hint appears, persists seen ID, then does not repeat after reload,0 errors. Padded screenshot inspected. No local model inference.
