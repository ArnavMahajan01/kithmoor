import { TargetCamera } from "@babylonjs/core/Cameras/targetCamera";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Scene } from "@babylonjs/core/scene";

// A fixed camera over the whole village (spec 219), looking north from the south at the game's angle: about 50°
// down with a narrow field of view (context/ui-context.md -> Game View). It doesn't move; following the player is
// spec 226.

export const OVERVIEW_PITCH_DEGREES = 50;
/** Vertical field of view in radians: narrow, for the miniature look. */
export const OVERVIEW_FOV = 0.55;

export interface Ground {
  readonly min: Vector3;
  readonly max: Vector3;
  /** North on the ground, unit length. */
  readonly north: Vector3;
}

/**
 * Where the overview camera stands and looks: at the middle of `ground` (a little south of it), from far enough to the south that the
 * ground's width fits a view of `aspect` (width / height) and its depth fits the narrow vertical field of view.
 */
export function overviewPlacement(
  ground: Ground,
  aspect: number,
): { position: Vector3; target: Vector3 } {
  const north = new Vector3(ground.north.x, 0, ground.north.z).normalize();
  const size = ground.max.subtract(ground.min);
  const depth = Math.abs(Vector3.Dot(size, north));
  // Aim a little south of the middle: the near edge is larger on screen than the far one.
  const target = Vector3.Center(ground.min, ground.max).subtract(north.scale(depth * 0.08));
  target.y = 0;
  const east = Vector3.Cross(Vector3.Up(), north).normalize();
  const width = Math.abs(Vector3.Dot(size, east));
  const pitch = (OVERVIEW_PITCH_DEGREES * Math.PI) / 180;
  const halfV = OVERVIEW_FOV / 2;
  const halfH = Math.atan(Math.tan(halfV) * aspect);
  // Distance to fit the width across, and the depth (seen at the pitch) up and down; take the larger.
  const fitWidth = width / 2 / Math.tan(halfH);
  const fitDepth = (depth * Math.sin(pitch)) / 2 / Math.tan(halfV);
  // A margin, because in perspective the near (south) edge needs more room than this flat estimate gives.
  const distance = Math.max(fitWidth, fitDepth) * 1.15;
  const back = north.scale(-Math.cos(pitch) * distance);
  const position = target.add(back).add(new Vector3(0, Math.sin(pitch) * distance, 0));
  return { position, target };
}

export function createOverviewCamera(scene: Scene, ground: Ground): TargetCamera {
  const engine = scene.getEngine();
  const aspect = engine.getRenderWidth() / Math.max(1, engine.getRenderHeight());
  const { position, target } = overviewPlacement(ground, aspect);
  const camera = new TargetCamera("overview-camera", position, scene);
  camera.fov = OVERVIEW_FOV;
  camera.minZ = 1;
  camera.maxZ = 1000;
  camera.setTarget(target);
  return camera;
}
