import { z } from "zod";
import { err, ok, type Result } from "@shared/result";
import { brainError, type BrainError } from "./errors";
import { joinUrl, postJson } from "./http";
import type { JsonSchema } from "./schema";
import type { ChatMessage, TokenCounts } from "./types";

// One HTTP client for every server that speaks the OpenAI chat API: Ollama, the llama.cpp server, and cloud
// providers. No retries here and no streaming yet; the adapter base decides what to do about failures.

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
