# 352 — Call Budget per Game Hour

Spec: [352](../feature-specs/28-performance/352-hourly-call-budget.md)
Status: Done
Date: 2026-10-25
Branch: feature/28-performance

## What was done

Main worker queue defaults to60 logical jobs/game-clock hour, configurable through checked MAX_CALLS_PER_GAME_HOUR or worker option. Far/background over allowance return typed deferred before adapter/log entry; later rounds retry, so no round blocks a paused clock. Player/near are exempt but counted. Queue accounting is synchronous and includes logical retries as one job; unstarted cancellation consumes nothing. Decisions do not fallback; NPC turns stay open; referee deferral neither spends its daily allowance nor rejects plans; claims keep cursors and importance stays pending. Reflection continuations retain accepted stages perNPC/day outsideWorldState and apply results once. World restoration clears continuations/budget. Harness policy remains explicit, without silently changing replay scheduling.

## Verified

Typecheck/lint pass;299files/2382tests pass.100-request/4parallel stress admits7+defers93 atlimit7 and resets next hour. Player/near remain admitted over ceiling; cancellation does not count and deferrals do not inflate failure stats. Actual worker ticks release a new hour, and paused idle completes. Focused tests preserve no-fallback decisions, conversations, claim retry, referee allowance and one-call-per-hour reflection progress across three hours without duplicate insight application. Guide walkthrough executes the real queue policy; actual budget config/stats examples retained.

Verification follow-up: a later lint result exposed six require-await violations in budget test/walkthrough callbacks. These were changed to explicit Promise.resolve without changing behavior. Final combined verification at353 passes typecheck/lint and300files/2386tests.
