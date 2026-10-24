# 329 — Ollama Settings

Spec: [329](../feature-specs/26-settings/329-ollama-settings.md)
Status: Done
Date: 2026-10-25
Branch: feature/26-settings

## What was done

Added URL/model fields, validated Apply, and an independent health-check service behind the bridge. Tests report model and measured latency without replacing the active backend or persisting drafts. Closing the settings tab aborts an active connection check. Added browser-origin help and kept downloads out of scope. Guide updated.

## Verified

Typecheck, lint, build and full suite pass: 281 files, 2,314 tests. Adapter-backed tests cover structured success, network error and invalid URL. Real browser with temporary Ollama: qwen2.5:1.5b answered in 1,432 ms; unreachable localhost port failed in 15 ms; drafts did not persist and page errors were zero. Screenshot inspected. The wrapper stopped its server afterwards.
