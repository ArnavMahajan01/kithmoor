# 296 — NPC Offers

Implemented 2026-10-24 on `feature/22-dialogue`.

## What changed

The graphical worker defers valid offers into session state. Accept rechecks ownership, location and capacity through give; Decline keeps ownership. Final offers end only after resolution.

## Verification

Deferred-offer, changed-ownership, full-inventory, duplicate-accept tests and browser confirmation that the accepted Fishing Rod appears in inventory.

Shared typecheck, lint, full-suite, production-build, browser and model evidence is recorded in [phase verification](22-dialogue-verification.md).

## Notes

See the [dialogue guide](../../guides/22-dialogue/00-overview.md) for boundaries, commands, failure behavior and retained limitations.
