import { z } from "zod";
import { err, ok, type Result } from "@shared/result";
import { abortError, brainError, messageOf, type BrainError } from "./errors";
import { joinUrl, postJson } from "./http";
import type { JsonSchema } from "./schema";
import type { ChatMessage, TokenCounts } from "./types";

// One HTTP client for every server that speaks the OpenAI chat API: Ollama, the llama.cpp server, and cloud
// providers. The adapter base owns retries; the streaming path reads SSE and reports text without applying effects.

export type ResponseFormat =
  | { readonly type: "json_object" }
  | {
      readonly type: "json_schema";
      readonly json_schema: {
        /** 1–64 letters, digits, `_` or `-`. */
        readonly name: string;
        readonly strict?: boolean;
        readonly schema: JsonSchema;
      };
    };

export interface ChatCompletionOptions {
  readonly onText?: ((text: string) => void) | undefined;
  /** Includes the version path, such as `http://localhost:11434/v1`. */
  readonly baseUrl: string;
  readonly apiKey?: string | undefined;
  readonly model: string;
  readonly messages: readonly ChatMessage[];
  readonly responseFormat?: ResponseFormat | undefined;
  readonly temperature?: number | undefined;
  readonly maxTokens?: number | undefined;
  readonly signal?: AbortSignal | undefined;
  readonly fetch?: typeof fetch | undefined;
}

export interface ChatCompletionReply {
  /** `choices[0].message.content`; an empty string if the server sent none. */
  readonly text: string;
  /** From `usage`; zeros when the server did not report it. */
  readonly tokens: TokenCounts;
  /** The model name the server says it used, else the one we asked for. */
  readonly model: string;
  /** `"stop"` for a normal end, `"length"` if the reply was cut off by the token limit. */
  readonly finishReason: string | null;
}

// The shape the API promises. Unknown extra fields are ignored; the fields we use must be right.
const ReplySchema = z.object({
  model: z.string().optional(),
  choices: z
    .array(
      z.object({
        message: z.object({ content: z.string().nullable().optional() }),
        finish_reason: z.string().nullable().optional(),
      }),
    )
    .min(1),
  usage: z
    .object({
      prompt_tokens: z.number().int().nonnegative().optional(),
      completion_tokens: z.number().int().nonnegative().optional(),
    })
    .nullable()
    .optional(),
});

/**
 * Sends one chat completion request.
 *
 * Failures are values: `network`, `http` (with status), `timeout`/`aborted` (from `signal`), or `bad_response`
 * if the reply is not the promised shape. Time O(size of messages + reply), space the same.
 */
export async function chatCompletion(
  options: ChatCompletionOptions,
): Promise<Result<ChatCompletionReply, BrainError>> {
  const body = {
    model: options.model,
    messages: options.messages,
    ...(options.temperature === undefined ? {} : { temperature: options.temperature }),
    ...(options.maxTokens === undefined ? {} : { max_tokens: options.maxTokens }),
    ...(options.responseFormat === undefined ? {} : { response_format: options.responseFormat }),
  };

  const posted = await postJson(joinUrl(options.baseUrl, "chat/completions"), body, {
    apiKey: options.apiKey,
    signal: options.signal,
    fetch: options.fetch,
  });
  if (!posted.ok) return posted;

  const parsed = ReplySchema.safeParse(posted.value);
  if (!parsed.success) {
    return err(
      brainError(
        "bad_response",
        `the model server's reply is not a chat completion: ${z.prettifyError(parsed.error)}`,
      ),
    );
  }

  const [choice] = parsed.data.choices;
  return ok({
    text: choice?.message.content ?? "",
    tokens: {
      prompt: parsed.data.usage?.prompt_tokens ?? 0,
      completion: parsed.data.usage?.completion_tokens ?? 0,
    },
    model: parsed.data.model ?? options.model,
    finishReason: choice?.finish_reason ?? null,
  });
}

const ChunkSchema = z.object({
  model: z.string().optional(),
  choices: z.array(
    z.object({
      delta: z.object({ content: z.string().nullable().optional() }),
      finish_reason: z.string().nullable().optional(),
    }),
  ),
  usage: z
    .object({ prompt_tokens: z.number().optional(), completion_tokens: z.number().optional() })
    .nullable()
    .optional(),
});

/** SSE reader: buffers split UTF-8 and lines, requires a completed stream, and never exposes unvalidated effects. */
export async function chatCompletionStream(
  options: ChatCompletionOptions,
): Promise<Result<ChatCompletionReply, BrainError>> {
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
  try {
    const response = await (options.fetch ?? globalThis.fetch)(
      joinUrl(options.baseUrl, "chat/completions"),
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(options.apiKey ? { Authorization: `Bearer ${options.apiKey}` } : {}),
        },
        body: JSON.stringify({
          model: options.model,
          messages: options.messages,
          stream: true,
          stream_options: { include_usage: true },
          response_format: options.responseFormat,
          temperature: options.temperature,
          max_tokens: options.maxTokens,
        }),
        ...(options.signal ? { signal: options.signal } : {}),
      },
    );
    if (!response.ok)
      return err(
        brainError("http", `The model server answered ${response.status}`, {
          status: response.status,
        }),
      );
    if (!response.body) return err(brainError("bad_response", "Missing stream body"));
    reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "",
      text = "",
      model = options.model;
    let finished = false;
    let finishReason: string | null = null;
    let tokens: TokenCounts = { prompt: 0, completion: 0 };
    while (!finished) {
      const chunk = await reader.read();
      buffer += decoder.decode(chunk.value, { stream: !chunk.done });
      if (buffer.length > 100_000) return err(brainError("bad_response", "Stream frame too large"));
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      if (chunk.done && buffer) lines.push(buffer);
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (data === "[DONE]") {
          finished = true;
          break;
        }
        if (!data) continue;
        const parsed = ChunkSchema.parse(JSON.parse(data) as unknown);
        model = parsed.model ?? model;
        text += parsed.choices[0]?.delta.content ?? "";
        if (text.length > 100_000) return err(brainError("bad_response", "Reply stream too large"));
        finishReason = parsed.choices[0]?.finish_reason ?? finishReason;
        if (parsed.usage)
          tokens = {
            prompt: parsed.usage.prompt_tokens ?? 0,
            completion: parsed.usage.completion_tokens ?? 0,
          };
        options.onText?.(text);
      }
      if (chunk.done) break;
    }
    if (!finished) return err(brainError("bad_response", "Reply stream ended before DONE"));
    return ok({ text, model, tokens, finishReason });
  } catch (error) {
    return err(
      options.signal?.aborted
        ? abortError(options.signal)
        : brainError(error instanceof TypeError ? "network" : "bad_response", messageOf(error)),
    );
  } finally {
    await reader?.cancel().catch(() => undefined);
  }
}
