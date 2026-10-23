// Walkthroughs for the 20-hud guide: the real brain queue and the real model-status rules, with a made-up server that
// answers or does not, and a clock the walkthrough moves.

import { brainError } from "@brain/errors";
import { createBrainQueue } from "@brain/queue";
import { err, ok } from "@shared/result";
import {
  assessModelStatus,
  describeModelStatus,
  PROBE_AFTER_QUIET_MS,
  shouldProbe,
  type ModelStatus,
  type ProbeResult,
} from "@bridge/model-status";
import { lines } from "./kit";
import type { Walkthroughs } from "./types";

export const HUD: Walkthroughs = {
  "20-hud/00-overview.md": {
    intro:
      "The dot beside the speed buttons, from the first check to a model that stops answering, using the real queue and the real rules.",
    async run() {
      let clock = 1_000;
      const queue = createBrainQueue({ now: () => clock });
      const input = { provider: "ollama", model: "qwen2.5:1.5b" } as const;
      const status = (probe: ProbeResult | null = null): ModelStatus =>
        assessModelStatus({ ...input, stats: queue.stats(), probe });
      const show = (s: ModelStatus) => `${s.state}: ${describeModelStatus(s)}`;
      const answer = (reply: "ok" | "network") =>
        queue.run({
          priority: "near",
          start: () =>
            Promise.resolve(
              reply === "ok" ? ok("fine") : err(brainError("network", "connection refused")),
            ),
        });

      const first = status();
      const probeAtStart = shouldProbe({
        ...input,
        stats: queue.stats(),
        probe: null,
        now: clock,
        probing: false,
      });
      await answer("ok");
      const ready = status();
      clock += PROBE_AFTER_QUIET_MS;
      const probeAfterQuiet = shouldProbe({
        ...input,
        stats: queue.stats(),
        probe: null,
        now: clock,
        probing: false,
      });
      await answer("network");
      await answer("network");
      const twoFailures = status();
      await answer("network");
      const threeFailures = status();
      const probeWhileDown = shouldProbe({
        ...input,
        stats: queue.stats(),
        probe: { ok: false, at: clock },
        now: clock + 10_000,
        probing: false,
      });

      // Four calls to a model that never answers: one running, three waiting.
      const slowQueue = createBrainQueue({ now: () => clock });
      const hang = () => slowQueue.run({ priority: "far", start: () => new Promise(() => {}) });
      void [hang(), hang(), hang(), hang()];
      const busy = assessModelStatus({
        ...input,
        stats: { ...slowQueue.stats(), lastSuccessAt: 1 },
        probe: null,
      });

      return [
        {
          title: "A real model nobody has asked yet",
          text: "The dot starts grey and says it is checking. The offline mock brain would say offline instead, and is never probed.",
          code: ["src/bridge/model-status.ts#assessModelStatus"],
          show: show(first),
        },
        {
          title: "The worker probes at once",
          text: "With no sign of life yet and nothing running, the rules say to send the tiny health request now, so a model that is already off is found at the start.",
          code: ["src/bridge/model-status.ts#shouldProbe"],
          show: `probe now: ${String(probeAtStart)}`,
        },
        {
          title: "A call comes back",
          text: "The queue records when the last call succeeded. The dot is green: nothing waiting and calls are quick.",
          code: [
            "src/brain/queue.ts#createBrainQueue",
            "src/bridge/model-status.ts#assessModelStatus",
          ],
          show: show(ready),
        },
        {
          title: "Quiet for 30 seconds",
          text: "A village that makes no calls cannot tell us anything, so after 30 quiet seconds the worker sends a probe.",
          code: ["src/bridge/model-status.ts#shouldProbe"],
          show: `probe after 30 s of quiet: ${String(probeAfterQuiet)}`,
        },
        {
          title: "The server stops answering",
          text: "Calls fail with a network error. One or two failures are not enough to call the model gone. The third, in a row, is.",
          code: [
            "src/brain/queue.ts#createBrainQueue",
            "src/bridge/model-status.ts#assessModelStatus",
          ],
          show: lines(
            `after 2 failures: ${twoFailures.state}`,
            `after 3 failures: ${show(threeFailures)}`,
            `probe 10 s later: ${String(probeWhileDown)}`,
          ),
        },
        {
          title: "Busy is different from gone",
          text: "Three calls waiting behind a running one turn the dot amber. The model is there, it is just slow.",
          code: [
            "src/bridge/model-status.ts#assessModelStatus",
            "src/bridge/model-status.ts#describeModelStatus",
          ],
          show: show(busy),
        },
      ];
    },
    questions: [
      {
        q: "Why does the worker send a health probe when the village is quiet?",
        options: [
          "A quiet village makes no model calls, so without a probe the dot could not notice that the model had gone",
          "To warm the model up",
          "To measure how fast the model is",
        ],
        answer: 0,
        why: "Villagers ask the model only about every 30 game minutes, so call results alone would leave the dot stale.",
      },
      {
        q: "A single call times out. What does the dot show?",
        options: [
          "Red at once",
          "It stays as it was: one timeout may only be a slow reply, and three in a row, or a failed probe, is what turns it red",
          "Grey",
        ],
        answer: 1,
        why: "A long reply can time out on a busy GPU. The streak of three and the tiny probe tell slow from gone.",
      },
      {
        q: "Why is the dot never green with the offline mock brain?",
        options: [
          "Because the mock is slow",
          "Because green would claim a language model is running when none is, so it shows grey and says offline",
          "Because it has no icon",
        ],
        answer: 1,
        why: "The status is honest about there being no model: offline is a state of its own.",
      },
    ],
  },
};
