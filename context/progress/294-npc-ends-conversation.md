# 294 — NPC Ends the Conversation

Implemented 2026-10-24 on `feature/22-dialogue`.

## What changed

An NPC final line remains visible for three real seconds. If it also includes a valid offer, the session/panel remain open until the offer is resolved.

## Verification

Fake-timer component test and real browser waiting more than three seconds on a final offer.

Shared typecheck, lint, full-suite, production-build, browser and model evidence is recorded in [phase verification](22-dialogue-verification.md).

## Notes

See the [dialogue guide](../../guides/22-dialogue/00-overview.md) for boundaries, commands, failure behavior and retained limitations.
