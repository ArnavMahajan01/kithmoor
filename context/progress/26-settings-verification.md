# Phase 26 verification

Date: 2026-10-25
Status: Complete
Branch: feature/26-settings

Specs 326–333 implement validated browser preferences, four-tab modal, deferred backend replacement, independent Ollama health tests, performance profiles, live game/accessibility preferences and conflict-safe keyboard remapping. Each spec has its own record. Guide/story/visual panel/six-step walkthrough and plain-data type examples are updated.

Final implementation checks pass: typecheck, lint, build and 284 test files / 2,324 tests. Final guide panel/walkthrough check: 152 tests. New type-example recheck: 5 tests. No sim purity violations. Backend configuration, performance settings and external preference data are checked at their boundaries; model output still follows existing validation and sim rules. All direct UI/game communication uses plain ports. New optional scheduling inputs retain earlier callers' defaults. Three-day seed-42 mock before/after both end with 302 calls, no fallbacks/stalls and hash 0da69ff2bcb291. Prompt builders and versions were not edited.

Browser checks cover modal ownership and bounds at scales 1/1.5, backend acknowledgement without world restart, disabled Cloud DOM state, actual Ollama health success/error without draft persistence, next-entry renderer scale, live text speed and game speed, 140% accessibility across overlay/bubbles/Journal, and remapped movement/Journal/Inspector. A paused-speed feedback delay found in the browser was fixed and regression-tested. All completed browser checks report zero page errors. Real health observation: qwen2.5:1.5b 1,432 ms, unreachable local port 15 ms. Temporary servers were stopped by their wrapper.

Article 37, T106–T107/R42/I29 and 71.73-second landscape/portrait videos are local ignored drafts. The tour uses scripted villagers in the real 3D game, an actual local Ollama health check, normal simulation speed and readable holds. Both are 30 fps H.264/yuv420p with AAC stereo, at 1280×720 and 1080×1920. Inspected beginning/middle/end frames. Raw source, timing and worker events are retained. Social checks pass across 37 articles and 29 Instagram posts. No image generation, uploads or pushes. Earlier files, media and branches remain preserved.

Scope details: Cloud is disabled until phase 32, Built-in remains later, Audio controls await phase 29, and read-minds item mode remains locked pending its item design. Thinking preset changes apply live; heavy rendering resources use the selected preset on the next village entry, explicitly stated in UI. Escape cancellation and arrow/Space alternate controls remain fixed and documented. No gamepad remapping. Project skills and socials remain ignored by repository policy.
