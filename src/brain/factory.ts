import type { Env } from "@shared/env";
import type { Logger } from "@shared/logger";
import type { TimeoutsMs } from "./timeouts";
import { createMockBrain } from "./adapters/mock";
import { createOllamaBrain, type OllamaBrain } from "./adapters/ollama";
import { createReplayBrain } from "./adapters/replay";
import { createMemoryCallLog, withCallLog, type CallLogEntry, type CallLogger } from "./call-log";
import { HEALTH_PURPOSE } from "./health";
import { createQueuedBrain, type QueuedBrain, type QueueAdmission } from "./queue";
import type { Brain } from "./types";
import type { Warmable } from "./warmup";

// Builds the configured brain in one place, so the rest of the game just asks for "the brain".
//
// Layers, outermost first:  queue  →  call log  →  adapter (mock / replay / ollama)
// The queue orders calls by priority. The log sits inside it so call numbers match the order the model really saw.

/** The settings the factory reads from the environment. */
export type BrainEnv = Pick<Env, "BRAIN_PROVIDER" | "OLLAMA_URL" | "OLLAMA_MODEL"> &
  Partial<
    Pick<
      Env,
      | "OLLAMA_MAX_CONCURRENT"
      | "MOCK_MAX_CONCURRENT"
      | "REPLAY_MAX_CONCURRENT"
      | "CLOUD_MAX_CONCURRENT"
    >
  >;

/** Explicit per-provider queue capacity; no server probing or auto-tuning. */
export function providerMaxConcurrent(env: BrainEnv): number {
  switch (env.BRAIN_PROVIDER) {
    case "ollama":
      return env.OLLAMA_MAX_CONCURRENT ?? 1;
    case "mock":
      return env.MOCK_MAX_CONCURRENT ?? 1;
    case "replay":
      return env.REPLAY_MAX_CONCURRENT ?? 1;
    case "cloud":
      return env.CLOUD_MAX_CONCURRENT ?? 1;
  }
}

export interface CreateBrainOptions {
  readonly admission?: QueueAdmission | undefined;
  readonly runId: string;
  readonly logger?: Logger | undefined;
  /** Where call records go. Default: an in-memory log of the last 1000 calls. */
  readonly callLog?: CallLogger | undefined;
  /** `replay` only: the entries read from a `calls.jsonl`. */
  readonly replayEntries?: readonly CallLogEntry[] | undefined;
  readonly timeoutsMs?: TimeoutsMs | undefined;
  /** How many calls may run at once (default 1). */
  readonly maxConcurrent?: number | undefined;
  /** Replaces the global `fetch` (Ollama only). For tests. */
  readonly fetch?: typeof fetch | undefined;
  readonly now?: (() => number) | undefined;
}

/** The brain the game uses: it thinks, can be queried for queue stats, and may be able to warm up. */
export interface ConfiguredBrain extends QueuedBrain, Partial<Warmable> {
  readonly provider: BrainEnv["BRAIN_PROVIDER"];
  /** The model name the adapter is configured for (`mock` and `replay` for those). */
  readonly model: string;
}

/**
 * What `BRAIN_PROVIDER=mock` answers: the health check, and nothing else. Scripted tests build their own mock with
 * `createMockBrain`; this one only lets the game start offline.
 */
function offlineMock(now: (() => number) | undefined): Brain {
  return createMockBrain((call) => (call.purpose === HEALTH_PURPOSE ? { ok: true } : undefined), {
    now,
  });
}

/**
 * Creates the brain for `env.BRAIN_PROVIDER`:
 * - `mock`: no network; answers only the health check.
 * - `replay`: serves `options.replayEntries` (throws if none were given).
 * - `ollama`: needs `OLLAMA_MODEL` (throws if it is missing).
 * - `cloud`: not built yet, so it throws a clear error.
 *
 * Bad configuration is a startup bug, so it throws; everything after startup returns errors instead.
 */
export function createBrain(env: BrainEnv, options: CreateBrainOptions): ConfiguredBrain {
  let adapter: Brain;
  let model: string;
  let warmUp: Warmable["warmUp"] | undefined;

  switch (env.BRAIN_PROVIDER) {
    case "mock":
      adapter = offlineMock(options.now);
      model = "mock";
      break;
    case "replay": {
      if (options.replayEntries === undefined) {
        throw new Error("BRAIN_PROVIDER=replay needs a call log to replay (pass replayEntries)");
      }
      adapter = createReplayBrain(options.replayEntries);
      model = "replay";
      break;
    }
    case "ollama": {
      if (env.OLLAMA_MODEL === undefined) {
        throw new Error("BRAIN_PROVIDER=ollama needs OLLAMA_MODEL to be set (see .env.example)");
      }
      const ollama: OllamaBrain = createOllamaBrain({
        url: env.OLLAMA_URL,
        model: env.OLLAMA_MODEL,
        timeoutsMs: options.timeoutsMs,
        fetch: options.fetch,
        now: options.now,
      });
      adapter = ollama;
      model = ollama.model;
      warmUp = (warmOptions) => ollama.warmUp(warmOptions);
      break;
    }
    case "cloud":
      throw new Error(
        "BRAIN_PROVIDER=cloud is not available yet: the cloud brain is a later phase",
      );
    default: {
      const provider: string = env.BRAIN_PROVIDER;
      throw new Error(
        `Unknown BRAIN_PROVIDER "${provider}" (expected mock, replay, ollama, or cloud)`,
      );
    }
  }

  const logged = withCallLog(adapter, options.callLog ?? createMemoryCallLog(), {
    runId: options.runId,
    logger: options.logger,
    now: options.now,
  });
  const queued = createQueuedBrain(logged, {
    maxConcurrent: options.maxConcurrent ?? providerMaxConcurrent(env),
    admission: options.admission,
    now: options.now,
  });

  options.logger?.info(`brain ready: provider ${env.BRAIN_PROVIDER}, model ${model}`);
  return {
    ...queued,
    provider: env.BRAIN_PROVIDER,
    model,
    ...(warmUp === undefined ? {} : { warmUp }),
  };
}
