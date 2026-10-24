import { ok, type Result } from "@shared/result";
import { createAdapterBrain, type AdapterOptions, type Completer } from "../adapter-base";
import type { BrainError } from "../errors";
import { joinUrl, postJson } from "../http";
import { chatCompletion, chatCompletionStream } from "../openai-compatible-client";
import { combineSignals } from "../timeouts";
import type { Brain } from "../types";

// The dev brain: a local Ollama server, reached through the same OpenAI-compatible client as every other backend.
// Chat goes to `<OLLAMA_URL>/v1`. The JSON Schema is sent as `response_format` so Ollama constrains its decoding;
// the reply is still validated by the adapter base. Warm-up uses Ollama's own `/api/generate`, because the `/v1`
// endpoint has no `keep_alive` field.

/** How long Ollama keeps the model loaded after the warm-up request. */
export const WARM_UP_KEEP_ALIVE = "30m";

/** Loading a model from disk can take far longer than a normal call. */
export const WARM_UP_TIMEOUT_MS = 120_000;

export interface OllamaOptions extends AdapterOptions {
  /** The server address without `/v1`, such as `http://localhost:11434`. */
  readonly url: string;
  readonly model: string;
  readonly keepAlive?: string | undefined;
  readonly fetch?: typeof fetch | undefined;
}

export interface WarmUpOptions {
  readonly signal?: AbortSignal | undefined;
  readonly timeoutMs?: number | undefined;
}

export interface WarmUpInfo {
  readonly model: string;
  readonly latencyMs: number;
}

export interface OllamaBrain extends Brain {
  readonly model: string;
  /** Loads the model into memory and asks Ollama to keep it there. */
  warmUp(options?: WarmUpOptions): Promise<Result<WarmUpInfo, BrainError>>;
}

/** OpenAI's schema name must be 1–64 letters, digits, `_` or `-`. */
function schemaName(purpose: string): string {
  const cleaned = purpose.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 64);
  return cleaned === "" ? "reply" : cleaned;
}

export function createOllamaBrain(options: OllamaOptions): OllamaBrain {
  const now = options.now ?? ((): number => performance.now());

  const complete: Completer = async (call) => {
    const reply = await (call.onText ? chatCompletionStream : chatCompletion)({
      onText: call.onText,
      baseUrl: joinUrl(options.url, "v1"),
      model: options.model,
      messages: call.messages,
      responseFormat: {
        type: "json_schema",
        json_schema: { name: schemaName(call.purpose), strict: true, schema: call.jsonSchema },
      },
      temperature: call.temperature,
      maxTokens: call.maxTokens,
      signal: call.signal,
      fetch: options.fetch,
    });
    if (!reply.ok) return reply;
    return ok({ text: reply.value.text, tokens: reply.value.tokens, model: reply.value.model });
  };

  const brain = createAdapterBrain(complete, options);

  return {
    model: options.model,
    think: (request) => brain.think(request),
    thinkStream(request, onSay) {
      return brain.think({ ...request, onSay });
    },
    async warmUp(warmOptions = {}) {
      const startedAt = now();
      const posted = await postJson(
        joinUrl(options.url, "api/generate"),
        // No prompt: Ollama just loads the model and applies keep_alive.
        {
          model: options.model,
          keep_alive: options.keepAlive ?? WARM_UP_KEEP_ALIVE,
          stream: false,
        },
        {
          signal: combineSignals(warmOptions.signal, warmOptions.timeoutMs ?? WARM_UP_TIMEOUT_MS),
          fetch: options.fetch,
        },
      );
      if (!posted.ok) return posted;
      return ok({ model: options.model, latencyMs: now() - startedAt });
    },
  };
}
