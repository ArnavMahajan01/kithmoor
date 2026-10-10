import { z } from "zod";
import { describeBrainError, type BrainError } from "./errors";
import type { Brain } from "./types";

// Know before the game starts whether the model works: one tiny request with a trivial schema.

export const HEALTH_PURPOSE = "health";

const HealthReplySchema = z.strictObject({ ok: z.boolean() });

export type BrainHealth =
  | { readonly ok: true; readonly model: string; readonly latencyMs: number }
  | {
      readonly ok: false;
      /** Null when the call failed before any model answered. */
      readonly model: string | null;
      readonly latencyMs: number;
      readonly error: BrainError;
    };

export interface HealthOptions {
  readonly signal?: AbortSignal | undefined;
  /** A millisecond clock for the latency of a failed check. Default `performance.now`. */
  readonly now?: (() => number) | undefined;
}

/**
 * Sends `{"ok": true}` to the brain and reports the model name and how long it took, or the error. At `player`
 * priority, so a busy queue does not delay it. Never throws. Latency of a success is the brain's own figure.
 */
export async function checkBrainHealth(
  brain: Brain,
  options: HealthOptions = {},
): Promise<BrainHealth> {
  const now = options.now ?? ((): number => performance.now());
  const startedAt = now();

  const result = await brain.think({
    purpose: HEALTH_PURPOSE,
    system: "You are a health check. Reply with JSON only.",
    messages: [{ role: "user", content: 'Reply with {"ok": true}.' }],
    schema: HealthReplySchema,
    priority: "player",
    signal: options.signal,
    temperature: 0,
    maxTokens: 16,
  });

  if (!result.ok) {
    return {
      ok: false,
      model: null,
      latencyMs: Math.max(0, now() - startedAt),
      error: result.error,
    };
  }
  return { ok: true, model: result.value.model, latencyMs: result.value.latencyMs };
}

/** `ok: llama3.2 answered in 412 ms` or `failed: timeout: …`, for terminals and logs. */
export function describeHealth(health: BrainHealth): string {
  return health.ok
    ? `ok: ${health.model} answered in ${Math.round(health.latencyMs)} ms`
    : `failed: ${describeBrainError(health.error)}`;
}
