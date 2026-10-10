# 074 — Brain Interface

The single contract all model calls go through.

## Implementation

1. Create `src/brain/types.ts`.

2. Define `interface ThinkRequest<T> { purpose: string; system: string; messages: ChatMessage[]; schema: ZodType<T>; priority: Priority; signal?: AbortSignal; temperature?: number; maxTokens?: number }`.

3. Define `interface Brain { think<T>(req: ThinkRequest<T>): Promise<ThinkResult<T>> }` where `ThinkResult` is a `Result` with value, raw text, latency, and token counts.

4. Define `Priority = 'player' | 'near' | 'far' | 'background'`.

## Scope Limits

- no implementation

## Check When Done

- types compile and export from `src/brain/index.ts`
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
