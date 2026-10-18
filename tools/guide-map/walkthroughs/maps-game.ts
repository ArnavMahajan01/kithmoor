// Walkthrough for 15-maps/02-the-village-in-the-game.md: the real `addVillage` and overview camera on Babylon's
// NullEngine, with a small village built here in an asset container (the real file needs a file read or the network).

import { AssetContainer } from "@babylonjs/core/assetContainer";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { CreateGround } from "@babylonjs/core/Meshes/Builders/groundBuilder";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { Scene } from "@babylonjs/core/scene";
import { addVillage } from "@game/map/load-village";
import { OVERVIEW_PITCH_DEGREES, overviewPlacement } from "@game/map/overview-camera";
import { parseSceneName } from "@game/map/scene-names";
import { lines, show } from "./kit";
import type { Walkthroughs } from "./types";

/** A tiny village in a container, laid out like the real one (north = -Z): ground, a zone, a blocker, points. */
function tinyVillage(scene: Scene): AssetContainer {
  const container = new AssetContainer(scene);
  const ground = CreateGround("nav:ground", { width: 40, height: 30 }, scene);
  const square = CreateBox("zone:square", { width: 20, depth: 16, height: 3 }, scene);
  const chapel = CreateBox("zone:chapel", { width: 10, depth: 8, height: 3 }, scene);
  chapel.position.z = -15;
  const block = CreateBox("block:chapel", { width: 8, depth: 6, height: 3 }, scene);
  block.position.z = -16;
  const house = CreateBox("scenery-chapel", { width: 8, depth: 6, height: 6 }, scene);
  house.position.z = -16;
  const spawn = new TransformNode("spawn:player-start", scene);
  spawn.position.z = 6;
  const door = new TransformNode("door:chapel", scene);
  door.position.z = -12;
  door.metadata = { gltf: { extras: { facing: 180 } } };
  const broken = new TransformNode("anchor:square.001", scene);
  container.meshes.push(ground, square, chapel, block, house);
  container.transformNodes.push(spawn, door, broken);
  container.removeAllFromScene();
  return container;
}

export const MAPS_GAME: Walkthroughs = {
  "15-maps/02-the-village-in-the-game.md": {
    intro:
      "A small village in an asset container goes into the scene: names are read, volumes hidden, everything frozen, north found, and the overview camera placed.",
    run() {
      const scene = new Scene(new NullEngine());
      const container = tinyVillage(scene);
      const before = scene.meshes.length;
      const village = addVillage(container);
      const meshes = [...scene.meshes];
      const visible = meshes.filter((m) => m.isVisible).map((m) => m.name);
      const hidden = meshes.filter((m) => !m.isVisible).map((m) => m.name);
      const frozen = meshes.every((m) => m.isWorldMatrixFrozen);
      const placement = overviewPlacement({ ...village.bounds, north: village.north }, 16 / 9);
      const view = placement.target.subtract(placement.position).normalize();
      const down = Math.round((Math.asin(-view.y) * 180) / Math.PI);
      const counts = Object.fromEntries(
        Object.entries(village.markers).map(([kind, list]) => [kind, list.map((m) => m.name)]),
      );
      village.remove();
      const after = scene.meshes.length;
      scene.dispose();
      return [
        {
          title: "Names are read with a schema",
          text: "Each node's name is parsed: a marker with its kind and parts, scenery, or a name that looks like a marker but breaks the rules, which is a problem, not scenery.",
          code: ["src/game/map/scene-names.ts#parseSceneName"],
          show: lines(
            ...["anchor:well:2", "scenery-chapel", "anchor:square.001"].map(
              (name) => `${name} → ${show(parseSceneName(name))}`,
            ),
          ),
        },
        {
          title: "The village goes in as loaded",
          text: "addVillage adds the container to the scene as it is, not a copy, so names stay exactly as authored, and groups the markers by kind for the specs that read them.",
          code: ["src/game/map/load-village.ts#addVillage"],
          show: lines(
            `meshes in the scene: ${before} before, ${meshes.length} after`,
            `markers: ${show(counts)}`,
            `problems: ${show(village.problems)}`,
          ),
        },
        {
          title: "Volumes hidden, ground shown, all frozen",
          text: "Zones and blockers are invisible volumes the game only reads. nav: meshes are the walkable ground and stay visible. Nothing in the village moves, so every world matrix and material is frozen.",
          code: ["src/game/map/load-village.ts#addVillage"],
          show: lines(
            `shown: ${visible.join(", ")}`,
            `hidden: ${hidden.join(", ")}`,
            `world matrices frozen: ${frozen}`,
          ),
        },
        {
          title: "North, measured",
          text: "North is glTF's -Z by the scene's convention. The real file sits under the loader's __root__ node, which converts glTF to Babylon's world; addVillage passes north through it (this small village has no root, so north is -Z).",
          code: ["src/game/map/load-village.ts#addVillage"],
          show: lines(
            `north: ${show(village.north.asArray())}`,
            `ground bounds: ${show({ min: village.bounds.min.asArray(), max: village.bounds.max.asArray() })}`,
          ),
        },
        {
          title: "The overview camera",
          text: `It stands south of the ground, ${OVERVIEW_PITCH_DEGREES}° down, far enough that the ground's width and depth fit the window, aimed a little south of the middle.`,
          code: [
            "src/game/map/overview-camera.ts#overviewPlacement",
            "src/game/map/overview-camera.ts#createOverviewCamera",
          ],
          show: lines(
            `position: ${show(placement.position.asArray().map((v) => Math.round(v * 10) / 10))}`,
            `target: ${show(placement.target.asArray().map((v) => Math.round(v * 10) / 10))}`,
            `looking ${down}° down, toward north: ${Vector3.Dot(view, village.north) > 0}`,
          ),
        },
        {
          title: "Out again",
          text: "When the world state exits, remove() takes the village out of the scene; the container keeps it for the next time.",
          code: ["src/game/map/load-village.ts#addVillage"],
          show: `meshes in the scene after remove(): ${after}`,
        },
      ];
    },
    questions: [
      {
        q: "Why are the nav: meshes shown, when the spec's text lists them with the hidden kinds?",
        options: [
          "In this village they are the ground, the plaza and the paths; hiding them would hide the ground",
          "Babylon can't hide meshes used for the navmesh",
          "They are hidden later by the navmesh",
        ],
        answer: 0,
        why: "The 217 conventions let a nav: mesh be scenery too. Only the invisible volumes (zones and blockers) are hidden.",
      },
      {
        q: "Why is the village added to the scene as loaded rather than as a copy?",
        options: [
          "Copies are slower to draw",
          "A copy's nodes get prefixed names, and the game finds every place by its exact name",
          "Copies can't be frozen",
        ],
        answer: 1,
        why: "instantiateModelsToScene renames nodes (village:zone:square). There is only one village, so it goes in as loaded and comes out with removeAllFromScene.",
      },
    ],
  },
};
