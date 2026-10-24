# 317 — Serialize and Deserialize

Date: 2026-10-24
Status: Done
Branch: feature/25-save-load

Added serializeSave(world) returning Result<string, string> and deserializeSave(json) returning Result<Save, string>. Both use the checked versioned envelope. Invalid JSON and validation failures return readable errors. Serialization accepts an optional injected saved timestamp and model-bound embedding cache, while real time stays outside world state. No compression or storage.

The progressed-world round trip preserves hashWorld, journal notes, optional embedding vectors and the next twelve RNG draws, and leaves the original world unchanged. A mystery-free world round-trips too. The guide, story and six-step executable walkthrough include the real serializers.

Typecheck, lint and full suite pass: 273 files, 2,279 tests. The prior schema tests cover malformed nested state, mismatched metadata and RNG.
