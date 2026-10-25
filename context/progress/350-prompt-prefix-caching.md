# 350 — Prompt Prefix Caching

Spec: [350](../feature-specs/28-performance/350-prompt-prefix-caching.md)
Status: Done
Date: 2026-10-25
Branch: feature/28-performance

## What was done

Split static profile from mutable persona state; decision, turn, reply, referee and reflection systems precede changing context. Output schemas and quoting remain unchanged. Versions decision@9, turn@5, reply@6, referee@4, reflect-questions@4, reflect-insights@5, plan-day@5; quick-replies@4 unchanged. Reviewed fifteen snapshot updates. Worker uses cancellable warm-up before health; clock steps continue. Existing native keep_alive30m and owned-server residency remain, with no custom cache server. Added bench:prefix with real schema calls and retained logs.

## Verified

Typecheck/lint pass;297 files/2369 tests pass. Prefix regression changes place, partners, needs, gifts and days without changing the system. Six qwen2.5:1.5b calls before:1257ms first/807ms repeat median;after:1604/997ms, all valid on first attempt. Repeats improved within each run; overall edit did not beat baseline. Full prefix stable1614chars vs420 shared before; no backend cache-hit claim. Results runs/bench-prefix-before-2026-10-25T02-21-45-136Z and after-2026-10-25T02-28-02-602Z. Same-seed3day mock246→239calls,zero fallbacks/stalls,requiredclues0/4both;hash04ce326648334a→1e3061a3641f2e (mock length-based RNG, no quality claim). Real injection14/20→17/20; three out-of-character failures retained, no literal canary. Runs5f0bc7→304e6f;eval02-16-33-855Z→02-28-23-615Z.
