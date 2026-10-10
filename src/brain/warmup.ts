import type { Result } from "@shared/result";
import type { BrainError } from "./errors";
import { checkBrainHealth, type BrainHealth, type HealthOptions } from "./health";
import type { WarmUpInfo, WarmUpOptions } from "./adapters/ollama";
import type { Brain } from "./types";

// A local model is loaded from disk on its first request, which can take many seconds. Do that at startup instead
// of during the first villager decision.

/** A brain that can load its model ahead of time (the Ollama adapter). */
export interface Warmable {
  warmUp(options?: WarmUpOptions): Promise<Result<WarmUpInfo, BrainError>>;
}

export function isWarmable(brain: Brain): brain is Brain & Warmable {
  return "warmUp" in brain && typeof brain.warmUp === "function";
}

/**
 * Gets a brain ready for the first real call and reports whether it works.
 *
 * If the brain can warm up (Ollama), that runs first with a long `keep_alive` and its own long timeout. Then the
 * health check runs. It doubles as the warm-up for brains that can't warm up on their own: its first request is
 * what makes the server load the model. Returns the health check's result, or the warm-up's error.
 */
export async function warmUpBrain(brain: Brain, options: HealthOptions = {}): Promise<BrainHealth> {
  const now = options.now ?? ((): number => performance.now());

  if (isWarmable(brain)) {
    const startedAt = now();
    const warmed = await brain.warmUp({ signal: options.signal });
    if (!warmed.ok) {
      return {
        ok: false,
        model: null,
        latencyMs: Math.max(0, now() - startedAt),
        error: warmed.error,
      };
    }
  }
  return checkBrainHealth(brain, options);
}
