# 061 — Wait

- **Spec:** [061-wait.md](../feature-specs/03-actions/061-wait.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `execWait(world, actorId, minutes, activity?)` in `src/sim/actions/wait.ts` makes the actor busy and sets their activity label ("fishing", "sleeping"; "waiting" if none or blank).
- Minutes are **clamped to 5–240** (`WAIT_MINUTES`); anything shorter becomes 5 and anything longer 240. The label is trimmed and cut to 60 characters (`ACTIVITY_MAX_CHARS`).
- A `waited` event is emitted with the minutes actually used and the label. **`waited` gained an `activity` field** (045), and the `wait` action gained an optional `activity` (053).
- Refused with `busy` if the actor is already busy. Throws `RangeError` for minutes that are not whole, which would be a bug in the caller.
- The tick frees the actor when the time is up and returns them to idle (no pending action is recorded).

## Verified

- `wait.test.ts`: clamping works (the spec's check): 1, 2, 4, 0 and -10 become 5; 6, 30, 120, 239, 240 are unchanged; 241, 300, 10,000 become 240; `busyUntil` uses the clamped value.
- Labels, the default, blank labels, and long labels are covered. With the scheduler: busy until the minute, then idle; out of the due-to-think list while waiting; other villagers see "Tom (fishing)".
- `npm run check` passes.

## Notes

- No sleeping mechanics beyond waiting (per the spec's scope limits).
