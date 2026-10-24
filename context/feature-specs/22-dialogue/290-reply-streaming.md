# 290 — Streaming Replies

Show the reply as it is generated.

## Implementation

1. Add streaming support to the OpenAI client and a `thinkStream` method on `Brain` for replies only.

2. Stream only the `say` field: prompt for `say` first and parse partial JSON conservatively, or use a two-part output (line, then JSON). Choose one, document it in `architecture-context.md`.

## Scope Limits

- other calls stay non-streaming

## Check When Done

- text appears progressively with Ollama
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
