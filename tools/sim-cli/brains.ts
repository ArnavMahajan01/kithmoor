import { withCallLog, type CallLogEntry } from "@brain/call-log";
import { createBrain } from "@brain/factory";
import { createQueuedBrain } from "@brain/queue";
import type { Env } from "@shared/env";
import { createHarnessMockBrain } from "./mock-brain";
import type { BrainBuilder } from "./runner";
import { createCast } from "@minds/cast";
import { profilesForWorld } from "@bridge/starting-world";

// The run's brain, by provider. Every one sits behind the same layers as in the game (queue → call log → adapter), with
// one call at a time, so the call order (and so a replay) doesn't depend on timing.

export type HarnessBrain = "mock" | "ollama" | "replay";

export interface BrainChoice {
  readonly provider: HarnessBrain;
  readonly runId: string;
  readonly seed: number;
  readonly env: Pick<Env, "OLLAMA_URL" | "OLLAMA_MODEL">;
  /** `replay` only: the past run's calls. */
  readonly replayEntries?: readonly CallLogEntry[] | undefined;
}

export function brainBuilder(choice: BrainChoice): BrainBuilder {
  return (log, world) => {
    if (choice.provider === "mock") {
      const adapter = createHarnessMockBrain({
        seed: choice.seed,
        cast: createCast(profilesForWorld(world())),
        world,
      });
      const logged = withCallLog(adapter, log, { runId: choice.runId });
      const brain = createQueuedBrain(logged, { maxConcurrent: 1 });
      return { brain, model: "mock", stats: brain.stats };
    }
    const brain = createBrain(
      {
        BRAIN_PROVIDER: choice.provider,
        OLLAMA_URL: choice.env.OLLAMA_URL,
        OLLAMA_MODEL: choice.env.OLLAMA_MODEL,
      },
      { runId: choice.runId, callLog: log, replayEntries: choice.replayEntries, maxConcurrent: 1 },
    );
    return { brain, model: brain.model, stats: brain.stats };
  };
}
