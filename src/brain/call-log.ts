import { z } from "zod";
import type { Logger } from "@shared/logger";
import { err, ok, type Result } from "@shared/result";
import { BrainErrorSchema } from "./errors";
import { clipText } from "./text";
import {
  ChatMessageSchema,
  PrioritySchema,
  TokenCountsSchema,
  type Brain,
  type ThinkRequest,
  type ThinkResult,
} from "./types";

// Every model call, written down: what was asked, what came back, how long it took. The log is for debugging
// ("why did Tom do that?") and for replay (the replay brain feeds the same answers back to reproduce a run).
// Entries are plain JSON, one per line when written to a file (`runs/<runId>/calls.jsonl`, see call-log-file.ts).

export const CallLogEntrySchema = z.strictObject({
  /** `call:1`, `call:2`, … counted per logger in the order calls started. */
  callId: z.string().regex(/^call:\d+$/),
  runId: z.string().min(1),
  purpose: z.string(),
  promptVersion: z.string().nullable(),
  priority: PrioritySchema,
  /** The model that answered, or null if the call failed before one did. */
  model: z.string().nullable(),
  /** The system message and the conversation, as the caller gave them (a retry's extra messages are not repeated). */
  messages: z.array(ChatMessageSchema),
  /** The model's text for the successful attempt, or its last text if the output was invalid; null if none arrived. */
  raw: z.string().nullable(),
  /** The validated answer, or null on failure. */
  parsed: z.unknown(),
  error: BrainErrorSchema.nullable(),
  latencyMs: z.number().nonnegative(),
  /** Zeros for a failed call, because a failure does not report usage. */
  tokens: TokenCountsSchema,
  /** Model calls made: 1, or 2 when there was a retry. Failures other than invalid output count 1. */
  attempts: z.number().int().nonnegative(),
});

export type CallLogEntry = z.infer<typeof CallLogEntrySchema>;

export interface CallLogger {
  append(entry: CallLogEntry): void;
}

export interface MemoryCallLog extends CallLogger {
  /** The entries kept, oldest first. */
  entries(): readonly CallLogEntry[];
}

const DEFAULT_MEMORY_LIMIT = 1000;

/** Keeps the newest `limit` entries in memory (default 1000), so a long run cannot grow without bound. O(1) per entry. */
export function createMemoryCallLog(limit: number = DEFAULT_MEMORY_LIMIT): MemoryCallLog {
  if (!Number.isInteger(limit) || limit < 1) {
    throw new RangeError(`Invalid call log limit ${limit}: expected a whole number >= 1`);
  }
  const kept: CallLogEntry[] = [];
  return {
    append(entry) {
      kept.push(entry);
      if (kept.length > limit) kept.splice(0, kept.length - limit);
    },
    entries: () => kept,
  };
}

/** One entry as a JSON line (no trailing newline). O(size of the entry). */
export function formatCallLogLine(entry: CallLogEntry): string {
  return JSON.stringify(entry);
}

/**
 * Reads the text of a `calls.jsonl` file. Blank lines are ignored. The first bad line stops the read with an error
 * naming its line number, so a damaged log is never replayed half-way. Time and space O(size of the text).
 */
export function parseCallLog(text: string): Result<CallLogEntry[], string> {
  const entries: CallLogEntry[] = [];
  const lines = text.split("\n");
  for (const [index, line] of lines.entries()) {
    if (line.trim() === "") continue;
    let json: unknown;
    try {
      json = JSON.parse(line);
    } catch {
      return err(`line ${index + 1} is not valid JSON: ${clipText(line, 60)}`);
    }
    const checked = CallLogEntrySchema.safeParse(json);
    if (!checked.success) {
      return err(`line ${index + 1} is not a call log entry: ${z.prettifyError(checked.error)}`);
    }
    entries.push(checked.data);
  }
  return ok(entries);
}

export interface CallLogOptions {
  readonly runId: string;
  /** Where to report a log that could not be written. A broken log must never break the game. */
  readonly logger?: Logger | undefined;
  /** A millisecond clock for latency of failed calls. Default `performance.now`. */
  readonly now?: (() => number) | undefined;
}

/**
 * Wraps a brain so every `think` is recorded in `log`. Successful results retain their value and gain the actual call id.
 *
 * Call ids count in the order calls reach this wrapper. Put it inside the queue (around the adapter) so that order is
 * the order the model really saw them. If the log throws, a warning is logged and the call result is still returned.
 */
export function withCallLog(inner: Brain, log: CallLogger, options: CallLogOptions): Brain {
  const now = options.now ?? ((): number => performance.now());
  let counter = 0;

  return {
    thinkStream(request, onSay) {
      return this.think({ ...request, onSay });
    },
    async think<T>(request: ThinkRequest<T>): Promise<ThinkResult<T>> {
      counter += 1;
      const callId = `call:${counter}`;
      const startedAt = now();
      const result = await inner.think(request);

      const base = {
        callId,
        runId: options.runId,
        purpose: request.purpose,
        promptVersion: request.promptVersion ?? null,
        priority: request.priority,
        messages: [{ role: "system" as const, content: request.system }, ...request.messages],
      };
      const entry: CallLogEntry = result.ok
        ? {
            ...base,
            model: result.value.model,
            raw: result.value.raw,
            parsed: result.value.value,
            error: null,
            latencyMs: result.value.latencyMs,
            tokens: result.value.tokens,
            attempts: result.value.attempts,
          }
        : {
            ...base,
            model: null,
            raw: result.error.raw ?? null,
            parsed: null,
            error: result.error,
            latencyMs: Math.max(0, now() - startedAt),
            tokens: { prompt: 0, completion: 0 },
            attempts: result.error.kind === "invalid_output" ? 2 : 1,
          };

      try {
        log.append(entry);
      } catch (thrown) {
        options.logger?.warn(`could not write ${callId} to the call log:`, thrown);
      }
      return result.ok
        ? { ...result, value: { ...result.value, callId: result.value.callId ?? callId } }
        : result;
    },
  };
}
