# 293 — End Conversation

Implemented 2026-10-24 on `feature/22-dialogue`.

## What changed

Goodbye and Escape send endConversation, dismiss the panel, cancel the active reply and discard late output. No penalty or extra closing-line call is added.

## Verification

Worker late-reply/duplicate-send test, input Escape component test and browser Escape check. The NPC is released to think again.

Shared typecheck, lint, full-suite, production-build, browser and model evidence is recorded in [phase verification](22-dialogue-verification.md).

## Notes

See the [dialogue guide](../../guides/22-dialogue/00-overview.md) for boundaries, commands, failure behavior and retained limitations.
