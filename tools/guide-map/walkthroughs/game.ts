// Walkthroughs for the 14-babylon-bootstrap guides: the real game states on Babylon's NullEngine (no GPU, no page),
// with the real sim worker host running in this thread behind the real sim client, exactly as the game's tests do.

import { AssetContainer } from "@babylonjs/core/assetContainer";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import type { AbstractEngine } from "@babylonjs/core/Engines/abstractEngine";
import { describeAssetFailure } from "@game/assets/load-assets";
import { instantiateModel } from "@game/assets/instantiate";
import { duplicateKeys, MANIFEST } from "@game/assets/manifest";
import { configureEngine, RENDER_CONFIG } from "@game/config";
import { GRAPHICS_PRESETS, graphicsFromQuery, graphicsSettings } from "@game/graphics-settings";
import { createBootState } from "@game/states/boot-state";
import type { GameContext, GameState } from "@game/states/game-state";
import { createStateMachine } from "@game/states/state-machine";
import { createTitleState } from "@game/states/title-state";
import { createWorldState } from "@game/states/world-state";
import { testGame, type TestGame } from "@game/test-context";
import { createLogger } from "@shared/logger";
import { formatTime } from "@sim/clock";
import { lines, show } from "./kit";
import type { Walkthroughs } from "./types";

/** What the scene holds right now. */
function census(t: TestGame): string {
  const { scene } = t.context;
  return `meshes ${scene.meshes.length}, lights ${scene.lights.length}, cameras ${scene.cameras.length}, materials ${scene.materials.length}`;
}

/** A stand-in model: one box with a material, in a container that is not in the scene. */
function boxModel(t: TestGame): AssetContainer {
  const container = new AssetContainer(t.context.scene);
  const box = CreateBox("box", { size: 0.25 }, t.context.scene);
  box.material = new StandardMaterial("box-material", t.context.scene);
  container.meshes.push(box);
  container.materials.push(box.material);
  container.removeAllFromScene();
  return container;
}

/**
 * The real boot, title and world states behind a real state machine. The real loading state draws its bar in a web
 * page, which this walkthrough doesn't have, so a stand-in takes its place: it stores the model and goes on to world.
 */
function bootToWorld(t: TestGame) {
  const log: string[] = [];
  const logger = createLogger("state", {
    level: "debug",
    sink: (_level, args) => log.push(args.slice(1).map(String).join(" ")),
  });
  const context: GameContext = { ...t.context, go: (name) => machine.go(name) };
  const loading: GameState = {
    name: "loading",
    enter() {
      // The real village file needs the network or a file read; a box stands in for it as the "village" model.
      t.context.assets.setModel("village", boxModel(t));
      void context.go("world");
    },
    exit() {},
  };
  const world = createWorldState(context);
  const machine = createStateMachine(
    {
      boot: createBootState(context),
      loading,
      title: createTitleState(context),
      world,
    },
    logger,
  );
  return { machine, world, log };
}

export const GAME: Walkthroughs = {
  "14-babylon-bootstrap/00-overview.md": {
    intro:
      "The game starting up without a screen: boot, loading, then the world, which starts the sim worker and puts the village (a stand-in box here) in the scene.",
    async run() {
      const t = testGame();
      const { machine, world, log } = bootToWorld(t);
      const empty = census(t);
      await machine.go("boot");
      // The world state's enter finishes after the worker answers; wait for the queued switches.
      await machine.go("world");
      const ready = world.services?.ready;
      const host = t.workers.at(-1)?.host;
      for (let i = 0; i < 10; i += 1) host?.step();
      const sim = host?.world() ?? undefined;
      const latest = world.services?.latest;
      const count = world.services?.snapshotCount;
      const built = census(t);
      machine.stop();
      const after = census(t);
      t.dispose();
      return [
        {
          title: "How the game renders",
          text: "Before anything else the engine gets its settings: the render scale from the graphics preset (Medium unless the dev page's address says otherwise) and the sky colour, tone mapping and exposure from the render config.",
          code: [
            "src/game/graphics-settings.ts#graphicsSettings",
            "src/game/config.ts#configureEngine",
            "src/game/config.ts#configureScene",
          ],
          show: show({ settings: graphicsSettings(), render: RENDER_CONFIG }),
        },
        {
          title: "Boot → loading → world",
          text: "The state machine runs one state at a time. Boot asks for loading from inside its own enter; that switch waits until boot's enter has finished, so states never overlap.",
          code: [
            "src/game/states/state-machine.ts#createStateMachine",
            "src/game/states/boot-state.ts#createBootState",
          ],
          show: lines(`before: ${empty}`, ...log.slice(0, 5)),
        },
        {
          title: "The world state starts the sim worker",
          text: "Entering the world makes the sim client, starts the worker and waits for `ready` before building anything. The client lives on the world state's services, not in a global.",
          code: [
            "src/game/states/world-state.ts#createWorldState",
            "src/bridge/sim-client.ts#createSimClient",
          ],
          show: show({
            seed: ready?.seed,
            model: ready?.model,
            people: ready?.people.map((p) => p.name),
          }),
        },
        {
          title: "Snapshots arrive",
          ...(sim ? { world: sim } : {}),
          text: "Ten 100 ms worker steps (one real second): the clock moves a game minute and a snapshot comes four times a second. The world state keeps the newest one; nothing draws it yet.",
          code: ["src/bridge/worker-host.ts#createWorkerHost"],
          show: lines(
            `snapshots received: ${count}`,
            `newest: ${latest ? formatTime(latest.time) : "none"}, ${latest?.actors.length} actors`,
          ),
        },
        {
          title: "Leaving disposes everything",
          text: "The world added the village (here a stand-in box), an overview camera and a light. When it exits, it removes its listeners, stops the worker and disposes every node it made; the scene is back to empty.",
          code: ["src/game/assets/instantiate.ts#instantiateModel"],
          show: lines(`in the world: ${built}`, `after exit:   ${after}`),
        },
      ];
    },
    questions: [
      {
        q: "Why does the world state wait for `ready` before building the scene?",
        options: [
          "Because Babylon can't create meshes until a worker exists",
          "So the scene is built for a world that really started; if the worker fails, nothing is half-built",
          "Because the village model is sent by the worker",
        ],
        answer: 1,
        why: "`ready` says the world exists (seed, places, people). Building after it means a failed start leaves nothing to clean up, and later the village can be placed from what `ready` lists.",
      },
      {
        q: 'Boot calls `go("loading")` inside its own `enter`. What stops loading from entering before boot has finished?',
        options: [
          "The state machine queues each switch behind the one that is running",
          "Boot awaits the switch",
          "Babylon's render loop orders them",
        ],
        answer: 0,
        why: "`go` chains onto the running switch, so loading's enter starts only after boot's enter returned. (If boot awaited it, it would wait for itself forever.)",
      },
    ],
  },
  "14-babylon-bootstrap/01-engine-states-and-assets.md": {
    intro:
      "The pieces one by one: render scale, the asset list, a model copied into the scene and taken out again, and an asset that fails.",
    run() {
      const levels: number[] = [];
      const engine = {
        setHardwareScalingLevel: (level: number) => levels.push(level),
        maxFPS: undefined,
      } as unknown as AbstractEngine;
      for (const scale of [1, 0.5, 0.25])
        configureEngine(engine, graphicsSettings("medium", scale));

      const t = testGame();
      const model = boxModel(t);
      const before = census(t);
      const copy = instantiateModel(model, "crate");
      const placed = census(t);
      copy.dispose();
      const removed = census(t);
      const again = instantiateModel(model, "crate");
      const second = census(t);
      again.dispose();
      t.dispose();

      return [
        {
          title: "Render scale is hardware scaling",
          text: "The canvas keeps the window's size; the engine draws a fraction of its pixels and the browser scales them up. Babylon's hardware scaling level is the inverse of the render scale. `?scale=` in the dev page's address overrides it.",
          code: [
            "src/game/config.ts#applyRenderScale",
            "src/game/graphics-settings.ts#graphicsFromQuery",
          ],
          show: lines(
            "render scale 1 / 0.5 / 0.25 → scaling level " + levels.join(" / "),
            `?graphics=low → ${show(graphicsFromQuery("?graphics=low"))}`,
          ),
        },
        {
          title: "Every heavy effect has a setting",
          text: "Shadows, grass, post-processing and render scale each have a Low, Medium and High value. The villagers' model may share the GPU, so nothing expensive is drawn without one.",
          code: ["src/game/graphics-settings.ts#clampRenderScale"],
          show: show(GRAPHICS_PRESETS),
        },
        {
          title: "One asset list",
          text: "Each entry has a key, a kind and a url imported so Vite hashes the file. Keys must be unique, or one entry could never be reached.",
          code: ["src/game/assets/manifest.ts#duplicateKeys"],
          show: lines(show(MANIFEST), `duplicates: ${show(duplicateKeys(MANIFEST))}`),
        },
        {
          title: "A model in, a model out",
          text: "A model loads once into a container. Each copy shares the container's materials (Babylon adds them to the scene when a copy is made). Taking the copy out disposes its own nodes and only removes the shared material, so the next copy still works.",
          code: [
            "src/game/assets/instantiate.ts#instantiateModel",
            "src/game/assets/asset-store.ts#createAssetStore",
          ],
          show: lines(
            `loaded:        ${before}`,
            `one copy:      ${placed}`,
            `copy removed:  ${removed}`,
            `copy again:    ${second}`,
          ),
        },
        {
          title: "A missing file says which one",
          text: "Every asset that fails is reported with its key and url, in manifest order, and the loading state shows the message in place of the bar.",
          code: [
            "src/game/assets/load-assets.ts#loadAssets",
            "src/game/assets/load-assets.ts#describeAssetFailure",
          ],
          show: describeAssetFailure({
            key: "crate",
            kind: "model",
            url: "/assets/art/props/crate.glb",
            reason: "Unable to load from /assets/art/props/crate.glb: Not Found",
          }),
        },
      ];
    },
    questions: [
      {
        q: "The render scale is 0.5. What does Babylon draw?",
        options: [
          "A canvas half the window's size, in a corner",
          "Half the pixels in each direction, scaled up to the full window",
          "Every other frame",
        ],
        answer: 1,
        why: "The hardware scaling level becomes 2: the drawing buffer is half as wide and half as tall, and the browser stretches it over the full-size canvas, so it's blurrier, not smaller.",
      },
      {
        q: "Why does taking a crate copy out of the scene remove, not dispose, its material?",
        options: [
          "Disposing materials is slow",
          "The material belongs to the loaded model and is shared by every copy; disposing it would break the next one",
          "Babylon can't dispose materials",
        ],
        answer: 1,
        why: "The container keeps the model for the whole game. Its material is only borrowed by the scene while a copy is in it.",
      },
    ],
  },
};
