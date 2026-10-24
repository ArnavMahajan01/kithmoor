# 295 — Give from Dialogue

Implemented 2026-10-24 on `feature/22-dialogue`.

## What changed

Give opens held-item slots, rechecks the current nearby target, and sends give. Successful gifts since the last reply appear in its Just received prompt block.

## Verification

Worker gift-prompt test, browser picker, real Ollama reply explicitly mentioning the rope gift.

Shared typecheck, lint, full-suite, production-build, browser and model evidence is recorded in [phase verification](22-dialogue-verification.md).

## Notes

See the [dialogue guide](../../guides/22-dialogue/00-overview.md) for boundaries, commands, failure behavior and retained limitations.
