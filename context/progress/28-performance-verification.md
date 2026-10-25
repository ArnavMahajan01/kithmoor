# Phase 28 verification

Date: 2026-10-25. Branch: feature/28-performance. Specs 347–356.

Typecheck/lint pass; full suite304files/2393tests. Production build passes at355; the subsequent benchmark is Node tooling and checked guide examples. Existing large-chunk warning remains. No branches/history/files were removed or force-updated. Older media is preserved.

| Invariant | Result | Evidence |
|---|---|---|
| 1 Pure deterministic simulation | Pass | No sim runtime changes beyond a routine comment. Runtime distance/budget/wait maps live outside WorldState. Mechanical search finds no real clock/network/randomness in sim. Harness routine admissions are recorded separately; tested initial/prepared choices replay exactly. Night run1a6399/replay73482d hash015a1bb600b136. This verifies the headless harness, not replay of an arbitrary live wall-clock session. |
| 2 Proposals checked by code | Pass | Normal plans/referee results still use existing validators. Routine overload waits use performAction, with no invented objects or knowledge. Deferred decisions/referees do not apply fallback/rejected plans. |
| 3 Checked model output | Pass | Existing strict Zod response schemas unchanged. Benchmark observes Brain validity before any safety replacement and retains retries/failures. New worker performance DTO is strict and parsed on receipt. |
| 4 Tick never waits for model | Pass | Worker held-queue tests tick while calls wait. Budget refusal settles as deferred rather than holding a round until a paused clock advances. Adaptive slowdown stays>=0.5 and keeps ticking. |
| 5 Claims respect held knowledge | Pass | Claim validation unchanged; deferred speech retains its cursor. Daytime claim-only test still teaches a held fact. Night trajectory's hallucinated claim is caught, not promoted to a clue. |
| 6 Accusations use seed truth | Pass | Accusation/journal resolution unchanged; existing regression suite passes. |
| 7 Rendering reads only | Pass | Game receives effective speed and counters through checked bridge DTOs. No game/UI model access or sim mutation. DEV overlay reads Babylon counters, disposes instrumentation, and is absent from production JS. |
| 8 Player words quoted | Pass | Static-prefix changes preserve shared speech quoting and guardrails. Reviewed15snapshot changes. Real injection14/20→17/20;3out-of-character failures retained, no literal canary, no guarantee against other leaks. |
| 9 Closed properties | Pass | No property vocabulary or model schema additions. Routine/benchmark/telemetry cannot propose properties. |
| 10 Content as data | Pass | No new gameplay content branches. Benchmark cases are checked fixture data and do not apply decisions. |

No mechanical import-boundary or explicit-any code violation was found; the `as any` search only matches an existing English comment in navmesh.ts. Asset fetches outside Brain remain renderer asset loading, not model access. All measured model calls go through Brain.

## Measurements and limits

- DistanceLOD253→246calls over3mock days, no fallbacks/stalls. Final interval includes completed plans, not only empty-plan waits.
- Prefix benchmark before1257/807ms first/repeat median;after1604/997ms. Repeats are faster within each run; no overall edit speedup or cache-hit claim. Stable system across place/energy changes1614chars vs420shared before.
- Owned Ollama parallel2: two overlapping requests, both valid633/650ms. Initial truncated diagnostic retained; final bounded diagnostic passed. No throughput/quality claim.
-100low-priority queue requests atlimit7 admit7/defer93. Urgent player/near work is exempt and counted. A logical request includes its adapter retry; the allowance is not an absolute ceiling on urgent calls or transport attempts.
- Night timing239→288mockcalls;0/4→2/4requiredclues,onehallucinatedclaimcaught, no fallbacks/stalls. Changed timing alters the mock world trajectory and does not establish model quality.
- Real twenty-decision qwen2.5:1.5b benchmark20/20firsttry, mean2124ms,p502131ms,p953018ms. Raw prompts/replies retained in runs/bench-models-2026-10-25T06-47-56-960Z-model-1. Format and latency only.
- Actual3D browser adaptive speed0.5at06:05→1at06:07, no errors. Inspected final padded hint after fixing overlap with existing controls.
- ActualF3 browser443drawcalls/121activemeshes,queue1running+2nearwaiting→empty,504msmean scripted latency. No browser errors. Renderer counters are real; demo NPC decisions are scripted.

Social/video verification is recorded after rendering in this file. No social images are generated, no posts/uploads/pushes are performed.


## Social and video verification

Article39, TwitterT110–T111, RedditR44 and InstagramI31 are new unposted drafts. Earlier articles/posts/exports are preserved. Two final exports are76.97seconds,30fps,H.264/yuv420p with AAC stereo44.1kHz, at1280×720 and1080×1920. Both recordings use the running3D game, actual workers and queued scripted decisions. The second scene explicitly delays each decision9seconds; there is no editorial speed-up. Normal recording retains11world events including NPC speech/conversation, slow recording3events, with zero browser errors. Final slow source snapshot has effective/requested speed1 and adaptive factor1. Frame1/30/60/76 was inspected in each final export for titles, speech, detail crops, padding and endings. Original generated audio and source/timing metadata remain under socials/28-performance/videos/source.

Social checker:39articles,31Instagram posts,134Twitter blocks (longest280chars), all checks pass. No images generated, no uploads/posts/pushes.
