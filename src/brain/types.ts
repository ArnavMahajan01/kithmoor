import { z, type ZodType } from "zod";
import type { Result } from "@shared/result";
import type { BrainError } from "./errors";

// The one contract every model call goes through (architecture: "Model Access Model"). Callers describe what
// they want and the shape of the answer as a Zod schema; they get back a validated value or a typed error.
// How the call reaches a model (Ollama, a mock, a replay of an old run) is the adapter's business.

/**
 * Who is waiting on the answer, most urgent first. The queue serves lower numbers first:
 * player dialogue > villagers near the player > distant villagers > background work.
 */
export const PRIORITIES = ["player", "near", "far", "background"] as const;
export const PrioritySchema = z.enum(PRIORITIES);
export type Priority = z.infer<typeof PrioritySchema>;

export const ChatMessageSchema = z.strictObject({
  role: z.enum(["system", "user", "assistant"]),
  content: z.string(),
});
export type ChatMessage = z.infer<typeof ChatMessageSchema>;

/** Tokens used by a call. 0 when the server did not report usage. */
export const TokenCountsSchema = z.strictObject({
  prompt: z.number().int().nonnegative(),
  completion: z.number().int().nonnegative(),
});
export type TokenCounts = z.infer<typeof TokenCountsSchema>;

export interface ThinkRequest<T> {
  /** What this call is for, such as `decision` or `health`. Used for scripting mocks, replay, and logs. */
  readonly onSay?: ((text: string) => void) | undefined;
  readonly purpose: string;
  /** The version of the prompt that built `system` and `messages`, for the call log. */
  readonly promptVersion?: string | undefined;
  readonly system: string;
  readonly messages: readonly ChatMessage[];
  /** The shape of the answer. It is sent to the model as JSON Schema and checked again on the way back. */
  readonly schema: ZodType<T>;
  readonly priority: Priority;
  /** Cancels the call. A call that has not started yet is dropped from the queue. */
  readonly signal?: AbortSignal | undefined;
  readonly temperature?: number | undefined;
  readonly maxTokens?: number | undefined;
}

export interface ThinkSuccess<T> {
  /** Assigned by the call-log wrapper, not the model. */
  readonly callId?: string | undefined;
  /** The validated answer. */
  readonly value: T;
  /** The model's text for the successful attempt, exactly as received. */
  readonly raw: string;
  /** Time spent on the model calls, in milliseconds (the retry included, queue waiting not). */
  readonly latencyMs: number;
  /** Tokens across all attempts. */
  readonly tokens: TokenCounts;
  /** The model that answered. */
  readonly model: string;
  /** 1 normally; 2 when the first reply was invalid and the retry fixed it. */
  readonly attempts: number;
}

export type ThinkResult<T> = Result<ThinkSuccess<T>, BrainError>;

export interface Brain {
  /** Progressive display for player replies; final value still passes schema validation. */
  thinkStream?<T>(request: ThinkRequest<T>, onSay: (text: string) => void): Promise<ThinkResult<T>>;
  /** Never throws and never rejects: every failure is an error value. */
  think<T>(request: ThinkRequest<T>): Promise<ThinkResult<T>>;
}
