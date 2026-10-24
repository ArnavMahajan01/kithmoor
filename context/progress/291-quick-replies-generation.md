# 291 — Quick Replies: Generation

Implemented 2026-10-24 on `feature/22-dialogue`.

## What changed

quick-replies@1 requests exactly three strings of at most 60 characters, at player priority, using only recent conversation and the player journal. Old-turn suggestions are discarded.

## Verification

Generation/schema/privacy tests, worker suggestion test, real Ollama produced three valid options.

Shared typecheck, lint, full-suite, production-build, browser and model evidence is recorded in [phase verification](22-dialogue-verification.md).

## Notes

See the [dialogue guide](../../guides/22-dialogue/00-overview.md) for boundaries, commands, failure behavior and retained limitations.
