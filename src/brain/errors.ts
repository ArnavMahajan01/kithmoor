import { z } from "zod";

// Everything that can go wrong when asking a model. These are returned in a `Result`, never thrown, so one
// slow or broken model call can never crash the game (invariants 3 and 4).

export const BRAIN_ERROR_KINDS = [
  "network", // the server could not be reached
  "http", // the server answered with an error status
  "timeout", // no answer in time
  "deferred", // admission budget exhausted; retry later without a fallback
  "aborted", // the caller cancelled
  "bad_response", // the server's reply was not the shape the API promises
  "invalid_output", // the model's text was not valid JSON for the schema, even after the retry
  "config", // something is set up wrongly (missing model name, schema a model can't take, no scripted reply)
  "replay_mismatch", // a replayed log does not match what was asked
  "internal", // a bug: something that should not throw did
] as const;

export type BrainErrorKind = (typeof BRAIN_ERROR_KINDS)[number];

export const BrainErrorSchema = z.strictObject({
  kind: z.enum(BRAIN_ERROR_KINDS),
  /** One readable sentence. Safe to log. */
  message: z.string(),
  /** `http` only: the response status. */
  status: z.number().int().optional(),
  /** `invalid_output` only: the model's last text, kept for the call log. */
  raw: z.string().optional(),
});

export type BrainError = z.infer<typeof BrainErrorSchema>;

export interface BrainErrorExtras {
  readonly status?: number;
  readonly raw?: string;
}

/** O(1). */
export function brainError(
  kind: BrainErrorKind,
  message: string,
  extras: BrainErrorExtras = {},
): BrainError {
  return {
    kind,
    message,
    ...(extras.status === undefined ? {} : { status: extras.status }),
    ...(extras.raw === undefined ? {} : { raw: extras.raw }),
  };
}

/** One line for logs and terminals, such as `timeout: no reply within 20000 ms`. */
export function describeBrainError(error: BrainError): string {
  return `${error.kind}: ${error.message}`;
}

/**
 * Turns an aborted signal into the right error. A signal from `AbortSignal.timeout` carries a `TimeoutError`
 * as its reason; any other reason means the caller cancelled. O(1).
 */
export function abortError(signal: AbortSignal): BrainError {
  const reason: unknown = signal.reason;
  if (reason instanceof Error && reason.name === "TimeoutError") {
    return brainError("timeout", "the model did not reply in time");
  }
  return brainError("aborted", "the call was cancelled");
}

/** The message of anything that was thrown, shortened so a log line stays readable. O(1). */
export function messageOf(thrown: unknown): string {
  const text = thrown instanceof Error ? thrown.message : String(thrown);
  return text.length > 200 ? `${text.slice(0, 200)}…` : text;
}
