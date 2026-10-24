# 310 — Places Tab

Spec: [310](../feature-specs/24-journal/310-journal-places.md)
Status: Done
Date: 2026-10-24

## What was done

Persistent visitedPlaces starts at the player spawn and records both real-time zone arrivals and completed headless walks, once per location. Places cards show descriptions and related known clues, without a map. NPC travel never adds player visits.

## Verified

Typecheck, lint, build and all 2,264 tests pass. New sim test covers both arrival paths, unchanged original state and exclusion of NPC travel. Visit updates accompany existing arrival events. Added serialized visit data intentionally changes world hashes while preserving deterministic replay.
