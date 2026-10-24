# 287 — Dialogue History

Implemented 2026-10-24 on `feature/22-dialogue`.

## What changed

Snapshot session turns render as a live scrolling log, with player lines right and NPC lines left. Ended-session speech stays visible for the final-line delay.

## Verification

Live-history component test and browser conversation flow.

Shared typecheck, lint, full-suite, production-build, browser and model evidence is recorded in [phase verification](22-dialogue-verification.md).

## Notes

See the [dialogue guide](../../guides/22-dialogue/00-overview.md) for boundaries, commands, failure behavior and retained limitations.
