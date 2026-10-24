# 316 — Save Schema

Date: 2026-10-24
Status: Done
Branch: feature/25-save-load

Added the strict version-1 SaveSchema and complete WorldSchema. Reuses sim schemas for every existing validated concept, checks remaining plain state shapes, runs world invariants and verifies graph reverse edges. Saved-at wall time stays in the persistence envelope. Four unsigned RNG words and day/location/mystery metadata must agree with the enclosed world. Optional embeddings reuse the existing model-bound cache schema. No storage introduced.

Created the phase guide, story, visual scene and executable validation walkthrough. The walkthrough initially referenced schema constants as code-graph functions; corrected those references to the actual starting-world and invariant-check functions.

Typecheck and lint pass. Full suite after the correction: 272 files, 2,276 tests passed. Focused tests accept a created mystery world and reject malformed nested state, missing graph links, mismatched RNG and metadata.
