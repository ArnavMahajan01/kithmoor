# 356 — Latency Benchmark Tool

Spec: [356](../feature-specs/28-performance/356-latency-benchmark.md)
Status: Done
Date: 2026-10-25
Branch: feature/28-performance

## What was done

Added bench:models --models a,b over checked20-case fixture contexts: seed42, startermystery,3NPCs,5places,4times/needlevels. Uses normal decide prompt path but observes Brain result before safety substitution; proposals are never applied. Warm-up excluded; sequential request latency includes adapter retries/failures. Reports eventual validity within2attempts, firsttry,mean,p50,p95; unavailable models labelled withoutdownloads. Retains fixtures/results/table and per-modelrawcalllogs. No quality scoring.

## Verified

Typecheck/lint pass;304files/2393tests pass. Two scripted-model test verifies byte-identical20prompts/model and controlledlatency summary. Retry test40adapterattempts yields20valid/0firsttry; invalidschema remains0/20beforemindfallback. Actual qwen2.5:1.5b run20/20valid onfirsttry,mean2124ms,p502131ms,p953018ms, warmup excluded. Retained runs/bench-models-2026-10-25T06-47-56-960Z and numberedmodelrawlogs. One actual installedmodel row, no quality claim or inventedcomparison.
