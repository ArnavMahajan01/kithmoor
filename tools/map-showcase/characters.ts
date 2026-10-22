// Four real game assets staged in the village for visual review, without simulation decisions.
import { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Scene } from "@babylonjs/core/scene";
import type { ShadowGenerator } from "@babylonjs/core/Lights/Shadows/shadowGenerator";
import type { AssetStore } from "@game/assets/asset-store";
import { instantiateModel } from "@game/assets/instantiate";
import { loadAssets } from "@game/assets/load-assets";
import { createAnimator, VILLAGER_ANIMATIONS, type Pose } from "@game/actors/animator";
import type { Navmesh } from "@game/map/navmesh";
import { findPath, pointAlong } from "@game/map/paths";
import tunicUrl from "../../assets/art/characters/reference-humans/tunic-traveler.glb?url";
import vestUrl from "../../assets/art/characters/reference-humans/vest-villager.glb?url";

const DESIGNS = [
  ["cloaked-traveler", "player"],
  ["woodcutter", "villager-tom"],
  ["tunic-traveler", "preview-tunic"],
  ["vest-villager", "preview-vest"],
] as const;

export async function addCharacterReview(
  scene: Scene,
  assets: AssetStore,
  navmesh: Navmesh,
  shadows: ShadowGenerator | null,
) {
  await loadAssets(
    scene,
    [
      { key: "preview-tunic", kind: "model", url: tunicUrl },
      { key: "preview-vest", kind: "model", url: vestUrl },
    ],
    assets,
  );
  const centre = navmesh.closestPoint(new Vector3(0, 0, -5), 4);
  if (!centre) throw new Error("No walkable square for the character review.");
  const camera = new ArcRotateCamera(
    "character-village-camera",
    Math.PI / 2 + 0.2,
    1.18,
    10,
    centre.add(new Vector3(0, 0.85, 0)),
    scene,
  );
  camera.minZ = 0.05;
  camera.lowerRadiusLimit = 2;
  camera.upperRadiusLimit = 45;
  camera.attachControl(scene.getEngine().getRenderingCanvas(), true);
  let walking = false,
    elapsed = 0,
    selected = -1;
  const characters = DESIGNS.map(([name, key], index) => {
    const start = navmesh.closestPoint(centre.add(new Vector3((index - 1.5) * 1.3, 0, 0)), 2);
    const end = start && navmesh.closestPoint(start.add(new Vector3(0, 0, -6)), 2);
    if (!start || !end) throw new Error(`No walkable preview route for ${name}.`);
    const path = findPath(navmesh, start, end);
    const copy = instantiateModel(assets.model(key), `review-${name}`);
    const root = new TransformNode(`review-${name}`, scene);
    root.position.copyFrom(start);
    for (const node of copy.entries.rootNodes) node.parent = root;
    const meshes = root.getChildMeshes().filter((mesh) => mesh.getTotalVertices() > 0);
    for (const mesh of meshes) {
      mesh.receiveShadows = true;
      shadows?.addShadowCaster(mesh, false);
    }
    const animator = createAnimator(copy.entries.animationGroups, VILLAGER_ANIMATIONS);
    return { name, root, start, path, copy, meshes, animator };
  });
  const observer = scene.onBeforeRenderObservable.add(() => {
    const dt = Math.min(0.1, scene.getEngine().getDeltaTime() / 1000);
    if (walking) elapsed += dt;
    for (const character of characters) {
      if (walking && character.path.length > 0.1) {
        const distance = (elapsed * 1.2) % (character.path.length * 2);
        const forward = distance < character.path.length;
        const along = forward ? distance : character.path.length * 2 - distance;
        const leg = pointAlong(character.path, along, character.root.position);
        const from = character.path.corners[leg],
          to = character.path.corners[leg + 1];
        if (from && to)
          character.root.rotation.y =
            Math.atan2(to.x - from.x, to.z - from.z) + (forward ? 0 : Math.PI);
      }
      character.animator.update(dt, walking ? 1.2 : 0);
    }
    const focus = selected >= 0 ? characters[selected]?.root.position : centre;
    if (focus) camera.target.copyFrom(focus).y += 0.85;
    shadows?.getShadowMap()?.resetRefreshCounter();
  });
  return {
    camera,
    pose(value: Pose | "walk") {
      walking = value === "walk";
      if (value !== "walk")
        for (const character of characters) {
          character.animator.setPose(value);
          character.root.position.copyFrom(character.start);
          character.root.rotation.y = 0;
        }
    },
    focus(index: number) {
      selected = index >= 0 && index < characters.length ? index : -1;
      camera.radius = selected < 0 ? 10 : 3.5;
    },
    view(alpha: number, beta: number, radius: number) {
      camera.alpha = alpha;
      camera.beta = beta;
      camera.radius = radius;
    },
    info() {
      return characters.map((character) => ({
        name: character.name,
        position: character.root.position.asArray(),
        walkWeight: character.animator.walkWeight,
        bones: character.copy.entries.skeletons[0]?.bones.length ?? 0,
        clips: character.copy.entries.animationGroups.length,
        walkable: navmesh.isWalkable(character.root.position),
      }));
    },
    dispose() {
      scene.onBeforeRenderObservable.remove(observer);
      for (const character of characters) {
        for (const mesh of character.meshes) shadows?.removeShadowCaster(mesh, false);
        character.animator.dispose();
        character.copy.dispose();
        character.root.dispose();
      }
      camera.dispose();
    },
  };
}
