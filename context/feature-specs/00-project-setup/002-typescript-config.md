# 002 — TypeScript Strict Config

TypeScript with strict settings shared by the web build, the worker, and Node tools. The Vite scaffold installed TypeScript 6 and created `tsconfig.json`; this spec tightens it.

## Progress

- [x] `typescript` installed as a dev dependency (6.0.3, from the Vite scaffold)
- [x] strict mode on (TypeScript 6 enables `strict` by default — verified: implicit `any` is an error)
- [x] `target: es2023`, `module: esnext`, `moduleResolution: bundler`, `noEmit: true` (from the scaffold; ES2023 replaces the ES2022 originally planned)
- [x] `npm run build` type-checks the project (`tsc && vite build`)
- [x] add `"strict": true` explicitly, so the setting is visible and doesn't depend on the compiler default
- [x] add `noUncheckedIndexedAccess: true` and `exactOptionalPropertyTypes: true`
- [x] add `"WebWorker"` to `lib` (keep `ES2023` and `DOM`)
- [x] add a `typecheck` script: `tsc --noEmit`

## Implementation

1. Keep the scaffolded `tsconfig.json` settings.

2. Add `"strict": true`, `"noUncheckedIndexedAccess": true`, and `"exactOptionalPropertyTypes": true` to `compilerOptions`.

3. Change `lib` to `["ES2023", "DOM", "WebWorker"]`.

4. Add a `typecheck` script: `tsc --noEmit`.

5. `include` is `["src"]` for now. Spec 008 extends it to cover `tools/` and config files.

## Scope Limits

- don't add path aliases yet
- don't add ESLint or Vitest yet

## Check When Done

- `npm run typecheck` passes
- indexing an array returns `T | undefined` (confirms `noUncheckedIndexedAccess`)
