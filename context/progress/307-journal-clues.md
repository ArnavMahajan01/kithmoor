# 307 — Clues Tab

Spec: [307](../feature-specs/24-journal/307-journal-clues.md)
Status: Done
Date: 2026-10-24

## What was done

Checked journal view adds statements only for true clue-marked facts the player knows. Clues show verified icon/word/colour and source/day, with no linking.

## Verified

Typecheck, lint and build passed. Full suite rerun: 269 files and 2,261 tests passed. Initial four-worker run timed out in two unrelated map tests; both passed individually, then the complete two-worker suite passed. A stale shell fixture missing clueDetails was fixed. Focused tests verify filtering false/unknown facts and displaying a clue's source/day.
