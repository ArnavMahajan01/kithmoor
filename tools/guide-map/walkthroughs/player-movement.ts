import { AssetContainer } from "@babylonjs/core/assetContainer";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Scene } from "@babylonjs/core/scene";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { createAssetStore } from "@game/assets/asset-store";
import { createMovementInput } from "@game/input/movement-input";
import { createPlayerController } from "@game/actors/player-controller";
import { createPlayerZoneSync } from "@game/actors/player-zone-sync";
import { createPlayerInteraction } from "@game/interaction/player-interaction";
import { createInteractHighlight } from "@game/interaction/interact-highlight";
import { TargetCamera } from "@babylonjs/core/Cameras/targetCamera";
import { locationId, objectId } from "@shared/ids";
import { createPlayerActor } from "@game/actors/player-actor";
import type { Navmesh } from "@game/map/navmesh";
import type { Walkthroughs } from "./types";

export const PLAYER_MOVEMENT: Walkthroughs = {
  "16-player-movement/00-overview.md": {
    intro:
      "A schematic model uses the real player placement and cleanup code, without a GPU or model call.",
    run() {
      const engine = new NullEngine();
      const scene = new Scene(engine);
      const assets = createAssetStore();
      try {
        const container = new AssetContainer(scene);
        const mesh = CreateBox("schematic-player", { height: 1.6, width: 0.5, depth: 0.5 }, scene);
        mesh.position.y = 0.8;
        container.meshes.push(mesh);
        container.removeAllFromScene();
        assets.setModel("player", container);
        const spawn = { name: "spawn:player-start", position: new Vector3(4, 0.3, 2), facing: 90 };
        const navmesh = {
          closestPoint: (p: Vector3) => new Vector3(p.x, 0, p.z),
          moveAlong: (_from: Vector3, wanted: Vector3) => new Vector3(wanted.x, 0, wanted.z),
        } as Navmesh;
        const player = createPlayerActor({
          assets,
          spawn,
          north: new Vector3(0, 0, 1),
          navmesh,
          shadows: null,
        });
        const position = player.position.asArray();
        const facing = player.root.rotation.y;
        const meshes = player.meshes.length;
        const events = new EventTarget();
        const input = createMovementInput({ target: events });
        events.dispatchEvent(Object.assign(new Event("keydown"), { code: "KeyW" }));
        events.dispatchEvent(Object.assign(new Event("keydown"), { code: "KeyD" }));
        const sample = input.read();
        const camera = new TargetCamera("walk-camera", new Vector3(4, 8, -6), scene);
        camera.setTarget(player.position);
        const controller = createPlayerController({ player, camera, navmesh });
        controller.update(0.1, sample);
        const moved = player.position.asArray();
        const reports: string[] = [];
        const sync = createPlayerZoneSync(
          [
            {
              locationId: locationId("loc:square"),
              centre: Vector3.Zero(),
              half: { x: 20, z: 20 },
              yaw: 0,
            },
          ],
          (id) => reports.push(id),
        );
        sync.update(player.position, 0);
        const interaction = createPlayerInteraction({
          position: player.position,
          yaw: () => player.root.rotation.y,
        });
        const point = player.position.add(
          new Vector3(Math.sin(player.root.rotation.y), 0, Math.cos(player.root.rotation.y)),
        );
        interaction.register({ id: objectId("obj:bucket"), kind: "object", position: () => point });
        const intents: string[] = [];
        interaction.onInteract((event) => intents.push(event.targetId));
        interaction.request();
        const marker = createInteractHighlight(scene, () => true);
        marker.update(0, interaction.selected);
        const highlighted = marker.marker.isEnabled();
        input.dispose();
        marker.dispose();
        interaction.dispose();
        camera.dispose();
        player.dispose();
        return [
          {
            title: "Load once",
            text: "An asset container stays outside the scene until copied. This example substitutes a box for the shipped character.",
            code: ["src/game/assets/asset-store.ts#createAssetStore"],
            show: `source available: ${assets.hasModel("player")}`,
          },
          {
            title: "Feet on navigation",
            text: "The actor uses the closest walkable point; the example navigation snaps height to zero.",
            code: ["src/game/actors/player-actor.ts#createPlayerActor"],
            show: JSON.stringify(position),
          },
          {
            title: "Face from north",
            text: "The marker's 90 degrees turns the actor clockwise from the village's north. Shadows can be off.",
            code: ["src/game/actors/player-actor.ts#createPlayerActor"],
            show: JSON.stringify({ facingRadians: facing, meshes }),
          },
          {
            title: "One input sample",
            text: "W and D become a normalised device-neutral sample, with one interaction press flag.",
            code: ["src/game/input/movement-input.ts#createMovementInput"],
            show: JSON.stringify(sample),
          },
          {
            title: "Walk in camera axes",
            text: "The controller moves 0.25 metres along the schematic flat surface. Real gameplay uses Recast surface movement instead.",
            code: ["src/game/actors/player-controller.ts#createPlayerController"],
            show: JSON.stringify(moved),
          },
          {
            title: "Report the named zone",
            text: "The first zone report is immediate. Later changes must remain stable for 0.15 seconds before sending.",
            code: ["src/game/actors/player-zone-sync.ts#createPlayerZoneSync"],
            show: JSON.stringify(reports),
          },
          {
            title: "Select and highlight one target",
            text: "A nearby facing object emits a state intent and shares its selection with the marker. This example's object is schematic, not a real villager.",
            code: [
              "src/game/interaction/player-interaction.ts#createPlayerInteraction",
              "src/game/interaction/interact-highlight.ts#createInteractHighlight",
            ],
            show: JSON.stringify({ intents, highlighted }),
          },
          {
            title: "Leave and retain the source",
            text: "Disposing the actor removes the copy while the loaded model remains available for the next world entry.",
            code: ["src/game/assets/instantiate.ts#instantiateModel"],
            show: JSON.stringify({
              sourceAlive: !mesh.isDisposed(),
              copiesInScene: scene.meshes.length,
            }),
          },
        ];
      } finally {
        assets.dispose();
        scene.dispose();
        engine.dispose();
      }
    },
    questions: [
      {
        q: "Where does the player model load from?",
        options: ["The local asset manifest", "An NPC's model response", "A texture CDN"],
        answer: 0,
        why: "The manifest gives Vite a local GLB to hash and ship.",
      },
      {
        q: "What happens when there is no walkable point near the spawn?",
        options: [
          "The actor uses the river floor",
          "The actor setup reports an unusable spawn",
          "The simulation invents coordinates",
        ],
        answer: 1,
        why: "A visible player requires a usable navigation point.",
      },
      {
        q: "Does pressing E run an action in this phase?",
        options: [
          "It immediately talks to a villager",
          "It emits an interaction intent only",
          "It makes the model choose a destination",
        ],
        answer: 1,
        why: "UI and action routing are later phases; highlight and intent already share the same target.",
      },
    ],
  },
};
