# 319 — Save from the Worker

Date: 2026-10-24
Status: Done
Branch: feature/25-save-load

The checked save message names a slot. The worker pauses, drains commands received before the save point, validates and serializes the world, posts a fresh paused snapshot and answers saved with slot/data. Serialization errors answer saveFailed rather than leaving the request waiting. Slot schemas are separate from browser storage, so the worker never imports IndexedDB. The main-thread client commits the JSON to SaveStore before resolving, propagates write failures, and closes its store connection on stop. There is no autosave yet.

Typecheck, lint and full suite pass: 274 files, 2,286 tests. Tests cover queued notes included before a tick, a paused clock, checked envelopes, selected-slot persistence, serialization failure and storage rejection leaving the world unchanged. The real-browser worker/IndexedDB test completed in 14 ms in this run, retained the queued note, returned identical stored JSON and a paused snapshot. Only the isolated kithmoor-verification-319 database was used and removed. This is one observed run, not a performance guarantee. Music is not built until phase 29, so concurrent game-music playback remains to be checked then.

Guide, architecture and story updated. Historical bridge save tests now validate the versioned envelope rather than expecting a bare world.
