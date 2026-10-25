# 363 — Mute When Unfocused

Spec: [363](../feature-specs/29-audio/363-mute-on-blur.md)
Status: Done
Date: 2026-10-25
Branch: feature/29-audio

## What was done

Audio settings expose the existing persisted muteUnfocused preference, default on. The checked mix port carries an optional flag, preserving default-on behaviour for old callers. A browser-owned focus controller listens to window blur/focus and document visibility, ramping only the master gain. It never changes bus values or pauses the worker. Cleanup removes listeners before mixer disposal.

## Verified

Typecheck/lint/build pass. Full suite313 files/2410 tests. Native visible-browser check with Playwright focus emulation explicitly disabled:focus loss changes gains[1,0.5,0.7,0.5]→[0,0.5,0.7,0.5], return restores master, persisted opt-out keeps master1 during subsequent focus loss, zero browser errors. Native test reported focus=false and hidden=false, so visibility handling is separately covered by the focused unit test. Initial automated attempts retained always-focused emulation and timed out; this was a verification setup issue. Audio settings screenshot inspected, padding/readability intact. No simulation/model boundary changes.
