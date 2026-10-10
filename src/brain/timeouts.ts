import type { Priority } from "./types";

// Slow calls must end. Every model call gets a timeout, and the timeout is combined with the caller's own
// cancel signal so either one stops the call.

export const DEFAULT_TIMEOUT_MS = 20_000;

export type TimeoutsMs = Readonly<Partial<Record<Priority, number>>>;

/** The timeout for one model call at `priority`: the override if there is one, else 20 seconds. O(1). */
export function resolveTimeoutMs(priority: Priority, overrides: TimeoutsMs = {}): number {
  const ms = overrides[priority] ?? DEFAULT_TIMEOUT_MS;
  if (!Number.isInteger(ms) || ms < 1) {
    throw new RangeError(
      `Invalid timeout ${ms} for ${priority}: expected a whole number of ms >= 1`,
    );
  }
  return ms;
}

/**
 * One signal that aborts when the caller cancels or `timeoutMs` passes, whichever is first. The signal's `reason`
 * says which (see `abortError`). The timer does not keep Node alive. O(1).
 */
export function combineSignals(caller: AbortSignal | undefined, timeoutMs: number): AbortSignal {
  const timeout = AbortSignal.timeout(timeoutMs);
  return caller === undefined ? timeout : AbortSignal.any([caller, timeout]);
}
