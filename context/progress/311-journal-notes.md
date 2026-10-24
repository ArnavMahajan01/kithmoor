# 311 — Player Notes

Spec: [311](../feature-specs/24-journal/311-journal-notes.md)
Status: Done
Date: 2026-10-24

## What was done

Notes tab accepts up to 50 private notes of 500 characters through a checked addNote command. Sim trimming/quota rules apply even outside the UI. Notes remain plain journal strings for saves. Generic narrated acknowledgment contains no note text. Removed notes from quick-reply payload and bumped quick-replies@1 to @2.

## Verified

Typecheck, lint, build and 2,266 tests pass. Tests cover quota, length, JSON preservation, generic events and explicit exclusion of private text from the prompt. New prompt snapshot reviewed: turns, clues, rumors only. No journal.notes reads remain in minds/brain.

Before/after: seed 42, three days, mock brain. Both 302 calls, no fallbacks/stalls/hallucinations, same final world hash 0da69ff2bcb291. Comparison in /tmp/npc-notes-compare.log, runs in /tmp/npc-notes-before and /tmp/npc-notes-after. Headless harness does not generate quick replies, so privacy is established by the direct prompt test, not these behavioral metrics.
