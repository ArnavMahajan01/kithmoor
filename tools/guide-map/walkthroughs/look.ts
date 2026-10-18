// Walkthrough for 15-maps/03-light-and-the-look.md: the real lighting and post-processing on Babylon's NullEngine with
// a small scene (a ground and a house), at each graphics preset.

import "@babylonjs/core/Materials/standardMaterial";
import { TargetCamera } from "@babylonjs/core/Cameras/targetCamera";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { CreateGround } from "@babylonjs/core/Meshes/Builders/groundBuilder";
import { Scene } from "@babylonjs/core/scene";
import { configureScene } from "@game/config";
import { GRAPHICS_PRESETS } from "@game/graphics-settings";
import { addLighting, LIGHT_COLOURS, SHADOW_MAPS, SUN, sunDirection } from "@game/look/lighting";
import { addLook, BLOOM, GRADE, TILT_SHIFT } from "@game/look/post-processing";
import { lines, show } from "./kit";
import type { Walkthroughs } from "./types";

const north = new Vector3(0, 0, -1);
const round = (v: Vector3) => v.asArray().map((n) => Math.round(n * 100) / 100);

function smallScene() {
  const scene = new Scene(new NullEngine());
  configureScene(scene);
  const ground = CreateGround("nav:ground", { width: 60, height: 40 }, scene);
  const house = CreateBox("scenery-house", { size: 6 }, scene);
  house.position.y = 3;
  const camera = new TargetCamera("overview-camera", new Vector3(0, 84, 70), scene);
  camera.setTarget(Vector3.Zero());
  return { scene, ground, house, camera };
}

const pipelines = (scene: Scene) =>
  scene.postProcessRenderPipelineManager.supportedPipelines.map((p) => p.name);

export const LOOK: Walkthroughs = {
  "15-maps/03-light-and-the-look.md": {
    intro:
      "A ground and a house lit the way the village is: the sun's direction, the two lights, shadows by quality, and the post-processing each preset adds.",
    run() {
      const direction = sunDirection(north);
      const { scene, ground, house, camera } = smallScene();
      const lit = addLighting(scene, {
        north,
        shadows: GRAPHICS_PRESETS.medium.shadows,
        casters: [house],
        receivers: [house, ground],
      });
      const { sun, fill, shadows } = lit;
      const shadowFacts = {
        mapSize: shadows?.mapSize,
        casters: shadows?.getShadowMap()?.renderList?.map((m) => m.name),
        receivers: [house, ground].filter((m) => m.receiveShadows).map((m) => m.name),
        frustum: {
          halfWidth: Math.round(sun.orthoRight),
          near: sun.shadowMinZ,
          far: Math.round(sun.shadowMaxZ),
        },
      };
      const sky = scene.clearColor.r;
      const added: Record<string, string[]> = {};
      for (const preset of ["low", "medium", "high"] as const) {
        const look = addLook(scene, camera, GRAPHICS_PRESETS[preset], 110);
        added[preset] = pipelines(scene);
        if (preset === "medium")
          added["sky (red channel), gamma → linear"] = [
            `${sky.toFixed(3)} → ${scene.clearColor.r.toFixed(3)}`,
          ];
        look.dispose();
      }
      lit.dispose();
      const after = {
        lights: scene.lights.length,
        receivers: [house, ground].filter((m) => m.receiveShadows).length,
      };
      scene.dispose();
      return [
        {
          title: "Where the sun is",
          text: `The sun stands ${SUN.elevation}° up at a bearing of ${SUN.bearing}° (south-east). sunDirection turns that into the direction its light travels, from the village's measured north, so Babylon's axes don't matter.`,
          code: ["src/game/look/lighting.ts#sunDirection"],
          show: `light travels along ${show(round(direction))} (y is down)`,
        },
        {
          title: "A warm sun and a sky-blue fill",
          text: "Two lights in the palette's colours. Where the sun doesn't reach, only the fill lights a surface, so shadows come out cool blue, never black.",
          code: ["src/game/look/lighting.ts#addLighting"],
          show: lines(
            `sun ${sun.diffuse.toHexString()} × ${sun.intensity}`,
            `fill ${fill.diffuse.toHexString()} from above, ${fill.groundColor.toHexString()} from below, × ${fill.intensity}`,
            `palette: ${show(LIGHT_COLOURS)}`,
          ),
        },
        {
          title: "Shadows sized by the setting",
          text: "Medium draws a 2048 shadow map. Scenery casts; scenery and the ground receive. The shadow camera is fitted once around them all, because nothing in the village moves.",
          code: [
            "src/game/look/lighting.ts#addLighting",
            "src/game/look/lighting.ts#fitShadowFrustum",
          ],
          show: lines(show(shadowFacts), `sizes per quality: ${show(SHADOW_MAPS)}`),
        },
        {
          title: "What each preset adds",
          text: "Low adds no post-processing. Medium adds one pipeline (grade, bloom, tilt-shift). High adds contact shadows (SSAO) too. The sky colour is handed to the pipeline in linear space, so it stays the palette's blue.",
          code: ["src/game/look/post-processing.ts#addLook"],
          show: show(added),
        },
        {
          title: "The values",
          text: "A light grade, bloom only on highlights, and a tilt-shift that needs a very long lens before anything 110 m away blurs.",
          code: ["src/game/look/post-processing.ts#addLook"],
          show: show({ GRADE, BLOOM, TILT_SHIFT }),
        },
        {
          title: "And gone again",
          text: "When the world state exits, the lights, the shadow generator and every pipeline are disposed, and the meshes stop receiving shadows.",
          code: ["src/game/look/lighting.ts#addLighting"],
          show: show(after),
        },
      ];
    },
    questions: [
      {
        q: "How do shadows stay cool blue instead of black?",
        options: [
          "A blue shadow texture is painted on the ground",
          "Only the sky-blue fill lights what the sun doesn't reach, and nothing darkens shadows further",
          "The colour grade turns black into blue",
        ],
        answer: 1,
        why: "A shadow is just missing sunlight. What's left is the fill's sky blue (and the cool tint on downward faces).",
      },
      {
        q: "Why are the village's materials frozen only after the lighting is added?",
        options: [
          "Freezing is slow",
          "A frozen material doesn't take in lights or shadows added after it was frozen",
          "The lights unfreeze them anyway",
        ],
        answer: 1,
        why: "Freezing stops Babylon re-checking a material, which is the point, so it has to happen once the lights and shadows are in.",
      },
      {
        q: "What does the Low preset turn off?",
        options: [
          "Only bloom",
          "Shadows, the grade, bloom, tilt-shift and contact shadows",
          "Nothing; it only lowers the resolution",
        ],
        answer: 1,
        why: "Low is the cheapest: no shadow map, no pipeline, no SSAO (and a 0.75 render scale).",
      },
    ],
  },
};
