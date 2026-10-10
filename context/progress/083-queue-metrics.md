# 083 — Queue Metrics

- **Spec:** [083-queue-metrics.md](../feature-specs/04-brain/083-queue-metrics.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `stats()` on the queue: jobs waiting per priority, jobs in flight, the average run time of the last 50 finished jobs (a fixed ring with a running sum, O(1)), and the number of failed jobs.

## Verified

- `queue.test.ts` covers the counts per priority, failures (including a job that throws), the 50-job window sliding as old jobs drop out, and stats updating as calls finish.
- `npm run check` passes.

## Notes

- A test found that the first version updated the counters after the caller's promise resolved, so code that awaited a result and then read `stats()` saw the job still in flight. The counters are now updated first.
- Failures count calls that returned an error, including ones the caller cancelled mid-run; requests dropped before starting are not counted.
