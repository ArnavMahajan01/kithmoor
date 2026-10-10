import { z } from "zod";
import type { BrainError } from "./errors";
import type { Result } from "@shared/result";

// Helpers for brain tests only: a stub `fetch`, canned server replies, and a sample reply schema.

/** A small reply shaped like a villager decision: flat, with limits and an enum, as the structured-output skill asks. */
export const TestDecisionSchema = z.strictObject({
  thought: z.string().max(200),
  intent: z.string().max(80),
  plan: z.array(z.enum(["move_to", "pick_up", "say", "wait"])).max(5),
});
export type TestDecision = z.infer<typeof TestDecisionSchema>;

export const GOOD_DECISION: TestDecision = {
  thought: "Bread is rising.",
  intent: "bake",
  plan: ["wait"],
};

export interface RecordedRequest {
  readonly url: string;
  readonly method: string;
  readonly headers: Readonly<Record<string, string>>;
  readonly body: unknown;
}

export type StubResponder = (
  request: RecordedRequest,
  signal: AbortSignal | undefined,
) => Response | Promise<Response>;

/** A `fetch` replacement that records every request and answers with `respond`. */
export function stubFetch(respond: StubResponder): {
  fetch: typeof fetch;
  requests: RecordedRequest[];
} {
  const requests: RecordedRequest[] = [];
  const stub = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const request: RecordedRequest = {
      url: typeof input === "string" ? input : input instanceof URL ? input.href : input.url,
      method: init?.method ?? "GET",
      headers: Object.fromEntries(new Headers(init?.headers).entries()),
      body: typeof init?.body === "string" ? (JSON.parse(init.body) as unknown) : undefined,
    };
    requests.push(request);
    return respond(request, init?.signal ?? undefined);
  };
  return { fetch: stub, requests };
}

/** A chat completion reply carrying `content`, as an OpenAI-compatible server would send it. */
export function chatReply(
  content: string | null,
  extra: {
    usage?: { prompt_tokens: number; completion_tokens: number } | null;
    finishReason?: string;
  } = {},
): Response {
  return Response.json({
    id: "chatcmpl-1",
    model: "stub-model",
    choices: [
      {
        index: 0,
        message: { role: "assistant", content },
        finish_reason: extra.finishReason ?? "stop",
      },
    ],
    ...(extra.usage === null
      ? {}
      : { usage: extra.usage ?? { prompt_tokens: 10, completion_tokens: 5 } }),
  });
}

/** Never answers; ends only when the request's signal aborts, like a real hung connection. */
export const hangingResponder: StubResponder = (_request, signal) =>
  new Promise<Response>((_resolve, reject) => {
    const abort = (): void => {
      reject(
        signal?.reason instanceof Error ? signal.reason : new DOMException("aborted", "AbortError"),
      );
    };
    if (signal?.aborted === true) abort();
    else signal?.addEventListener("abort", abort, { once: true });
  });

/** Unwraps a result in a test, failing loudly with the error if it was not ok. */
export function expectOk<T>(result: Result<T, BrainError | string>): T {
  if (!result.ok) throw new Error(`expected ok, got error: ${JSON.stringify(result.error)}`);
  return result.value;
}

/** Unwraps the error of a failed result in a test. */
export function expectErr<E>(result: Result<unknown, E>): E {
  if (result.ok) throw new Error(`expected an error, got ok: ${JSON.stringify(result.value)}`);
  return result.error;
}
