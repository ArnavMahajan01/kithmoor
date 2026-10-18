import { AssetContainer } from "@babylonjs/core/assetContainer";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { CreateGround } from "@babylonjs/core/Meshes/Builders/groundBuilder";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { Scene } from "@babylonjs/core/scene";
import { locationId } from "@shared/ids";
import { addVillage } from "@game/map/load-village";
import { createNavmesh } from "@game/map/navmesh";
import { readZones, zoneAt, zoneMismatches } from "@game/map/zones";
import { readSpawnPoints } from "@game/map/spawn-points";
import { readObjectPoints } from "@game/map/object-points";
import { createFollowCamera, easeFactor } from "@game/camera/follow-camera";
import { daylightAt } from "@game/look/day-night";
import { meadowMatrices } from "@game/look/meadow";
import { GRAPHICS_PRESETS } from "@game/graphics-settings";
import { reducedMotion } from "@game/motion";
import type { Walkthroughs } from "./types";

export const PLACES_AND_DAYLIGHT: Walkthroughs = {
  "15-maps/04-places-and-walking.md": {
    intro:
      "A tiny real Babylon scene gets navigation and named places. No simulation or model runs.",
    async run() {
      const engine = new NullEngine();
      const scene = new Scene(engine);
      const container = new AssetContainer(scene);
      const ground = CreateGround("nav:ground", { width: 30, height: 30, subdivisions: 30 }, scene);
      const zone = CreateBox("zone:square", { width: 28, height: 2, depth: 28 }, scene);
      const block = CreateBox("block:well", { width: 2, height: 2, depth: 2 }, scene);
      const start = new TransformNode("spawn:player-start", scene);
      start.position.x = 4;
      const anchor = new TransformNode("anchor:square:1", scene);
      anchor.position.x = -4;
      const slot = new TransformNode("slot:square:1", scene);
      slot.position.x = 5;
      container.meshes.push(ground, zone, block);
      container.transformNodes.push(start, anchor, slot);
      const village = addVillage(container);
      const ids = [locationId("loc:square")];
      const nav = await createNavmesh(scene, village);
      try {
        const zones = readZones(village, ids),
          spawns = readSpawnPoints(village, nav, ids),
          objects = readObjectPoints(village, [], ids);
        return [
          {
            title: "A hole around the well",
            text: "Recast reads the ground after the well's blocker is cut away.",
            code: ["src/game/map/navmesh.ts#createNavmesh"],
            show: `well centre walkable: ${nav.isWalkable(Vector3.Zero())}`,
          },
          {
            title: "A route around the hole",
            text: "A path joins opposite anchors without crossing the blocked centre.",
            code: ["src/game/map/navmesh.ts#createNavmesh"],
            show: JSON.stringify(nav.path(start.position, anchor.position).map((p) => p.asArray())),
          },
          {
            title: "A point becomes a location",
            text: "Zone footprints map coordinates to content ids. A missing zone reports a mismatch.",
            code: ["src/game/map/zones.ts#readZones", "src/game/map/zones.ts#zoneAt"],
            show: JSON.stringify({
              at: zoneAt(zones, start.position),
              missing: zoneMismatches([], ids),
            }),
          },
          {
            title: "Spots for people and things",
            text: "The player start and anchors snap to navigation. Slots retain their authored coordinates.",
            code: [
              "src/game/map/spawn-points.ts#readSpawnPoints",
              "src/game/map/object-points.ts#readObjectPoints",
            ],
            show: JSON.stringify({
              start: spawns.playerStart.position.asArray(),
              anchors: spawns.anchors.size,
              slots: objects.slots.size,
            }),
          },
        ];
      } finally {
        nav.dispose();
        scene.dispose();
        engine.dispose();
      }
    },
    questions: [
      {
        q: "Which surface survives a river blocker?",
        options: ["A walkable bridge deck", "Every ground triangle", "A hidden zone box"],
        answer: 0,
        why: "Walkable model surfaces are not cut by the water's ground-plan blocker.",
      },
      {
        q: "What happens if a location has no anchor?",
        options: [
          "It silently uses the origin",
          "Loading throws MissingSpawnError",
          "The simulation invents a new anchor",
        ],
        answer: 1,
        why: "Missing spawn data must be fixed in the map.",
      },
    ],
  },
  "15-maps/05-camera-water-and-daylight.md": {
    intro: "The actual camera, grass placement and daylight functions run without a GPU.",
    run() {
      const engine = new NullEngine();
      const scene = new Scene(engine);
      const bounds = {
        min: new Vector3(-40, 0, -35),
        max: new Vector3(40, 0, 35),
        north: new Vector3(0, 0, 1),
      };
      const follow = createFollowCamera(scene, {
        bounds,
        target: () => new Vector3(100, 0, 100),
        reducedMotion: true,
      });
      const before = follow.camera.position.asArray();
      follow.zoom(-1);
      follow.update(0);
      const after = follow.camera.position.asArray();
      const matrices = meadowMatrices(bounds, { closestPoint: (p) => p }, [], 10);
      const noon = daylightAt(720),
        dusk = daylightAt(1100),
        night = daylightAt(0);
      follow.dispose();
      scene.dispose();
      engine.dispose();
      return [
        {
          title: "Follow and clamp",
          text: "A target outside the village cannot pull the view beyond the bounds.",
          code: [
            "src/game/camera/follow-camera.ts#createFollowCamera",
            "src/game/camera/follow-camera.ts#clampTarget",
          ],
          show: JSON.stringify({ before, after }),
        },
        {
          title: "Reduced motion",
          text: "The query requests instant camera changes and no decorative animation.",
          code: ["src/game/motion.ts#reducedMotion", "src/game/camera/follow-camera.ts#easeFactor"],
          show: JSON.stringify({
            reduced: reducedMotion("?motion=reduced")(),
            easing: easeFactor(0.1, true),
          }),
        },
        {
          title: "Grass has a switch",
          text: "Repeatable matrices become a single thin-instanced mesh. Low makes no meadow.",
          code: ["src/game/look/meadow.ts#meadowMatrices", "src/game/look/meadow.ts#addMeadow"],
          show: JSON.stringify({
            clumps: matrices.length / 16,
            low: GRAPHICS_PRESETS.low.windGrass,
          }),
        },
        {
          title: "The clock colours the village",
          text: "Continuous palettes give warm dusk, blue night and a fading sun, without adding object lights.",
          code: ["src/game/look/day-night.ts#daylightAt", "src/game/look/day-night.ts#addDayNight"],
          show: JSON.stringify({
            noonSun: noon.intensity,
            duskSun: dusk.sun.toHexString(),
            nightSky: night.sky.toHexString(),
            nightSun: night.intensity,
          }),
        },
      ];
    },
    questions: [
      {
        q: "What does the camera follow before player rendering exists?",
        options: ["The mouse", "The snapped player-start point", "A randomly chosen villager"],
        answer: 1,
        why: "The world supplies places.spawns.playerStart until phase 16.",
      },
      {
        q: "Who advances the real game clock?",
        options: ["The grass shader", "The day/night renderer", "The worker simulation"],
        answer: 2,
        why: "Rendering reads snapshots and never changes simulation time.",
      },
    ],
  },
};
