# 309 — People Tab

Spec: [309](../feature-specs/24-journal/309-journal-people.md)
Status: Done
Date: 2026-10-24

## What was done

Confirmed player conversations record metPeople ids once in journal state alongside the conversation-started event. The bridge builds cards from public profile metadata with usual home-place and related player-known clues/heard rumors. No portraits beyond text placeholders.

## Verified

Typecheck, lint, production build and all 2,263 tests pass. New sim test confirms first meeting, immutability and deduplication. The new serialized journal field intentionally changes world hashes; repeated same-seed runs remain deterministic.
