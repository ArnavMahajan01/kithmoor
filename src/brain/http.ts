import { err, ok, type Result } from "@shared/result";
import { abortError, brainError, messageOf, type BrainError } from "./errors";

// The only place that sends HTTP requests to a model server. The chat client, the embedder, and the Ollama
// warm-up all go through `postJson`, so every failure becomes the same typed `BrainError`.

export interface PostJsonOptions {
  /** Sent as `Authorization: Bearer …`. Local servers ignore it. */
  readonly apiKey?: string | undefined;
  readonly signal?: AbortSignal | undefined;
  /** Replaces the global `fetch`. Tests pass a stub; nothing else should. */
  readonly fetch?: typeof fetch | undefined;
}

const MAX_ERROR_BODY = 200;

/** `joinUrl("http://host/v1/", "/chat/completions")` is `http://host/v1/chat/completions`. O(L). */
export function joinUrl(base: string, path: string): string {
  return `${base.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
}

/**
 * POSTs `body` as JSON and returns the parsed JSON reply (as `unknown`: the caller validates it).
 *
 * - The request could not be sent or the connection failed: `network`.
 * - The signal aborted (timeout or cancel): `timeout` or `aborted`.
 * - Status outside 200–299: `http`, with the status and the start of the body.
 * - The reply is not JSON: `bad_response`.
 *
 * Does not retry. O(size of the reply).
 */
export async function postJson(
  url: string,
  body: unknown,
  options: PostJsonOptions = {},
): Promise<Result<unknown, BrainError>> {
  const { apiKey, signal } = options;
  const send = options.fetch ?? globalThis.fetch;

  let response: Response;
  try {
    response = await send(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(apiKey === undefined || apiKey === "" ? {} : { Authorization: `Bearer ${apiKey}` }),
      },
      body: JSON.stringify(body),
      ...(signal === undefined ? {} : { signal }),
    });
  } catch (thrown) {
    if (signal?.aborted === true) return err(abortError(signal));
    return err(brainError("network", `could not reach the model server: ${messageOf(thrown)}`));
  }

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    const detail = text.trim().slice(0, MAX_ERROR_BODY);
    return err(
      brainError(
        "http",
        `the model server answered ${response.status}${detail === "" ? "" : `: ${detail}`}`,
        {
          status: response.status,
        },
      ),
    );
  }

  try {
    return ok((await response.json()) as unknown);
  } catch (thrown) {
    if (signal?.aborted === true) return err(abortError(signal));
    return err(
      brainError("bad_response", `the model server's reply was not JSON: ${messageOf(thrown)}`),
    );
  }
}
