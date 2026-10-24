# 302 — Relationships and Opinion of You

Spec: [302](../feature-specs/23-mind-inspector/302-inspector-relationships.md)
Status: Done
Date: 2026-10-24

## What was done

The inspector shows reflection's opinion of the player and relationship phrases from the same feelingWords bands used by prompts, with notes and names. Trust and affection scores are never rendered in player mode.

## Verified

Typecheck, lint and build passed. Full suite: 266 files and 2,253 tests passed. Bridge tests confirm phrase metadata is supplied; refreshing reads current reflection/relationship state.
