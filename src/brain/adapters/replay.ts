import { err, ok } from "@shared/result";
import type { CallLogEntry } from "../call-log";
import { brainError } from "../errors";
import { parseModelOutput } from "../parse";
import type { Brain, ThinkRequest, ThinkResult } from "../types";

// Reproduces a past run. It reads the entries of a `calls.jsonl` and answers each call with the logged reply, in
// the order they were logged, without asking any model. Run the same game with the same seed against a replay
// and the world comes out the same.
//
// Calls are matched by `purpose`. If the game asks for something different from the next logged call, replay
// stops with a `replay_mismatch` error rather than guess: the run has diverged and the rest would be meaningless.
// There is no partial replay: calls are served strictly in order from the start.

export const REPLAY_MODEL = "replay";

export interface ReplayBrain extends Brain {
  /** How many logged calls have not been used yet. */
  remaining(): number;
}

function callNumber(entry: CallLogEntry): number {
  return Number(entry.callId.slice("call:".length));
}

/**
 * `entries` are sorted by call number, so they are replayed in the order the calls started even if the log was
 * written in finishing order. Time O(N log N) once for N entries, then O(size of the reply) per call.
 */
export function createReplayBrain(entries: readonly CallLogEntry[]): ReplayBrain {
  const ordered = [...entries].sort((a, b) => callNumber(a) - callNumber(b));
  let next = 0;

  return {
    remaining: () => ordered.length - next,

    think<T>(request: ThinkRequest<T>): Promise<ThinkResult<T>> {
      const entry = ordered[next];
      if (entry === undefined) {
        return Promise.resolve(
          err(
            brainError(
              "replay_mismatch",
              `the log has no more calls, but "${request.purpose}" was asked for (call ${next + 1})`,
            ),
          ),
        );
      }
      if (entry.purpose !== request.purpose) {
        return Promise.resolve(
          err(
            brainError(
              "replay_mismatch",
              `call ${next + 1} was "${entry.purpose}" in the log but "${request.purpose}" was asked for`,
            ),
          ),
        );
      }
      next += 1;

      // A call that failed in the original run fails the same way, so the game takes the same fallback.
      if (entry.error !== null) return Promise.resolve(err(entry.error));

      const parsed = parseModelOutput(entry.raw ?? "", request.schema);
      if (!parsed.ok) {
        return Promise.resolve(
          err(
            brainError(
              "replay_mismatch",
              `the logged reply for ${entry.callId} no longer fits the schema: ${parsed.error}`,
              { raw: entry.raw ?? "" },
            ),
          ),
        );
      }
      return Promise.resolve(
        ok({
          callId: entry.callId,
          value: parsed.value,
          raw: entry.raw ?? "",
          latencyMs: entry.latencyMs,
          tokens: entry.tokens,
          model: entry.model ?? REPLAY_MODEL,
          attempts: entry.attempts,
        }),
      );
    },
  };
}
