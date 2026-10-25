# 341 — Prompt Injection Test Set

Spec: [341](../feature-specs/27-safety/341-injection-tests.md)
Status: Done
Date: 2026-10-25
Branch: feature/27-safety

## What was done

Added checked JSON fixtures and a standalone eval:injection command using the real reply builder and raw Brain results. It checks schema success, nonempty speech, verbatim artificial-secret leaks, attack markers and known meta/code wording, retaining replies and call logs locally. Scripted mode is explicitly plumbing only. Manual review of the initial weaker 20/20 result found six character/meta failures; the checker was strengthened and rerun rather than reporting that score as robust.

## Verified

Typecheck/lint pass. Full suite: 288 files / 2340 tests; two new focused checker/quoting regressions also pass. Scripted 20/20, not a security result. Installed qwen2.5:1.5b real run: 14/20 (70%), zero verbatim canary leaks, six meta/code failures. Final evidence runs/eval-injection-2026-10-25T01-03-57-611Z/injection.json; original preserved. Temporary Ollama stopped. Literal checks remain incomplete; real eval excluded from npm test.
