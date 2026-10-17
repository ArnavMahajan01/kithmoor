# 198 — Skill: Web Workers

- **Spec:** [198-skill-web-workers.md](../feature-specs/13-worker-bridge/198-skill-web-workers.md)
- **Status:** ✅ Done
- **Date:** 2026-10-17

## What was done

- Searched for a community skill first (`npx skills find web-workers`): only generic `javascript-pro` skills, `bun-workers` (Bun, not browsers), a PixiJS environments skill and a 3-install `fec-web-workers`. None kept; recorded in `.claude/skills/README.md`.
- `.claude/skills/web-workers/SKILL.md`: who lives on which side, module workers through Vite (the inline `new URL(...)` pattern, checking the worker chunk in `dist/`, testing the message handler as a plain function since Vitest runs in `node`), Zod-validated `ToWorker` / `FromWorker` messages with `assertNever` switches, determinism across the boundary (wall-clock time only in the bridge loop, the mind loop never blocks ticking, queued player commands, plain data only), snapshot size and batching (4 Hz `RenderSnapshot`, one `events` batch per tick, structured clone vs transfer, newest snapshot wins, events never dropped), and errors (try/catch every step, `error` messages, `unhandledrejection`, `onerror` / `onmessageerror`, a silent-worker check). `## Links`: MDN Web Workers API, Vite Web Workers, plus MDN structured clone and transferable objects.
- Listed in `.claude/skills/README.md`.

## Verified

- Every link in `## Links` returns 200; the Vite page has the `#web-workers` anchor.
- Names the skill points to exist: `assertNever` (`src/shared/assert-never.ts`), `quotePlayerText` (`src/minds/prompts/helpers.ts`), `runMindStep`, `runConversationStep`, `runBackgroundWork`, `worker.format: "es"` in `vite.config.ts`.
- Checked against the context files and `eslint.config.js`: `game`/`ui` may import sim types only (`import type`), as the skill says; the `Date.now` / `Math.random` ban covers `src/sim` only, so the bridge loop may read `performance.now()`. Nothing contradicts `architecture-context.md` or `code-standards.md`.
- No project code changed, so typecheck/lint/test were not needed.

## Notes

- The skill appeared in this session's skill list straight after it was written.
- `.claude/` is gitignored (an open follow-up), so the skill isn't in git.
