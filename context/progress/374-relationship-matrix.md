# 374 — Relationship Matrix

Spec: [374](../feature-specs/30-full-cast/374-relationship-matrix.md)
Status: Done
Date: 2026-10-26
Branch: feature/30-full-cast

## What was done

Added FULL_CAST_RELATIONSHIPS data covering Elda/Jory family, Tom/Hollis debt, Bram/Cass friction and other village bonds. No self/player entries; missing pairs remain neutral. Tests compose copies with original profile relationships and verify those originals remain intact. Full-world activation follows377. Updated guide/story/scene/walkthrough.

## Verified

Typecheck/lint and full320 files/2425 tests pass. All source/target IDs, relationship schemas, neutral defaults, player stranger defaults and preserved starter relationships checked. Initial optional-row test typing corrected to handle absent rows. Data-only content/pure sim/import invariants preserved; no model inference.
