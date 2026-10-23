# 279 — Model Status Indicator

- Spec: [279-brain-status-indicator.md](../feature-specs/20-hud/279-brain-status-indicator.md)
- Status: ✅ Done
- Date: 2026-10-23
- Branch: `feature/20-hud`

## What was done

The spec was paused first because it did not say how "reachable" is measured, when green becomes amber, or what to show before any result or with the offline brain. The author told me to go ahead with the proposal below, and it was built as written.

- **Rules** (`src/bridge/model-status.ts`, plain functions with tests): `down` after 3 calls in a row failed to reach the model (`network`, `timeout`, `http`) or a failed health probe with no success since; `busy` at 3 or more calls waiting (any priority) or an average call time over 10 s; `ready` otherwise; `checking` for a real model before anything has answered; `offline` for the offline mock brain, a replay, or a brain with no queue to ask. A probe (the existing `checkBrainHealth`, 16 tokens, player priority) is sent when nothing is running and nothing has succeeded for 30 s, at once at the start, and every 10 s while down. The offline mock brain is never probed.
- **Queue** (`src/brain/queue.ts`): `QueueStats` gains `unreachableStreak` and `lastSuccessAt`. An answered call (good or bad) resets the streak, a cancelled one leaves it.
- **Worker and protocol**: a `modelStatus` message (`ModelStatusSchema`) posted every 2 s (20 loop steps), also while paused and once with `ready`; `createWorkerHost` takes `provider` and `stats` from the brain and an optional clock. `SimClient.onModelStatus`.
- **UI**: `SimFeed.modelStatus` signal (starts as offline or checking from the `ready` model name), and `ModelDot` in the HUD beside the speed buttons: a round indicator, green, amber, red or grey, with a different icon for each state (never colour alone), the text on hover and focus and as the spoken label ("qwen2.5:1.5b is busy. 4 waiting, 1 running, calls take about 12 s.").

## Verified

- ✅ Turning Ollama off turns the dot red: in headless Brave on `npm run dev` with the real Ollama (`qwen2.5:1.5b`, `VITE_BRAIN_PROVIDER=ollama`), the dot was green with the model running. After `pkill` of `ollama serve` it turned red 23 s later (13 s in a second run, the one filmed for the video) (the hover text said "qwen2.5:1.5b is not answering. Villagers follow their routines."). After starting Ollama again it was green 7 s later (13 s in the second run). No console errors.
- ✅ Unit tests: 13 for the rules (every state, the thresholds at their edges, the probe timing, the hover text), 2 for the queue stats, 7 for the worker host with a stand-in server that is switched off and on and a test clock (offline mock never probed, probe at the start, status while paused, down after 30 quiet seconds, 10 s probes while down, back to ready), 1 for the client listener, the protocol example, and 3 for the HUD (all five states with icons and spoken labels, hover text, the feed follows status messages and unsubscribes).
- ✅ `npm run typecheck`, `npm run lint` pass; `npm run build` passes (see the phase record).

## Notes

- Red took 13 to 23 s in the two runs because the 3-failure rule needs three villager calls to fail (they happen about once per game minute); the 30 s quiet probe covers a village with no calls. A faster red would need a smaller number than 3 or an immediate probe on the first failure: not done, the author can ask.
- The numbers are first choices; they were not tuned on a long run.
