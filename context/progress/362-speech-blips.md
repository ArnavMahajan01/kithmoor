# 362 — Speech Blips

Spec: [362](../feature-specs/29-audio/362-speech-blips.md)
Status: Done
Date: 2026-10-25
Branch: feature/29-audio

## What was done

Added optional checked profile voicePitch0.5–2, with Mara1.15, Tom0.8 and Elda1.4; older profiles default to1. Runtime bubble line IDs distinguish identical successive lines. After screen projection, the renderer forwards newly revealed text and actual audible/visible status to a cached40ms clip controller. One cue maximum per120ms per NPC, no repeats/whitespace/hidden-text catch-up. Load resets cursors and disposal ignores late decode. No TTS or prompt change.

## Verified

Typecheck/lint/build pass. Full suite312 files/2409 tests. Unit tests verify three distinct profile rates, reveal deduplication, rate cap across line gaps, hidden/completed text, reset/disposal and profile validation. Native High-preset fixture records12 real speech sources at approximately0.8 and1.4 as Tom/Elda speak at the well, duration0.03917s after native resampling, zero browser errors; screenshot inspected. Initial Low-preset capture timed out before dialogue, retained as fixture timing evidence. Invariants: profile presentation data only, no new sim branches or model access.
