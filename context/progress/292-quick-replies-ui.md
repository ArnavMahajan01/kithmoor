# 292 — Quick Replies: UI

Implemented 2026-10-24 on `feature/22-dialogue`.

## What changed

Validated options appear as parchment chips under the input. They are native buttons, send the selected line, and disappear while a reply or offer is pending.

## Verification

Component chip test and browser keyboard focus/Enter activation.

Shared typecheck, lint, full-suite, production-build, browser and model evidence is recorded in [phase verification](22-dialogue-verification.md).

## Notes

See the [dialogue guide](../../guides/22-dialogue/00-overview.md) for boundaries, commands, failure behavior and retained limitations.
