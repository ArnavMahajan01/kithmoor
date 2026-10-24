# 323 — Save Migrations

Date: 2026-10-25
Status: Done
Branch: feature/25-save-load

Deserialization dispatches through migrateSave before validating the current envelope. Pure registered steps must advance exactly one version. Missing, failing, looping and unknown future versions return readable errors. No transformation is required for v1 yet. Added an immutable v1 JSON fixture and a hash-preserving load/round-trip test, plus a synthetic multi-step chain test. Future-version rejection explains that the game needs updating.

Typecheck, lint and full suite pass: 278 files, 2,300 tests. Guide updated. No old save is rewritten by reading it.
