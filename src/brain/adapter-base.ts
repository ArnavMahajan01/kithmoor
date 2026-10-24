import { err, ok, type Result } from "@shared/result";
import { abortError, brainError, messageOf, type BrainError } from "./errors";
import { parseModelOutput } from "./parse";
import { toJsonSchema, type JsonSchema } from "./schema";
import { partialSay } from "./partial-say";
import { clipText } from "./text";
import { combineSignals, resolveTimeoutMs, type TimeoutsMs } from "./timeouts";
import type { Brain, ChatMessage, ThinkRequest, ThinkResult, TokenCounts } from "./types";

// What every real adapter shares, so Ollama, the mock, and later backends behave the same:
// build the messages, ask the backend for text, check the text against the schema, retry once if it is
// invalid, and give every attempt a timeout that also honours the caller's cancel signal.
//
// An adapter only has to say how to get text from a model: a `Completer`.

export const DEFAULT_TEMPERATURE = 0.7;
export const DEFAULT_MAX_TOKENS = 512;

/** At most this many model calls for one `think`: the first, and one retry after invalid output. */
export const MAX_ATTEMPTS = 2;

const RETRY_INSTRUCTION = "Reply with valid JSON only.";
/** How much of the model's bad reply is repeated back to it in the retry. */
const MAX_ECHOED_REPLY = 600;

export interface CompletionCall {
  readonly onText?: ((text: string) => void) | undefined;
  readonly purpose: string;
  /** System message first, then the conversation; on the retry, also the bad reply and the correction. */
  readonly messages: readonly ChatMessage[];
  /** The reply schema as JSON Schema, for backends that can constrain decoding. */
  readonly jsonSchema: JsonSchema;
  readonly temperature: number;
  readonly maxTokens: number;
  /** Aborts on timeout or on the caller's cancel. Pass it to anything that waits. */
  readonly signal: AbortSignal;
}

export interface Completion {
  readonly text: string;
  readonly tokens: TokenCounts;
  readonly model: string;
}

/** Asks a backend once for text. Reports failures as values and never throws. */
export type Completer = (call: CompletionCall) => Promise<Result<Completion, BrainError>>;

export interface AdapterOptions {
  /** Per-priority timeouts for one model call (default 20 seconds). */
  readonly timeoutsMs?: TimeoutsMs | undefined;
  /** A millisecond clock for latency. Tests pass a fake; the default is `performance.now`. */
  readonly now?: (() => number) | undefined;
}

/** The message added for the retry: the problem in one sentence, then the instruction. O(1). */
export function retryInstruction(problem: string): string {
  return `${problem} ${RETRY_INSTRUCTION}`;
}

/**
 * Builds a `Brain` on top of a `Completer`.
 *
 * `think` makes at most two model calls: the second only when the first reply fails validation, with the bad reply
 * and a correction added to the conversation. Network, HTTP, timeout, and cancel failures are returned at once,
 * never retried. Each call has its own timeout (priority based), combined with the caller's signal.
 *
 * Time and space O(size of the messages and replies) per call, plus the one-time schema conversion.
 */
export function createAdapterBrain(complete: Completer, options: AdapterOptions = {}): Brain {
  const now = options.now ?? ((): number => performance.now());

  return {
    thinkStream(request, onSay) {
      return this.think({ ...request, onSay });
    },
    async think<T>(request: ThinkRequest<T>): Promise<ThinkResult<T>> {
      if (request.signal?.aborted === true) return err(abortError(request.signal));

      let jsonSchema: JsonSchema;
      try {
        jsonSchema = toJsonSchema(request.schema);
      } catch (thrown) {
        return err(
          brainError(
            "config",
            `the output schema for "${request.purpose}" cannot be sent to a model: ${messageOf(thrown)}`,
          ),
        );
      }

      const timeoutMs = resolveTimeoutMs(request.priority, options.timeoutsMs);
      const startedAt = now();
      let tokens: TokenCounts = { prompt: 0, completion: 0 };

      const attempt = async (
        messages: readonly ChatMessage[],
      ): Promise<
        Result<{ text: string; parsed: Result<T, string>; model: string }, BrainError>
      > => {
        request.onSay?.("");
        const completed = await complete({
          onText:
            request.purpose === "reply" && request.onSay
              ? (text) => request.onSay?.(partialSay(text))
              : undefined,
          purpose: request.purpose,
          messages,
          jsonSchema,
          temperature: request.temperature ?? DEFAULT_TEMPERATURE,
          maxTokens: request.maxTokens ?? DEFAULT_MAX_TOKENS,
          signal: combineSignals(request.signal, timeoutMs),
        });
        if (!completed.ok) return completed;
        tokens = {
          prompt: tokens.prompt + completed.value.tokens.prompt,
          completion: tokens.completion + completed.value.tokens.completion,
        };
        return ok({
          text: completed.value.text,
          parsed: parseModelOutput(completed.value.text, request.schema),
          model: completed.value.model,
        });
      };

      const finish = (text: string, value: T, model: string, attempts: number): ThinkResult<T> =>
        ok({ value, raw: text, latencyMs: now() - startedAt, tokens, model, attempts });

      const conversation: ChatMessage[] = [
        { role: "system", content: request.system },
        ...request.messages,
      ];

      const first = await attempt(conversation);
      if (!first.ok) return first;
      if (first.value.parsed.ok) {
        return finish(first.value.text, first.value.parsed.value, first.value.model, 1);
      }

      const retryConversation: ChatMessage[] = [
        ...conversation,
        { role: "assistant", content: clipText(first.value.text, MAX_ECHOED_REPLY) },
        { role: "user", content: retryInstruction(first.value.parsed.error) },
      ];
      const second = await attempt(retryConversation);
      if (!second.ok) return second;
      if (second.value.parsed.ok) {
        return finish(second.value.text, second.value.parsed.value, second.value.model, 2);
      }
      return err(
        brainError("invalid_output", second.value.parsed.error, { raw: second.value.text }),
      );
    },
  };
}
