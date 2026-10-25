# 355 — Performance Overlay (Dev)

Spec: [355](../feature-specs/28-performance/355-perf-overlay.md)
Status: Done
Date: 2026-10-25
Branch: feature/28-performance

## What was done

Lazy F3 panel reads SceneInstrumentation frame/draw counters, engine FPS and active meshes, updating250ms while visible. Scene frame measures CPU scene processing rather than display/GPU time. Instrumentation exists only while visible; hide/stop releases observers/listener/DOM. Game main subscribes via optional SimClient.onPerformance; DEV worker sends checked counters every2s includingpaused: allprioritydepths,running,meanlatency,houradmissions/allowance,fallbacktotals. Missing queue is unavailable, no secret data. Live demo now uses actual queued/admitted scripted brain; existing media remain preserved.

## Verified

Typecheck/lint/build pass;303files/2391tests pass. NullEngine/happy-dom verifies live updates,toggle and observer/DOM cleanup (Babylon deferred unregister allowed a tick). Actual worker test holds queue then verifies allprioritycounts,1→3admissions and emptyqueue. Browser shows443drawcalls/121active meshes,1running+2nearwaiting→empty,504msmean scripted latency,zeroerrors,F3hides. Inspected /tmp/npc355-overlay.png. Production JS contains neither overlay label nor DOM marker. Startup index650.50kB/182.45gzip; Babylon index838.32kB/184.52gzip. Existing500kBchunk warning retained, buildsuccessful.
