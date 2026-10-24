# 326 — Settings Store

Spec: [326](../feature-specs/26-settings/326-settings-store.md)
Status: Done
Date: 2026-10-25
Branch: feature/26-settings

## What was done

Added the versioned Zod settings schema, localStorage read/write helpers and signal-backed store. Corrupt or unavailable storage falls back without overwriting old bytes. Validated updates remain usable for the session if persistence fails. No controls or game application yet. New guide, story, scene and four-step executable walkthrough added.

## Verified

Typecheck, lint, production build and full suite pass: 279 files, 2,306 tests. Tests cover round trip, invalid and future data, denied reads, failed writes and invalid updates. The first sandboxed suite could not bind existing loopback fixtures; the authorized run passed. No sim or model behavior changed.
