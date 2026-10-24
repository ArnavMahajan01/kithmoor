# 288 — Free Text Input

Implemented 2026-10-24 on `feature/22-dialogue`.

## What changed

A skinned input has a 280-character limit and counter. Enter and Send submit a conversation-scoped playerSay command; empty submissions are disabled.

## Verification

Input/Enter/counter component test and real browser keyboard check.

Shared typecheck, lint, full-suite, production-build, browser and model evidence is recorded in [phase verification](22-dialogue-verification.md).

## Notes

See the [dialogue guide](../../guides/22-dialogue/00-overview.md) for boundaries, commands, failure behavior and retained limitations.
