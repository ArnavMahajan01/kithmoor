# 297 — Overheard Speech Log

Implemented 2026-10-24 on `feature/22-dialogue`.

## What changed

A collapsed log keeps the last 20 NPC lines heard at the player location. Checked rumor links open a minimal unverified-rumor detail modal; J opens the rumor list.

## Verification

20-line cap/journal-link worker test and rumor-detail component test. The rest of phase 24 remains deferred.

Shared typecheck, lint, full-suite, production-build, browser and model evidence is recorded in [phase verification](22-dialogue-verification.md).

## Notes

See the [dialogue guide](../../guides/22-dialogue/00-overview.md) for boundaries, commands, failure behavior and retained limitations.
