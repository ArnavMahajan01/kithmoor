# 336 — Blocklist Filter

Spec: [336](../feature-specs/27-safety/336-blocklist-filter.md)
Status: Done
Date: 2026-10-25
Branch: feature/27-safety

## What was done

Added a short category-labelled blocklist, Unicode/case/diacritic/zero-width and basic leetspeak normalization, word-boundary matching with spacing/punctuation and repeated letters, and the asynchronous ContentFilter adapter. Ordinary village words retain their boundaries. No model calls or live integration yet. Guide and walkthrough updated.

## Verified

Typecheck, lint and full suite pass: 285 files, 2,327 tests. Tests cover obfuscated and punctuated variants, a full-width form and ordinary words that would be false positives under substring matching. Fixed punctuation handling so a trailing exclamation remains a boundary. No sim or prompt changes.
