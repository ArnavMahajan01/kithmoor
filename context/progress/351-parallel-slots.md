# 351 — Parallel Requests

Spec: [351](../feature-specs/28-performance/351-parallel-slots.md)
Status: Done
Date: 2026-10-25
Branch: feature/28-performance

## What was done

Added optional1–16 per-provider max-concurrency environment values, conservative default1, explicit factory option precedence. Worker model reconfiguration retains environment capacity; deterministic harness explicitly stays serial. Local wrapper passes checked OLLAMA_NUM_PARALLEL only to owned servers. Documented Ollama memory/context and llama.cpp --parallel settings from primary docs; no auto-tuning or dedicated llama adapter. brain:parallel retains queue/transport overlap and schema outcomes.

## Verified

Typecheck/lint pass;297files/2373tests pass. Held adapter test verifies2inflight+1queued and explicit1override; owned fake server verifies parallel environment. Real owned Ollama configured2, peak overlappingfetches2, queueinflight2, both responses valid on1attempt633/650ms. Retained runs/bench-parallel-2026-10-25T06-06-53-815Z. Initial unbounded diagnostic output truncated; failed run retained, final diagnostic bounded. Diagnostic-only correction followed by typecheck/lint and successful actualserver rerun; no model quality or throughput claim.
