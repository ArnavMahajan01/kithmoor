import { createFocusMute } from "./audio/focus-mute";
import { createSoundEffects } from "./audio/sound-effects";
import { createAudioLibrary } from "./audio/audio-library";
import { audioAssetKey } from "./audio/assets";
import { createAudioManager } from "./audio/audio-manager";
import type { WorkerPerformance } from "@bridge/worker-performance";
import { playtestManifest } from "./map/playtest";
import { Engine } from "@babylonjs/core/Engines/engine";
import { Scene } from "@babylonjs/core/scene";
import { createSimClient, type SimClient, type StartOptions } from "@bridge/sim-client";
import { createLogger } from "@shared/logger";
import { createAssetStore } from "./assets/asset-store";
import { MANIFEST } from "./assets/manifest";
import { configureEngine, configureScene, RENDER_CONFIG } from "./config";
import { graphicsForPreferences } from "./graphics-settings";
import { createBootState } from "./states/boot-state";
import type { GameContext, GameUiLink } from "./states/game-state";
import { createLoadingState } from "./states/loading-state";
import { createStateMachine } from "./states/state-machine";
import { createTitleState } from "./states/title-state";
import { createWorldState } from "./states/world-state";
import "./game.css";

// Starts the game (spec 209): a canvas inside the host element, a WebGL 2 engine with antialiasing, the shared scene,
// the state machine (boot → loading → world, spec 211) and the render loop, resized with the window.

/** The world the game starts until there is a title screen and save slots. */
export const DEFAULT_START: StartOptions = { seed: 1, mystery: "stolen-relic" };

export interface RunningGame {
  /** Stops the render loop and the states, and disposes the scene and engine. */
  stop(): void;
}

export interface GameOptions {
  readonly startAtTitle?: boolean | undefined;
  /** A desktop shell may provide its own shutdown action. */
  readonly quit?: (() => void) | undefined;
  /** Host-supplied sim for dev demos and integration tests; the normal game uses its bundled worker. */
  readonly createSimClient?: (() => SimClient) | undefined;
  /** The HTML overlay (src/ui), which the world state feeds with the sim and asks about text focus. */
  readonly ui?: GameUiLink | undefined;
}

export function startGame(host: HTMLElement, options: GameOptions = {}): RunningGame {
  const logger = createLogger("game");
  const canvas = document.createElement("canvas");
  canvas.className = "game-canvas";
  host.append(canvas);

  const currentGraphics = () =>
    graphicsForPreferences(
      options.ui?.graphicsPreset?.() ?? "medium",
      import.meta.env.DEV ? location.search : "",
    );
  const settings = currentGraphics();
  const engine = new Engine(canvas, RENDER_CONFIG.antialias, {
    // Hardware scaling (the render scale) is set by hand; the device pixel ratio is applied through it.
    adaptToDeviceRatio: true,
    disableWebGL2Support: false,
    stencil: true,
  });
  configureEngine(engine, settings);
  const scene = new Scene(engine);
  configureScene(scene);
  const assets = createAssetStore();
  const audio = createAudioManager({ logger });
  const focusMute = createFocusMute(audio, window, document);
  const stopAudioPreferences =
    options.ui?.onAudioPreferences?.((value) => {
      audio.setVolumes(value);
      focusMute.setEnabled(value.muteUnfocused ?? true);
    }) ?? (() => {});
  let effects: ReturnType<typeof createSoundEffects> | null = null;
  let effectLibrary: ReturnType<typeof createAudioLibrary> | null = null;
  const stopAudioCues = options.ui?.onAudioCue?.((cue) => effects?.cue(cue)) ?? (() => {});
  const unlockAudio = () => {
    void audio.resume().then((ready) => {
      if (ready) {
        window.removeEventListener("pointerdown", unlockAudio);
        window.removeEventListener("keydown", unlockAudio);
      }
    });
  };
  window.addEventListener("pointerdown", unlockAudio);
  window.addEventListener("keydown", unlockAudio);

  let workerPerformance: WorkerPerformance | null = null;
  let unsubscribePerformance = () => {};
  const makeClient = () => {
    unsubscribePerformance();
    workerPerformance = null;
    const client = options.createSimClient?.() ?? createSimClient();
    if (import.meta.env.DEV)
      unsubscribePerformance =
        client.onPerformance?.((value) => {
          workerPerformance = value;
        }) ?? (() => {});
    return client;
  };
  const context: GameContext = {
    engine,
    scene,
    overlay: host,
    ui: options.ui,
    logger,
    get settings() {
      return currentGraphics();
    },
    manifest: playtestManifest(MANIFEST, location.search, import.meta.env.DEV),
    assets,
    audio,
    createSimClient: makeClient,
    start: DEFAULT_START,
    startAtTitle: options.startAtTitle ?? options.createSimClient === undefined,
    quit: options.quit,
    go: (name) => {
      if ((name === "world" || name === "title") && !effects) {
        effectLibrary = createAudioLibrary(audio, (id) => assets.audio(audioAssetKey(id)), logger);
        effects = createSoundEffects(audio, effectLibrary.load);
      }
      return machine.go(name);
    },
  };
  const machine = createStateMachine(
    {
      boot: createBootState(context),
      loading: createLoadingState(context),
      title: createTitleState(context),
      world: createWorldState(context),
    },
    createLogger("state"),
  );

  engine.runRenderLoop(() => {
    // Until a state adds a camera there is nothing to draw, only the sky colour.
    if (scene.activeCamera) scene.render();
    else engine.clear(scene.clearColor, true, true, true);
  });
  const resize = () => engine.resize();
  window.addEventListener("resize", resize);

  let stopInspector = () => {};
  let stopPerf = () => {};
  let stopOverlay = () => {};
  let stopped = false;
  if (import.meta.env.DEV) {
    void import("./dev/performance-overlay").then(({ bindPerformanceOverlay }) => {
      if (!stopped)
        stopOverlay = bindPerformanceOverlay(scene, () =>
          machine.current?.name === "world" ? workerPerformance : null,
        );
    });
    void import("./dev/inspector").then(({ bindInspectorKey }) => {
      stopInspector = bindInspectorKey(scene);
    });
    if (new URLSearchParams(location.search).has("perf")) {
      void import("./dev/perf").then(({ logFrameTimes }) => {
        stopPerf = logFrameTimes(engine, logger, () => machine.current?.name === "world");
      });
    }
  }

  void machine.go("boot");

  return {
    stop() {
      stopped = true;
      stopOverlay();
      stopAudioPreferences();
      focusMute.dispose();
      stopAudioCues();
      effects?.dispose();
      effectLibrary?.dispose();
      window.removeEventListener("pointerdown", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);
      audio.dispose();
      unsubscribePerformance();
      stopInspector();
      stopPerf();
      window.removeEventListener("resize", resize);
      engine.stopRenderLoop();
      machine.stop();
      assets.dispose();
      scene.dispose();
      engine.dispose();
      canvas.remove();
    },
  };
}
