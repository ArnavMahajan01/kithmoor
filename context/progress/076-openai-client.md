# 076 — OpenAI-Compatible Client

- **Spec:** [076-openai-client.md](../feature-specs/04-brain/076-openai-client.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/brain/openai-compatible-client.ts`: `chatCompletion({ baseUrl, apiKey?, model, messages, responseFormat?, temperature?, maxTokens?, signal?, fetch? })` returns the text, token counts, model name and finish reason, or a typed error. The reply body is checked with a Zod schema (`bad_response` if it is not a chat completion).
- `src/brain/http.ts`: `postJson` (the only place a model HTTP request is sent) and `joinUrl`. HTTP and network failures become `http`, `network`, `timeout`, `aborted` or `bad_response` errors.
- No retries and no streaming, as the spec says. `fetch` can be injected for tests.

## Verified

- `openai-compatible-client.test.ts` (10 tests) and `http.test.ts` (8 tests) with a stubbed `fetch`: success, a 500, a network failure, a body that is not JSON or not a chat completion, a timeout, the auth header, and optional fields being left out when not set.
- `fake-ollama.test.ts` also runs the client over real HTTP against a local fake server.
- `npm run check` passes.

## Notes

- `temperature` and `maxTokens` are optional here (the spec lists them without saying so); the adapter base always passes them.
