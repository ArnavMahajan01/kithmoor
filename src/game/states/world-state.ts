import { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { Ready, SimClient } from "@bridge/sim-client";
import type { RenderSnapshot } from "@bridge/render-snapshot";
import { instantiateModel } from "../assets/instantiate";
import type { GameContext, GameState } from "./game-state";

// The world (specs 211 and 215): starts the sim worker through the sim client, waits for `ready`, then builds the
// scene. For now that is a camera, one light and the test crate; the village scene comes with the maps phase (15).
// Snapshots are received and kept, not drawn yet. Everything is undone in `exit`: listeners removed, the worker
// stopped, every node this state made disposed.

/** What the world state holds while it runs. Lives on the state, never in a global (spec 215). */
export interface WorldServices {
  readonly sim: SimClient;
  readonly ready: Ready;
  /** The newest snapshot, or null before the first. Older ones are dropped (the `web-workers` skill). */
  readonly latest: RenderSnapshot | null;
  readonly snapshotCount: number;
}

export interface WorldGameState extends GameState {
  /** Null until the sim is ready, and after exit. */
  readonly services: WorldServices | null;
}

/** The Meadow palette's sky fill (`context/ui-context.md`). */
const SKY_FILL = Color3.FromHexString("#bfe3f5");
/** The Meadow palette's shadow tint, for the hemisphere's ground side. */
const SHADOW_TINT = Color3.FromHexString("#2b4566");

export function createWorldState(context: GameContext): WorldGameState {
  let services: WorldServices | null = null;
  let disposers: (() => void)[] = [];
  let session = 0;

  function buildScene(): void {
    const { scene } = context;
    const camera = new ArcRotateCamera(
      "world-camera",
      -Math.PI / 4,
      Math.PI / 3.2,
      3,
      Vector3.Zero(),
      scene,
    );
    camera.minZ = 0.05;
    scene.activeCamera = camera;
    const light = new HemisphericLight("world-fill", new Vector3(0.3, 1, 0.2), scene);
    light.diffuse = SKY_FILL;
    light.groundColor = SHADOW_TINT;
    disposers.push(
      () => camera.dispose(),
      () => light.dispose(),
    );

    if (context.assets.hasModel("crate")) {
      const crate = instantiateModel(context.assets.model("crate"), "crate");
      for (const node of crate.entries.rootNodes) {
        if (node instanceof TransformNode) node.position.y = -0.125;
      }
      disposers.push(() => crate.dispose());
    }
  }

  return {
    name: "world",
    get services() {
      return services;
    },
    async enter() {
      const mine = ++session;
      const sim = context.createSimClient();
      disposers.push(() => sim.stop());
      let latest: RenderSnapshot | null = null;
      let snapshotCount = 0;
      disposers.push(
        sim.onSnapshot((snapshot) => {
          latest = snapshot;
          snapshotCount += 1;
          if (snapshotCount === 1) context.logger.info(`first snapshot: day ${snapshot.time.day}`);
        }),
        sim.onError((error) => context.logger.warn(`sim: ${error.message}`)),
      );

      const ready = await sim.start(context.start);
      if (mine !== session) return; // exited while the worker was starting
      context.logger.info(
        `sim ready: seed ${ready.seed}, ${ready.people.length} villagers, model ${ready.model}`,
      );
      services = {
        sim,
        ready,
        get latest() {
          return latest;
        },
        get snapshotCount() {
          return snapshotCount;
        },
      };
      buildScene();
    },
    exit() {
      session += 1;
      services = null;
      const undo = disposers;
      disposers = [];
      for (const dispose of undo.reverse()) dispose();
    },
  };
}
