# 378 — Full Cast Evaluation

Spec: [378](../feature-specs/30-full-cast/378-full-cast-gate.md)
Status: Deferred by author until the external GPU is available
Date: 2026-10-26
Branch: feature/30-full-cast

## Pending work

The required ten-seed, thirty-day real-model batch has not run. The author explicitly prohibited local model evaluation and directed continuation of other work while the external RTX5090 server is unavailable. No results, pass status or model calls-per-hour measurements are claimed. Profile behavior checks367–373 and the repaired phase0 quality comparison remain pending for the same reason. Performance presets have not been tuned from mock results.

When the author supplies the external endpoint, run the recorded full-cast scenario with the real adapter, for example `npm run sim:batch -- --brain ollama --cast full --seeds 1..10 --days 30`. Retain the endpoint/model/config, exact player script, run files, gate metrics and actual calls per game hour. Do not run this against a local model.

## Completed independent checks

Spec377 implementation passes325 files/2435 deterministic tests, typecheck/lint/build. Full-cast three-day offline mock960 calls, zero fallbacks, hash166c1075662599, exact replay. This is not the required quality batch. Starter option and replay remain valid. Native scripted fixtures verify scattered homes, live Pip/Jory conversation and Day2 Lune arrival without browser errors.

The author's explicit deferral permits continuing phase31 implementation. This spec remains deferred, not complete.
