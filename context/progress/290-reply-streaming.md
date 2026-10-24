# 290 — Streaming Replies

Implemented 2026-10-24 on `feature/22-dialogue`.

## What changed

Reply-only SSE runs through the existing queue, logger, adapter validation and retry. A conservative leading-say parser withholds incomplete escapes and never displays private fields.

## Verification

Split UTF-8/SSE tests, private-field parser tests, configured-brain test, real Ollama smoke: 24 progressive updates, first at 396 ms and last at 735 ms in the recorded warm run.

Shared typecheck, lint, full-suite, production-build, browser and model evidence is recorded in [phase verification](22-dialogue-verification.md).

## Notes

See the [dialogue guide](../../guides/22-dialogue/00-overview.md) for boundaries, commands, failure behavior and retained limitations.
