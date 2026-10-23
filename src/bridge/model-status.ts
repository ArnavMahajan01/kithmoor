import { z } from "zod";
import type { QueueStats } from "@brain/queue";

// The model status the HUD's dot shows (spec 279): is the language model reachable, and how busy is it? The worker
// works it out from the brain queue's own numbers plus a tiny health probe when the queue has been quiet, and posts
// it every two seconds. The rules are plain functions so they can be tested with made-up numbers.

export const MODEL_STATES = ["offline", "checking", "ready", "busy", "down"] as const;
export type ModelState = (typeof MODEL_STATES)[number];

export const ModelStatusSchema = z.strictObject({
  /**
   * `offline`: no language model at all (the offline mock brain or a replay). `checking`: a real model, and nothing
   * has answered yet. `ready`: reachable and not busy. `busy`: reachable, but calls are waiting or slow. `down`: the
   * server is not answering.
   */
  state: z.enum(MODEL_STATES),
  /** The model name, or `mock` / `replay`. */
  model: z.string(),
  /** Calls waiting to start, all priorities. */
  queued: z.number().int().nonnegative(),
  /** Calls running now. */
  inFlight: z.number().int().nonnegative(),
  /** Mean run time of the last 50 finished calls, in ms (0 before any finished). */
  averageLatencyMs: z.number().nonnegative(),
});
export type ModelStatus = z.infer<typeof ModelStatusSchema>;

/** How often the worker posts the status, in 100 ms steps of its loop (2 seconds). */
export const STATUS_EVERY_STEPS = 20;
/** The model counts as not answering after this many calls in a row failed to reach it. */
export const DOWN_AFTER_FAILURES = 3;
/** Amber (busy) from this many waiting calls, or when calls take longer than this on average. */
export const BUSY_QUEUED = 3;
export const BUSY_LATENCY_MS = 10_000;
/** With no call answered for this long, the worker sends a tiny health probe; every 10 s while the model is down. */
export const PROBE_AFTER_QUIET_MS = 30_000;
export const PROBE_WHEN_DOWN_MS = 10_000;

/** The outcome of the worker's last health probe, on the queue's clock. */
export interface ProbeResult {
  readonly ok: boolean;
  readonly at: number;
}

export interface AssessInput {
  /** `mock`, `replay`, `ollama`, … Or null when the brain has no queue to ask (a test brain). */
  readonly provider: string | null;
  readonly model: string;
  readonly stats: QueueStats | null;
  readonly probe: ProbeResult | null;
}

const OFFLINE_PROVIDERS: ReadonlySet<string> = new Set(["mock", "replay"]);

function queuedIn(stats: QueueStats): number {
  const q = stats.queued;
  return q.player + q.near + q.far + q.background;
}

/** True when the model is known to be unreachable: calls keep failing to connect, or a probe failed and nothing since. */
function isDown(stats: QueueStats, probe: ProbeResult | null): boolean {
  if (stats.unreachableStreak >= DOWN_AFTER_FAILURES) return true;
  if (probe === null || probe.ok) return false;
  return stats.lastSuccessAt === null || stats.lastSuccessAt < probe.at;
}

/** The status for the HUD. O(1). */
export function assessModelStatus(input: AssessInput): ModelStatus {
  const { provider, model, stats, probe } = input;
  if (stats === null || provider === null || OFFLINE_PROVIDERS.has(provider)) {
    return { state: "offline", model, queued: 0, inFlight: 0, averageLatencyMs: 0 };
  }
  const queued = queuedIn(stats);
  const base = {
    model,
    queued,
    inFlight: stats.inFlight,
    averageLatencyMs: stats.averageLatencyMs,
  };
  if (isDown(stats, probe)) return { state: "down", ...base };
  if (stats.lastSuccessAt === null && probe === null) return { state: "checking", ...base };
  if (queued >= BUSY_QUEUED || stats.averageLatencyMs > BUSY_LATENCY_MS)
    return { state: "busy", ...base };
  return { state: "ready", ...base };
}

/**
 * Whether to send a health probe now. Only for a real model, only when nothing is running, and when the last sign of
 * life (a successful call or the last probe) is old enough: at once at the start, then after 30 s of quiet, or every
 * 10 s while the model is down. O(1).
 */
export function shouldProbe(input: AssessInput & { now: number; probing: boolean }): boolean {
  const { provider, stats, probe, now, probing } = input;
  if (probing || stats === null || provider === null || OFFLINE_PROVIDERS.has(provider))
    return false;
  if (stats.inFlight > 0) return false;
  const lastSign = Math.max(stats.lastSuccessAt ?? -Infinity, probe?.at ?? -Infinity);
  if (lastSign === -Infinity) return true;
  const wait = isDown(stats, probe) ? PROBE_WHEN_DOWN_MS : PROBE_AFTER_QUIET_MS;
  return now - lastSign >= wait;
}

/** The text the HUD shows on hover. */
export function describeModelStatus(status: ModelStatus): string {
  const load = `${status.queued} waiting, ${status.inFlight} running`;
  switch (status.state) {
    case "offline":
      return "Offline villagers: no language model is running.";
    case "checking":
      return `Checking ${status.model}…`;
    case "ready":
      return `${status.model} is ready. ${load}.`;
    case "busy": {
      const seconds = Math.round(status.averageLatencyMs / 1000);
      const slow = seconds > 0 ? `, calls take about ${seconds} s` : "";
      return `${status.model} is busy. ${load}${slow}.`;
    }
    case "down":
      return `${status.model} is not answering. Villagers follow their routines.`;
    default: {
      const unhandled: never = status.state;
      return String(unhandled);
    }
  }
}
