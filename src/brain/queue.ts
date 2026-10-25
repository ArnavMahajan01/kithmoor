import { err, type Result } from "@shared/result";
import { abortError, brainError, messageOf, type BrainError } from "./errors";
import { PRIORITIES, type Brain, type Priority } from "./types";

// One queue for all model calls. A local model usually handles one request at a time, so everything waits its turn:
// player dialogue first, then villagers near the player, then distant villagers, then background work. Within the
// same priority, first come first served.

const LATENCY_WINDOW = 50;
/** Errors that mean the server did not answer (as opposed to answering badly, or the caller cancelling). */
const UNREACHABLE_KINDS: ReadonlySet<BrainError["kind"]> = new Set(["network", "timeout", "http"]);
const DEFAULT_MAX_CONCURRENT = 1;

/** A piece of model work (a chat call, an embeddings request) that waits in the queue. */
export interface QueuedJob<T> {
  readonly priority: Priority;
  /** If this aborts before the job starts, the job is dropped and never runs. */
  readonly signal?: AbortSignal | undefined;
  readonly start: () => Promise<Result<T, BrainError>>;
}

export type JobScheduler = <T>(job: QueuedJob<T>) => Promise<Result<T, BrainError>>;

/** Runs a job at once, with no queue. For tests and tools that don't need ordering. */
export const immediateScheduler: JobScheduler = (job) => job.start();

export interface QueueStats {
  /** Jobs waiting to start, per priority (cancelled ones not counted). */
  readonly queued: Readonly<Record<Priority, number>>;
  /** Jobs running now. */
  readonly inFlight: number;
  /** Mean run time of the last 50 finished jobs, in ms; 0 before any finished. Queue waiting is not included. */
  readonly averageLatencyMs: number;
  /** Jobs that finished with an error (since the queue was created). */
  readonly failures: number;
  /**
   * Jobs in a row, most recent first, that failed because the server could not be reached or did not answer
   * (`network`, `timeout`, `http`). A job that got an answer, good or bad, resets it to 0; a cancelled one leaves it.
   */
  readonly unreachableStreak: number;
  /** The queue's clock when the last job succeeded, or null if none has yet. */
  readonly lastSuccessAt: number | null;
}

/** Optional synchronous admission policy. A refused job returns deferred without running; callers retry later. */
export interface QueueAdmission {
  canStart(priority: Priority): boolean;
  started(priority: Priority): void;
}

export interface QueueOptions {
  readonly admission?: QueueAdmission | undefined;
  /** How many jobs may run at once (default 1). Should not exceed what the model server handles in parallel. */
  readonly maxConcurrent?: number | undefined;
  /** A millisecond clock for latency. Default `performance.now`. */
  readonly now?: (() => number) | undefined;
}

export interface BrainQueue {
  readonly run: JobScheduler;
  readonly stats: () => QueueStats;
}

export interface QueuedBrain extends Brain, BrainQueue {}

interface Waiting {
  readonly priority: Priority;
  defer(): void;
  cancelled: boolean;
  started: boolean;
  /**
   * Runs the job. `onFinished` is called with the outcome first, and only then is the caller's promise settled, so
   * anyone who awaits the result and then reads `stats()` sees the job as finished.
   */
  execute(onFinished: (result: Result<unknown, BrainError>) => void): Promise<void>;
}

/** A first-in-first-out line with O(1) push and take; cancelled entries are skipped when reached. */
interface Lane {
  items: Waiting[];
  head: number;
  live: number;
}

const COMPACT_AFTER = 64;

function takeFrom(lane: Lane): Waiting | null {
  while (lane.head < lane.items.length) {
    const waiting = lane.items[lane.head];
    lane.head += 1;
    if (waiting !== undefined && !waiting.cancelled) {
      lane.live -= 1;
      if (lane.head >= COMPACT_AFTER && lane.head * 2 >= lane.items.length) {
        lane.items = lane.items.slice(lane.head);
        lane.head = 0;
      }
      return waiting;
    }
  }
  return null;
}

/**
 * Creates a queue that runs jobs by priority, then arrival order, at most `maxConcurrent` at a time.
 *
 * Adding a job and starting the next are O(P) for P = 4 priorities (so O(1)); cancelling is O(1) (the entry is
 * marked and skipped later). Space O(waiting jobs).
 */
export function createBrainQueue(options: QueueOptions = {}): BrainQueue {
  const maxConcurrent = options.maxConcurrent ?? DEFAULT_MAX_CONCURRENT;
  if (!Number.isInteger(maxConcurrent) || maxConcurrent < 1) {
    throw new RangeError(`Invalid maxConcurrent ${maxConcurrent}: expected a whole number >= 1`);
  }
  const now = options.now ?? ((): number => performance.now());

  const lanes: Record<Priority, Lane> = {
    player: { items: [], head: 0, live: 0 },
    near: { items: [], head: 0, live: 0 },
    far: { items: [], head: 0, live: 0 },
    background: { items: [], head: 0, live: 0 },
  };
  let inFlight = 0;
  let failures = 0;
  let unreachableStreak = 0;
  let lastSuccessAt: number | null = null;
  const latencies: number[] = [];
  let latencyNext = 0;
  let latencySum = 0;

  const recordLatency = (ms: number): void => {
    if (latencies.length < LATENCY_WINDOW) {
      latencies.push(ms);
    } else {
      latencySum -= latencies[latencyNext] ?? 0;
      latencies[latencyNext] = ms;
      latencyNext = (latencyNext + 1) % LATENCY_WINDOW;
    }
    latencySum += ms;
  };

  const takeNext = (): Waiting | null => {
    for (const priority of PRIORITIES) {
      const waiting = takeFrom(lanes[priority]);
      if (waiting !== null) return waiting;
    }
    return null;
  };

  const pump = (): void => {
    while (inFlight < maxConcurrent) {
      const waiting = takeNext();
      if (waiting === null) return;
      if (options.admission?.canStart(waiting.priority) === false) {
        waiting.defer();
        continue;
      }
      options.admission?.started(waiting.priority);
      waiting.started = true;
      inFlight += 1;
      const startedAt = now();
      void waiting
        .execute((result) => {
          recordLatency(now() - startedAt);
          if (!result.ok) failures += 1;
          if (result.ok) {
            unreachableStreak = 0;
            lastSuccessAt = now();
          } else if (UNREACHABLE_KINDS.has(result.error.kind)) {
            unreachableStreak += 1;
          } else if (result.error.kind !== "aborted") {
            unreachableStreak = 0;
          }
          inFlight -= 1;
        })
        .then(pump);
    }
  };

  const run: JobScheduler = <T>(job: QueuedJob<T>): Promise<Result<T, BrainError>> => {
    const { signal } = job;
    if (signal?.aborted === true) return Promise.resolve(err(abortError(signal)));

    return new Promise((resolve) => {
      const lane = lanes[job.priority];
      const waiting: Waiting = {
        priority: job.priority,
        defer: () => {
          waiting.cancelled = true;
          signal?.removeEventListener("abort", onAbort);
          resolve(
            err(brainError("deferred", "The game-hour call budget is exhausted; retry later.")),
          );
        },
        cancelled: false,
        started: false,
        execute: async (onFinished) => {
          signal?.removeEventListener("abort", onAbort);
          let result: Result<T, BrainError>;
          try {
            result = await job.start();
          } catch (thrown) {
            result = err(brainError("internal", `a queued model call threw: ${messageOf(thrown)}`));
          }
          onFinished(result);
          resolve(result);
        },
      };

      function onAbort(): void {
        if (waiting.started || waiting.cancelled || signal === undefined) return;
        waiting.cancelled = true;
        lane.live -= 1;
        resolve(err(abortError(signal)));
      }

      signal?.addEventListener("abort", onAbort, { once: true });
      lane.items.push(waiting);
      lane.live += 1;
      pump();
    });
  };

  return {
    run,
    stats: () => ({
      queued: {
        player: lanes.player.live,
        near: lanes.near.live,
        far: lanes.far.live,
        background: lanes.background.live,
      },
      inFlight,
      averageLatencyMs: latencies.length === 0 ? 0 : latencySum / latencies.length,
      failures,
      unreachableStreak,
      lastSuccessAt,
    }),
  };
}

/** Wraps any brain so its `think` calls wait in a queue. `run` lets other model work (embeddings) share the queue. */
export function createQueuedBrain(inner: Brain, options: QueueOptions = {}): QueuedBrain {
  const queue = createBrainQueue(options);
  return {
    thinkStream(request, onSay) {
      return this.think({ ...request, onSay });
    },
    run: queue.run,
    stats: queue.stats,
    think: (request) =>
      queue.run({
        priority: request.priority,
        signal: request.signal,
        start: () => inner.think(request),
      }),
  };
}
