# 289 — NPC Typing Indicator

Implemented 2026-10-24 on `feature/22-dialogue`.

## What changed

Reply-pending state shows pulsing dots or provisional text, disables sending, and prevents overlapping reply calls. Reduced motion stops the pulse.

## Verification

Delayed-reply worker test, component pending test, scripted browser delay.

Shared typecheck, lint, full-suite, production-build, browser and model evidence is recorded in [phase verification](22-dialogue-verification.md).

## Notes

See the [dialogue guide](../../guides/22-dialogue/00-overview.md) for boundaries, commands, failure behavior and retained limitations.
