// How the editor's camera moves (spec 220e): an orbit camera driven by our own pointer, wheel and key handlers, so a
// left click stays free for selecting. Two ways to drive it, picked in the toolbar and remembered:
//   trackpad: two-finger scroll orbits, Shift + scroll pans, pinch zooms;
//   mouse:    the wheel zooms.
// Both: right-drag orbits (Shift pans), middle-drag pans, Option/Alt + left-drag orbits (with Shift, pans); arrow keys
// move over the ground (Page Up / Page Down up and down), and so do W A S D Q E while the right button is held.
import { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Scene } from "@babylonjs/core/scene";

export type NavigationMode = "trackpad" | "mouse";

const MIN_RADIUS = 1.5;
const MAX_RADIUS = 500;
const MIN_BETA = 0.08;
const MAX_BETA = Math.PI / 2 - 0.02;

export interface CameraControls {
  readonly camera: ArcRotateCamera;
  mode: NavigationMode;
  /** Frames a box: looks at its centre from far enough to see all of it. */
  frame(min: Vector3, max: Vector3): void;
  /** Compass heading the camera looks along, degrees (0 = north). */
  heading(): number;
  /** The right button is held (W A S D Q E fly instead of choosing tools). */
  readonly flying: boolean;
  dispose(): void;
}

/** True when the keyboard is busy with a text field, so keys don't move the camera. */
export function typingInField(): boolean {
  const el = document.activeElement;
  return (
    el instanceof HTMLInputElement ||
    el instanceof HTMLTextAreaElement ||
    el instanceof HTMLSelectElement
  );
}

export function createCameraControls(
  scene: Scene,
  canvas: HTMLCanvasElement,
  mode: NavigationMode,
): CameraControls {
  const camera = new ArcRotateCamera("editor-camera", -Math.PI / 2, 0.9, 80, Vector3.Zero(), scene);
  camera.inputs.clear();
  camera.fov = 0.7;
  camera.minZ = 0.1;
  camera.maxZ = 2000;
  scene.activeCamera = camera;

  const controls = { mode };
  const held = new Set<string>();
  let drag: { kind: "orbit" | "pan"; x: number; y: number; id: number } | null = null;
  let rightDown = false;

  function orbit(dx: number, dy: number): void {
    camera.alpha -= dx * 0.006;
    camera.beta = Math.min(MAX_BETA, Math.max(MIN_BETA, camera.beta - dy * 0.006));
  }

  /** Moves the target across the ground, relative to where the camera looks. */
  function pan(dx: number, dy: number, scale = camera.radius * 0.0016): void {
    const forward = camera.target.subtract(camera.position);
    forward.y = 0;
    forward.normalize();
    const right = Vector3.Cross(Vector3.Up(), forward).normalize();
    camera.target.addInPlace(right.scale(-dx * scale)).addInPlace(forward.scale(dy * scale));
  }

  function zoom(delta: number): void {
    camera.radius = Math.min(
      MAX_RADIUS,
      Math.max(MIN_RADIUS, camera.radius * Math.exp(delta * 0.0018)),
    );
  }

  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    const scale = e.deltaMode === 1 ? 16 : 1;
    const dx = e.deltaX * scale;
    const dy = e.deltaY * scale;
    if (e.ctrlKey)
      zoom(dy * 4); // a trackpad pinch arrives as a wheel event with ctrlKey
    else if (controls.mode === "mouse") zoom(dy);
    else if (e.shiftKey) pan(dx, -dy);
    else orbit(dx, dy);
  };

  const onPointerDown = (e: PointerEvent) => {
    canvas.focus();
    if (e.button === 2) rightDown = true;
    let kind: "orbit" | "pan" | null = null;
    if (e.button === 2) kind = e.shiftKey ? "pan" : "orbit";
    else if (e.button === 1) kind = "pan";
    else if (e.button === 0 && e.altKey) kind = e.shiftKey ? "pan" : "orbit";
    if (!kind) return;
    e.preventDefault();
    drag = { kind, x: e.clientX, y: e.clientY, id: e.pointerId };
    canvas.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    drag.x = e.clientX;
    drag.y = e.clientY;
    if (drag.kind === "orbit") orbit(dx, dy);
    else pan(dx, dy);
  };

  const onPointerUp = (e: PointerEvent) => {
    if (e.button === 2) rightDown = false;
    if (drag && e.pointerId === drag.id) {
      canvas.releasePointerCapture(e.pointerId);
      drag = null;
    }
  };

  const onKey = (e: KeyboardEvent) => {
    if (typingInField()) return;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (e.type === "keydown") held.add(key);
    else held.delete(key);
  };
  const onBlur = () => {
    held.clear();
    rightDown = false;
  };
  const noMenu = (e: Event) => e.preventDefault();

  canvas.addEventListener("wheel", onWheel, { passive: false });
  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("contextmenu", noMenu);
  window.addEventListener("keydown", onKey);
  window.addEventListener("keyup", onKey);
  window.addEventListener("blur", onBlur);

  // Flying: arrows always; W A S D Q E only while the right button is held (W, E and R are tool keys otherwise).
  const fly = scene.onBeforeRenderObservable.add(() => {
    if (held.size === 0) return;
    const seconds = scene.getEngine().getDeltaTime() / 1000;
    const speed = Math.max(4, camera.radius * 0.9) * seconds * (held.has("Shift") ? 3 : 1);
    const wasd = rightDown;
    let ahead = 0;
    let side = 0;
    let up = 0;
    if (held.has("ArrowUp") || (wasd && held.has("w"))) ahead += 1;
    if (held.has("ArrowDown") || (wasd && held.has("s"))) ahead -= 1;
    if (held.has("ArrowRight") || (wasd && held.has("d"))) side += 1;
    if (held.has("ArrowLeft") || (wasd && held.has("a"))) side -= 1;
    if (held.has("PageUp") || (wasd && held.has("e"))) up += 1;
    if (held.has("PageDown") || (wasd && held.has("q"))) up -= 1;
    if (ahead === 0 && side === 0 && up === 0) return;
    const forward = camera.target.subtract(camera.position);
    forward.y = 0;
    forward.normalize();
    const right = Vector3.Cross(Vector3.Up(), forward).normalize();
    camera.target.addInPlace(forward.scale(ahead * speed)).addInPlace(right.scale(side * speed));
    camera.target.y += up * speed;
  });

  return {
    camera,
    get mode() {
      return controls.mode;
    },
    set mode(value: NavigationMode) {
      controls.mode = value;
    },
    frame(min, max) {
      const centre = Vector3.Center(min, max);
      const size = Vector3.Distance(min, max);
      camera.target.copyFrom(centre);
      camera.radius = Math.min(
        MAX_RADIUS,
        Math.max(MIN_RADIUS * 2, (size / 2 / Math.tan(camera.fov / 2)) * 1.05),
      );
    },
    get flying() {
      return rightDown;
    },
    heading() {
      const forward = camera.target.subtract(camera.position);
      return ((Math.atan2(forward.x, forward.z) * 180) / Math.PI + 360) % 360;
    },
    dispose() {
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("contextmenu", noMenu);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      window.removeEventListener("blur", onBlur);
      scene.onBeforeRenderObservable.remove(fly);
      camera.dispose();
    },
  };
}
