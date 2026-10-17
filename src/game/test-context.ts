import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Scene } from "@babylonjs/core/scene";
import type { ToWorker } from "@bridge/protocol";
import { createSimClient, type WorkerLike } from "@bridge/sim-client";
import { createWorkerHost, type WorkerHost } from "@bridge/worker-host";
import { createLogger, type Logger } from "@shared/logger";
import { createAssetStore } from "./assets/asset-store";
import type { AssetManifest } from "./assets/manifest";
import { configureScene } from "./config";
import { graphicsSettings } from "./graphics-settings";
import type { GameContext, StateName } from "./states/game-state";

// Test helpers for src/game: a GPU-free engine and scene, and the real sim worker host (with its default offline
// `mock` brain) running in this thread behind the real sim client, driven step by step (as the bridge tests do). Not used by the game itself.

/** A worker that runs the real host in this thread; messages are structured-cloned both ways, as postMessage would. */
export type TestWorker = WorkerLike & { host: WorkerHost; terminated: boolean };

export function inProcessWorker(logger: Logger): TestWorker {
  const worker: TestWorker = {
    onmessage: null,
    onerror: null,
    onmessageerror: null,
    postMessage: (message: ToWorker) => host.receive(structuredClone(message)),
    terminate: () => {
      worker.terminated = true;
    },
    host: undefined as unknown as WorkerHost,
    terminated: false,
  };
  const host = createWorkerHost({
    post: (message) =>
      worker.onmessage?.({ data: structuredClone(message) } as MessageEvent<unknown>),
    logger,
  });
  worker.host = host;
  return worker;
}

export interface TestGame {
  readonly context: GameContext;
  /** The in-process workers made so far, newest last. */
  readonly workers: TestWorker[];
  /** Every state switch asked for, in order. */
  readonly switches: StateName[];
  dispose(): void;
}

export function testGame(manifest: AssetManifest = []): TestGame {
  const quiet = createLogger("test", { sink: () => {} });
  const engine = new NullEngine();
  const scene = new Scene(engine);
  configureScene(scene);
  const workers: TestWorker[] = [];
  const switches: StateName[] = [];
  const assets = createAssetStore();
  const context: GameContext = {
    engine,
    scene,
    overlay: null as unknown as HTMLElement,
    logger: quiet,
    settings: graphicsSettings(),
    manifest,
    assets,
    createSimClient: () => {
      const worker = inProcessWorker(quiet);
      workers.push(worker);
      return createSimClient({ createWorker: () => worker, logger: quiet });
    },
    start: { seed: 1, mystery: "stolen-relic" },
    go: (name) => {
      switches.push(name);
      return Promise.resolve();
    },
  };
  return {
    context,
    workers,
    switches,
    dispose() {
      assets.dispose();
      scene.dispose();
      engine.dispose();
    },
  };
}
