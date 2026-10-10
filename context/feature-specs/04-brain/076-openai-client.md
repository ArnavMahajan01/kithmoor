# 076 — OpenAI-Compatible Client

One HTTP client for Ollama, llama.cpp server, and cloud providers.

## Implementation

1. Create `src/brain/openai-compatible-client.ts` with `chatCompletion({ baseUrl, apiKey?, model, messages, responseFormat?, temperature, maxTokens, signal })`.

2. Use `fetch`. Parse `choices[0].message.content` and `usage`.

3. Map HTTP and network failures to typed errors.

## Scope Limits

- no retries here
- no streaming yet

## Check When Done

- unit tests with a stubbed `fetch` cover success, 500, and network failure
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
