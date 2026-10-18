import { TargetCamera } from "@babylonjs/core/Cameras/targetCamera";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Scene } from "@babylonjs/core/scene";
import { OVERVIEW_FOV, OVERVIEW_PITCH_DEGREES } from "../map/overview-camera";

// The game camera (spec 226; context/ui-context.md -> Game View): a fixed high angle (about 50° down, looking north,
// a narrow field of view for the miniature look) that follows the player. It never turns. The player can walk a
// little way (the deadzone) before it moves; then it eases after them. Three zoom steps, by the wheel or + and -.
// Whatever the zoom, the camera never shows past the village's edges: its view of the ground is kept inside the
// village, and the far step is no further out than fits. Under reduced motion it follows and zooms without easing.

/** How far the camera stands from the point it looks at, per zoom step (near to far), in metres. */
export const ZOOM_STEPS = [26, 40, 60] as const;
/** How far the player may move from the middle of the view before the camera follows, in metres. */
export const DEADZONE = 1.5;
/** How quickly the camera catches up (per second; higher is quicker). */
export const EASE_RATE = 4;

/** The village's walkable extent and north, which the view must stay inside. */
export interface CameraBounds {
  readonly min: Vector3;
  readonly max: Vector3;
  readonly north: Vector3;
}

interface Axes {
  readonly north: Vector3;
  readonly east: Vector3;
}

function axes(north: Vector3): Axes {
  const n = new Vector3(north.x, 0, north.z).normalize();
  return { north: n, east: Vector3.Cross(Vector3.Up(), n).normalize() };
}

/** Where the camera stands to look at `target` from `distance` metres, at the fixed pitch, from the south. */
export function cameraPosition(target: Vector3, distance: number, north: Vector3): Vector3 {
  const pitch = (OVERVIEW_PITCH_DEGREES * Math.PI) / 180;
  const { north: n } = axes(north);
  return target
    .add(n.scale(-Math.cos(pitch) * distance))
    .add(new Vector3(0, Math.sin(pitch) * distance, 0));
}

/**
 * The part of the ground the camera sees, as east and north offsets from the point it looks at (ground y = 0): the
 * near edge is closer than the far one. O(1).
 */
export function groundFootprint(
  distance: number,
  aspect: number,
): { east: number; south: number; north: number } {
  const pitch = (OVERVIEW_PITCH_DEGREES * Math.PI) / 180;
  const halfV = OVERVIEW_FOV / 2;
  const halfH = Math.atan(Math.tan(halfV) * aspect);
  const height = Math.sin(pitch) * distance;
  const back = Math.cos(pitch) * distance;
  // The rays through the top and bottom of the view meet the ground this far north of the camera.
  const far = height / Math.tan(pitch - halfV);
  const near = height / Math.tan(pitch + halfV);
  // At the far edge the view is widest across: half its width is the depth along the view axis times tan(halfH),
  // and that depth is the ray's length times cos(halfV).
  const slantFar = Math.hypot(far, height);
  const east = slantFar * Math.cos(halfV) * Math.tan(halfH);
  return { east, south: back - near, north: far - back };
}

/** Conservative world-axis footprint, including non-cardinal north. O(1). */
function worldFootprint(distance: number, aspect: number, north: Vector3) {
  const a = axes(north);
  const f = groundFootprint(distance, aspect);
  const corners = [-f.east, f.east].flatMap((e) =>
    [-f.south, f.north].map((n) => a.east.scale(e).add(a.north.scale(n))),
  );
  return {
    minX: Math.min(...corners.map((p) => p.x)),
    maxX: Math.max(...corners.map((p) => p.x)),
    minZ: Math.min(...corners.map((p) => p.z)),
    maxZ: Math.max(...corners.map((p) => p.z)),
  };
}

/** The furthest distance whose ground footprint fits the world bounds. O(1). */
export function maxDistance(bounds: CameraBounds, aspect: number): number {
  const f = worldFootprint(1, aspect, bounds.north);
  return Math.max(
    0.01,
    Math.min(
      (bounds.max.x - bounds.min.x) / (f.maxX - f.minX),
      (bounds.max.z - bounds.min.z) / (f.maxZ - f.minZ),
    ),
  );
}

/** Keeps the whole ground footprint inside the village, for any north. O(1). */
export function clampTarget(
  target: Vector3,
  distance: number,
  aspect: number,
  bounds: CameraBounds,
): Vector3 {
  const f = worldFootprint(distance, aspect, bounds.north);
  const clamp = (value: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, value));
  return new Vector3(
    clamp(target.x, bounds.min.x - f.minX, bounds.max.x - f.maxX),
    0,
    clamp(target.z, bounds.min.z - f.minZ, bounds.max.z - f.maxZ),
  );
}

/** The look-at point after the player moved: it stays put while the player is within the deadzone of it. O(1). */
export function followDeadzone(focus: Vector3, player: Vector3, deadzone = DEADZONE): Vector3 {
  const dx = player.x - focus.x;
  const dz = player.z - focus.z;
  const d = Math.hypot(dx, dz);
  if (d <= deadzone) return new Vector3(focus.x, 0, focus.z);
  const k = (d - deadzone) / d;
  return new Vector3(focus.x + dx * k, 0, focus.z + dz * k);
}

/** How far to ease towards a goal this frame: 1 means all the way (reduced motion). */
export function easeFactor(dtSeconds: number, reducedMotion: boolean, rate = EASE_RATE): number {
  return reducedMotion ? 1 : 1 - Math.exp(-rate * Math.max(0, dtSeconds));
}

export interface FollowCameraOptions {
  readonly bounds: CameraBounds;
  /** Where the player is now (read every frame). */
  readonly target: () => Vector3;
  readonly reducedMotion: boolean | (() => boolean);
  /** Called when the distance to the look-at point changes (the tilt-shift focus follows it). */
  readonly onDistance?: (metres: number) => void;
  /** Zoom step to start at, 0 (near) to 2 (far). Default the middle. */
  readonly step?: number;
}

export interface FollowCamera {
  readonly camera: TargetCamera;
  /** The zoom step, 0 (near) to 2 (far). */
  readonly step: number;
  /** Zooms one step in (-1) or out (+1), clamped. */
  zoom(by: -1 | 1): void;
  /** Moves the camera now, for `dt` seconds of easing (the render loop calls it; tests call it directly). */
  update(dtSeconds: number): void;
  dispose(): void;
}

export function createFollowCamera(scene: Scene, options: FollowCameraOptions): FollowCamera {
  const engine = scene.getEngine();
  const aspect = () => engine.getRenderWidth() / Math.max(1, engine.getRenderHeight());
  const { bounds, reducedMotion } = options;
  /** The zoom steps, the far ones brought in if the village is too small to show from there. */
  const steps = () => {
    const most = maxDistance(bounds, aspect());
    return ZOOM_STEPS.map((d) => Math.min(d, most));
  };
  let step = Math.max(0, Math.min(ZOOM_STEPS.length - 1, options.step ?? 1));
  let distance = steps()[step]!;
  let focus = clampTarget(options.target(), distance, aspect(), bounds);
  const camera = new TargetCamera(
    "follow-camera",
    cameraPosition(focus, distance, bounds.north),
    scene,
  );
  camera.fov = OVERVIEW_FOV;
  camera.minZ = 0.5;
  camera.maxZ = 600;
  camera.setTarget(focus);
  options.onDistance?.(distance);

  function update(dt: number): void {
    const goalDistance = steps()[step]!;
    const k = easeFactor(dt, typeof reducedMotion === "function" ? reducedMotion() : reducedMotion);
    const before = distance;
    distance += (goalDistance - distance) * k;
    distance = Math.min(distance, maxDistance(bounds, aspect()));
    if (Math.abs(goalDistance - distance) < 0.01) distance = goalDistance;
    const goal = clampTarget(followDeadzone(focus, options.target()), distance, aspect(), bounds);
    focus = Vector3.Lerp(focus, goal, k);
    // Easing can't take the view outside the village: clamp again at the current distance.
    focus = clampTarget(focus, distance, aspect(), bounds);
    camera.position.copyFrom(cameraPosition(focus, distance, bounds.north));
    camera.setTarget(focus);
    if (distance !== before) options.onDistance?.(distance);
  }

  const observer = scene.onBeforeRenderObservable.add(() => update(engine.getDeltaTime() / 1000));
  const canvas = engine.getRenderingCanvas();
  const onWheel = (e: WheelEvent) => {
    if (e.deltaY === 0) return;
    e.preventDefault();
    zoom(e.deltaY > 0 ? 1 : -1);
  };
  const onKey = (e: KeyboardEvent) => {
    if (
      e.target instanceof Element &&
      e.target.closest("input, textarea, select, [contenteditable]")
    )
      return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "+" || e.key === "=") zoom(-1);
    else if (e.key === "-" || e.key === "_") zoom(1);
  };
  canvas?.addEventListener("wheel", onWheel, { passive: false });
  globalThis.addEventListener?.("keydown", onKey);

  function zoom(by: -1 | 1): void {
    step = Math.max(0, Math.min(ZOOM_STEPS.length - 1, step + by));
  }

  return {
    camera,
    get step() {
      return step;
    },
    zoom,
    update,
    dispose() {
      scene.onBeforeRenderObservable.remove(observer);
      canvas?.removeEventListener("wheel", onWheel);
      globalThis.removeEventListener?.("keydown", onKey);
      camera.dispose();
    },
  };
}
