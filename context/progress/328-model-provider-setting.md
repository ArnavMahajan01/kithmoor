# 328 — Model Provider Setting

Spec: [328](../feature-specs/26-settings/328-model-provider-setting.md)
Status: Done
Date: 2026-10-25
Branch: feature/26-settings

## What was done

Added the checked configureBrain protocol, client/feed acknowledgements and deferred worker backend replacement. Pending jobs finish before replacement while ticks continue. Failed construction preserves the old runtime. Model settings persist acknowledged choices and apply them when a client starts. Cloud and Built-in are labelled unavailable until their phases, with no browser key field. Invalid addresses are rejected before entering the response queue.

## Verified

Typecheck, lint, build and full suite pass: 280 files, 2,312 tests. Gated-brain tests verify clock progress, replacement ordering and failure preservation. Client tests cover successful acknowledgement and invalid-then-valid requests. Live browser applied a choice with unchanged paused time and no page errors. A follow-up DOM inspection confirms the Cloud option disabled property is true; the initial Playwright isDisabled helper did not report option state correctly.
