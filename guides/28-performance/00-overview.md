# Keeping the nearby village responsive

Covers: specs 347–356. Last updated: 2026-10-25.

The queue already knows player, near, far and background lanes. [distance.ts](../../src/minds/performance/distance.ts) now connects NPC work to those lanes using the simulation's named places. The player's current location and its immediate graph neighbours are near. Other locations are far. This is one graph edge, not a measurement in Babylon coordinates.

`nearbyLocations` builds a set once per round in O(player degree) time/space. `npcPriority` classifies a villager in O(1) when given that set. A new round reads the current player location, including named-zone changes sent by the renderer through the bridge. Travelling villagers retain their sim location until arrival, following the existing world model.

The mind loop submits near decisions before far decisions, so near work can start first even if the queue was idle. It still marks and applies all answers in stable villager ID order. Responses are keyed by NPC rather than by request index. Referee calls derive their priority from the current world when asked. NPC conversation rounds also pass their speaker's distance priority. Player replies remain player priority and background jobs remain background priority. Explicit priority overrides used by tools/tests remain supported.

The existing queue serves waiting near calls ahead of waiting far calls. It does not interrupt a model request already running. A held-job regression verifies one near and two far decisions in the actual queue, then observes near/far/far service while completion events remain in villager ID order.

[thinking-lod.ts](../../src/minds/performance/thinking-lod.ts) adds configuration multipliers: near ×1, far ×3. Nearby NPCs keep their normal scheduling triggers. A distant NPC is eligible for a new decision only after three times the configured base gap since its previous start, including when its plan has already finished. Existing plans still advance and player dialogue uses its separate immediate path. Approaching a villager reclassifies it on the next round rather than imposing a new distant cooldown.

Worker and harness retain game-time start maps outside WorldState, so eligibility stays O(N + player degree) per round and does not depend on old events surviving the capped log. These runtime caches reset on world restoration like the earlier performance cache. Stateless tools can derive recent starts from the event log instead. This scheduling layer introduces no new sim field or wall-clock timer.

The first measurement changed only empty-plan waits and did not reduce default mock calls, because that mock normally returns plans. Applying eligibility at thinker selection covers plan completion too. The final same-seed three-day mock run reduces calls from 253 to 246 (84.3→82.0 per day), with no fallbacks or stalls. This measures calls in that scripted harness, not real-model quality or a universal reduction. The distance change leaves prompts and response schemas unchanged; later sections cover routine substitution and prompt layout. Budgets and adaptive time are described below.

The visual guide reuses its queue panel. Its walkthrough runs the graph classification and an actual queue with local jobs, without calling a model. [The queue guide](../04-brain/04-queue-and-logs.md) explains scheduling and cancellation.


## Routine mode under a backed-up queue

[routine-mode.ts](../../src/minds/performance/routine-mode.ts) uses the current profile's routine activity when more than four far requests are waiting. The default is a checked thirty-minute wait, a private code-authored thought and a short observation memory tied to the actual waited event. The memory says the villager settled into the activity rather than claiming a possibly interrupted interval was completed. There is no model summary, movement, object creation or invented knowledge. Sleep away from home becomes resting.

Only distant unpinned NPCs are eligible. All pinned goals are conservatively protected, including the mystery seed's and director's goals. Nearby villagers and player replies keep their normal paths. If the queue later clears, eligible NPCs return to ordinary decisions after the wait and distance interval.

The mind loop checks pressure before preparation and again immediately before each decision call, after memory retrieval. That second check matters because the current batch itself can fill the queue. The admission hook is code-owned; a model cannot request or forge a routine result. Code-authored routine activity applies without waiting for the remaining model responses, while ordinary model answers continue to apply in stable NPC ID order. The live world reference preserves clock ticks during those waits.

Worker and harness receive actual queue statistics. Tests hold a real queue, observe player/near priority and continued ticks, and create an eight-NPC batch that develops congestion during admission. The three starter mystery NPCs all have pinned goals, so they remain protected even under pressure.

Queue timing cannot be reconstructed from model responses alone. Harness reports therefore retain routine admissions as NPC/game time plus initial/prepared phase, separately from model calls. Replay uses those recorded choices while still enforcing distance and pinned-goal eligibility. Both admission phases reproduce exact world hashes in regressions. Old reports without admissions remain readable. This does not fabricate model calls or queue statistics.


## Reusing a character prefix

Decision, conversation, referee and reflection builders put static role, rules and character information in the system message. Mood, needs, mystery notes, place, partners, gifts, memories and dialogue remain in the changing user context. `personaProfileBlock` and `personaStateBlock` separate those responsibilities; the older combined utility remains available. Player speech still uses the quoting helper. Output schemas, safety guardrails and whole-block token budgets are unchanged. Budget pressure may still remove optional blocks; stability is guaranteed only while the same static blocks fit.

The worker now warms a warmable model before its health check, without blocking clock steps. Ollama's native warm-up uses `keep_alive: "30m"`; the owned local server also sets `OLLAMA_KEEP_ALIVE=30m`. There is no cache server or custom KV storage. An already-running external server keeps its owner's configuration. See [Ollama's FAQ](https://docs.ollama.com/faq) and [llama.cpp's server documentation](https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md) for backend cache and residency settings. The OpenAI-compatible endpoint is not assumed to accept native keep-alive fields.

`npm run bench:prefix -- --label observation` warms the installed model and runs six actual Mara reply calls, retaining timings, schema success and call logs in `runs/bench-prefix-*`. On qwen2.5:1.5b the before run measured first/repeat median 1,257/807 ms; after measured 1,604/997 ms, all twelve valid on one attempt. Repeated calls were faster within each run, but the edit did not improve total latency over baseline. The unchanged character system prefix across place/energy changes increased from 420 shared characters to the entire 1,614-character system. Total latency includes generation and does not expose backend cache-hit counters, so these numbers are observations rather than proof of cache hits or model quality.


## Explicit parallel capacity

The factory chooses `OLLAMA_MAX_CONCURRENT`, `MOCK_MAX_CONCURRENT`, `REPLAY_MAX_CONCURRENT` or `CLOUD_MAX_CONCURRENT` for the active provider, defaulting to one. The checked environment accepts integers 1–16; browser builds use `VITE_` prefixes. An explicit `createBrain` option overrides the provider setting. This does not enable the future cloud adapter. Settings-driven worker model replacement retains these environment limits. The deterministic simulation harness deliberately still overrides to one for repeatable call order.

Queue capacity and server capacity are separate. The local wrapper passes checked `OLLAMA_NUM_PARALLEL` (default one) only to a server it starts. Existing servers are left alone. For a two-slot local check:

```sh
BRAIN_PROVIDER=ollama OLLAMA_MAX_CONCURRENT=2 OLLAMA_NUM_PARALLEL=2 npm run brain:parallel
```

The tool warms the installed model, submits two schema-checked requests together and retains request overlap, queue statistics and responses in `runs/bench-parallel-*`. It does not download models or score writing quality. Ollama requires enough memory for parallel contexts; see its [concurrency guidance](https://docs.ollama.com/faq#how-does-ollama-handle-concurrent-requests). For a separately managed llama.cpp OpenAI-compatible server, match queue capacity with `llama-server --parallel 2` (plus the model and sufficient context/memory); see the [official server options](https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md). Kithmoor does not yet supply a dedicated llama.cpp adapter or manage that server. Capacity remains an explicit decision, with no automatic tuning.

The actual two-slot qwen2.5:1.5b check retained two overlapping fetches and two in-flight queue entries; both responses validated on one attempt at 633/650 ms (`runs/bench-parallel-2026-10-25T06-06-53-815Z`). The initial unconstrained description probe truncated at its output limit; that failed run remains retained. The final bounded probe verifies concurrency only, with no throughput or NPC-quality claim.


## A game-hour allowance

[call-budget.ts](../../src/brain/call-budget.ts) counts admitted logical jobs in `floor(total game minutes / 60)` buckets. `maxCallsPerGameHour` defaults to 60, checked through `MAX_CALLS_PER_GAME_HOUR` (browser `VITE_` prefix) or a worker option. The main worker supplies that admission policy to its factory queue. Other tools opt in explicitly; the serial measurement harness does not silently acquire a different simulation policy.

Once the allowance is used, far and background jobs return the typed `deferred` result before the adapter or call logger runs. They are reconsidered by later mind/background rounds, without holding a round open until the game clock changes. Player and near jobs remain exempt and are still counted; therefore their urgent work can take the total over the configured allowance. The ceiling governs admission of nonurgent work, not player dialogue. One queue job includes its adapter retry; retry attempts and native model-loading requests are not separate queue admissions. Embedding jobs using the same scheduler share its allowance. A separately configured moderation brain retains its own policy.

Deferred decisions clear thinking without fallback actions. Deferred NPC turns leave the conversation open, while ordinary simulation timeouts still apply. Deferred referee work does not consume its daily referee allowance or reject the plan. Claim checks retain their speech cursor for retry; importance memories remain unscored. Reflections retain completed stages in a bounded runtime map keyed by NPC, with day identity, so a one-call allowance can progress through questions, insights and tomorrow's plan over three hours. No partial insights or relationship nudges are applied twice. Loading a save clears those transient continuations and the runtime counter; uncompleted reflection jobs remain saved simulation data.

The policy and queue pump use O(1) work per admission, with four priority lanes. A parallel stress test admits exactly seven far/background jobs out of 100, defers 93, and releases seven more at the next hour. Cancellation consumes no allowance for an unstarted job. Urgent-job regressions, actual worker clock rollover, paused idle completion and focused decision/conversation/claim/reflection checks cover the consequences of deferral. There is no synthetic fallback call or fabricated model log entry.


## Heavy work while the village sleeps

`runBackgroundWorkOn` keeps claim checks available throughout the day, then admits reflection and importance batches only in the midnight-inclusive, 05:00-exclusive window. Pending jobs and unscored memories remain available for the next window. A batch admitted near the boundary can finish afterwards; the policy prefers a window rather than interrupting accepted model work. Vector pruning still runs in daytime because it does not ask a model.

`isHeavyWorkWindow` is a pure game-time predicate. The background runner also accepts explicit `sleepTransition: true`, so the later player-sleep flow can flush queued work during its transition even outside the usual hours. This spec adds that tested runner path; the inn-bed interaction and fade/card remain phase 31. There is no loading screen here. Direct low-level reflection/scoring functions remain callable by tools.

Tests keep queued reflection work intact at noon and 05:00, admit it at midnight, and complete it during an explicit sleep transition. A daytime speech test still extracts a claim, with no reflection or importance call. Existing multi-day villager-memory tests also pass. Scheduling can change later NPC plans and total calls; it is not a promise of fewer total requests or improved model quality.

The same-seed three-day mock measurement changes 239→288 total calls (79.7→96/day), with zero fallbacks/stalls. Required player clues change0/4→2/4 and one hallucinated claim is caught. Night timing changes the later scripted world trajectory; these are harness observations, not real-model quality evidence. Run `1a6399` and replay `73482d` reproduce hash `015a1bb600b136`.


## Ease time while nearby decisions wait

[adaptive-time.ts](../../src/bridge/adaptive-time.ts) observes thinking NPCs using a monotonic real-time clock outside the simulation. When a currently near NPC has waited more than five seconds, the worker uses half the chosen speed until no nearby delayed thought remains. Distant waits alone do not slow time. Approaching a waiting NPC reclassifies it; completed thoughts disappear from the bounded runtime map. Restore resets it. The configurable factor cannot go below 0.5; adaptive time never pauses the simulation. The player's explicit Pause still works normally.

Snapshots carry effective `speed` for renderer interpolation and optional `requestedSpeed`/`adaptiveTimeScale` for the HUD. The selected 1×/2×/4× button keeps the player's choice, while a small padded hint explains temporary slow time. Existing snapshots without those optional fields remain accepted. The accumulated fraction of a game minute is preserved across changes, keeping time continuous.

A held-brain worker regression observes one game minute over 20 slow steps versus two after recovery, with actual snapshots at 0.5 then 1 and `paused:false`. Separate tests cover distant waits, approaching a waiting villager, clearing completed observations and the minimum factor. The development live demo accepts `?slow` for a labelled nine-second scripted decision delay; it runs the actual 3D renderer and worker rather than a simulated UI status. Normal demo behavior is unchanged without that parameter.


## F3: observe the running game

In development, F3 toggles a separate counter panel. [performance-overlay.ts](../../src/game/dev/performance-overlay.ts) uses the installed Babylon 9.31 `SceneInstrumentation` for scene-frame time and draw calls, `engine.getFps()` for FPS, and the scene's active-mesh list for its count. Scene-frame time measures scene processing, not the display refresh interval or GPU time. Values update every 250 ms while visible. Instrumentation observers exist only while the panel is open; hiding/disposal releases them and removes the listener/DOM on game stop. The module is dynamically imported behind `import.meta.env.DEV`.

A checked `performance` worker message arrives every two seconds, including while paused. It carries actual queue depth for player/near/far/background, in-flight jobs, the queue's mean completed-call latency, current logical-hour admissions/allowance, and persisted NPC fallback totals. No prompts, memories or secrets cross in this message. A missing queue is displayed as unavailable rather than invented zeroes. Game main subscribes through an optional SimClient method; the game never imports UI, brain or minds runtime code. A new client replaces the subscription, and game stop disposes it. Normal production play has no panel or instrumentation.

The live demo now routes its labelled scripted brain through the actual queue and worker admission policy, so its panel numbers describe those requests. They are not real-model latency measurements. Renderer values are from the real 3D scene. Real local-model timing is measured separately by the benchmark tools.

The actual browser check recorded 443 draw calls / 121 active meshes, queue1running+2near waiting, then an empty queue and504 ms mean latency after three scripted calls. F3 hid the panel and no browser errors occurred. These are one observed scene/session, not guaranteed FPS or real-model throughput. Production build inspection found neither the overlay text nor its DOM marker in emitted JavaScript.


## Twenty fixed decisions per model

```sh
npm run bench:models -- --models qwen2.5:1.5b,another-installed-model
```

[benchmark-decisions.json](../../tools/fixtures/benchmark-decisions.json) defines twenty fixed contexts: seed 42 with the starter mystery, three speakers, five places, four times of day and several need levels. Every model receives the same normal decision-builder prompts in the same order, at temperature 0. Nothing applies those proposals to the world. The observer records the Brain result before any safety replacement could conceal a schema failure. Warm-up/health runs first and is excluded. The table includes all measured request latencies, including failed requests and the normal adapter retry, plus validity within at most two attempts and first-attempt success. Missing models are labelled unavailable; the tool does not download one.

The installed qwen2.5:1.5b observation on 2026-10-25 is:

| Model | Valid within two attempts | First attempt | Mean | P50 | P95 |
|---|---|---|---|---|---|
| qwen2.5:1.5b | 20/20 (100%) | 20/20 | 2,124ms | 2,131ms | 3,018ms |

This is latency and format validity on this machine, with a warm model and serial requests. It does not score story quality, factual grounding, plan usefulness or hardware-independent speed. There is only one actual model row here; two-model fixture tests verify prompt parity and table output without pretending to be real-model results.

The tool retains checked cases, results and a Markdown table under `runs/bench-models-*`, with per-model raw call logs in sibling numbered run folders. The observed run is `bench-models-2026-10-25T06-47-56-960Z`. Tests also force schema retries and complete failures, showing that100% eventual validity can coexist with 0% first-attempt validity. These diagnostics are separate from the live scripted video and from the injection evaluation.
