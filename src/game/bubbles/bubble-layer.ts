import type { Camera } from "@babylonjs/core/Cameras/camera";
import { Matrix, Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Scene } from "@babylonjs/core/scene";
import "./bubbles.css";

// An HTML layer over the canvas for things pinned to characters (spec 244): bubbles above heads, icons, name labels.
// They are HTML, not part of the 3D scene, so text stays sharp and uses the UI tokens. Every frame each pinned element
// is placed where its point in the world lands on the screen: hidden when the point is behind the camera or off the
// screen, and a little smaller the further away it is.

/** Where a pinned element sits against its point: its bottom on it (above a head), or its top (under the feet). */
export type PinSide = "above" | "below";

export interface PinOptions {
  readonly side: PinSide;
  /** Shrink with distance (bubbles); off keeps the size (labels stay readable at every zoom). */
  readonly shrink: boolean;
}

export interface Pin {
  readonly element: HTMLElement;
  /** Where the point was on the screen at the last update, in CSS pixels; null while hidden. */
  readonly screen: { readonly x: number; readonly y: number } | null;
  /** Shows or hides the element whatever the projection says. */
  setShown(shown: boolean): void;
  remove(): void;
}

export interface BubbleLayer {
  readonly element: HTMLElement;
  /** Pins `element` to a point in the world, read every frame. */
  pin(element: HTMLElement, point: () => Vector3, options: PinOptions): Pin;
  /** Projects a world point to CSS pixels in the layer; null behind the camera. */
  project(point: Vector3): { x: number; y: number; depth: number } | null;
  /** Places every pin. O(P) for P pins. */
  update(): void;
  /** Stops pulsing animations (reduced motion). */
  setStill(still: boolean): void;
  dispose(): void;
}

/** The distance a bubble is drawn at full size, in metres (the middle zoom step is 40 m). */
export const FULL_SIZE_DISTANCE = 40;
/** The smallest and largest a bubble is drawn, as a scale. */
export const SCALE_RANGE = { min: 0.75, max: 1.1 } as const;
/** How far outside the screen a point may be before its element hides, in CSS pixels (bubbles are wider than a point). */
const MARGIN = 80;

/** A bubble's scale at `distance` metres from the camera. */
export function distanceScale(distance: number): number {
  const scale = FULL_SIZE_DISTANCE / Math.max(1, distance);
  return Math.min(SCALE_RANGE.max, Math.max(SCALE_RANGE.min, scale));
}

/** Whether a projected point (CSS pixels, depth 0–1 in front of the camera) should show on a `width` × `height` layer. */
export function onScreen(
  point: { x: number; y: number; depth: number },
  width: number,
  height: number,
): boolean {
  return (
    point.depth > 0 &&
    point.depth < 1 &&
    point.x >= -MARGIN &&
    point.x <= width + MARGIN &&
    point.y >= -MARGIN &&
    point.y <= height + MARGIN
  );
}

interface PinState {
  readonly element: HTMLElement;
  readonly holder: HTMLElement;
  readonly point: () => Vector3;
  readonly options: PinOptions;
  screen: { x: number; y: number } | null;
  shown: boolean;
}

export function createBubbleLayer(options: {
  readonly overlay: HTMLElement;
  readonly scene: Scene;
  readonly camera: () => Camera | null;
}): BubbleLayer {
  const { overlay, scene } = options;
  const layer = document.createElement("div");
  layer.className = "bubble-layer";
  overlay.appendChild(layer);
  const pins = new Set<PinState>();
  const identity = Matrix.Identity();
  const projected = new Vector3();

  function project(point: Vector3): { x: number; y: number; depth: number } | null {
    const camera = options.camera();
    if (!camera) return null;
    const engine = scene.getEngine();
    const renderWidth = engine.getRenderWidth();
    const renderHeight = engine.getRenderHeight();
    const viewport = camera.viewport.toGlobal(renderWidth, renderHeight);
    Vector3.ProjectToRef(point, identity, scene.getTransformMatrix(), viewport, projected);
    // Render pixels to the layer's CSS pixels (hardware scaling and render scale make them differ).
    const width = layer.clientWidth || renderWidth;
    const height = layer.clientHeight || renderHeight;
    return {
      x: (projected.x * width) / renderWidth,
      y: (projected.y * height) / renderHeight,
      depth: projected.z,
    };
  }

  return {
    element: layer,
    pin(element, point, pinOptions) {
      const holder = document.createElement("div");
      holder.className = "bubble-pin";
      holder.hidden = true;
      holder.appendChild(element);
      layer.appendChild(holder);
      const state: PinState = {
        element,
        holder,
        point,
        options: pinOptions,
        screen: null,
        shown: true,
      };
      pins.add(state);
      return {
        element,
        get screen() {
          return state.screen;
        },
        setShown(shown) {
          state.shown = shown;
          if (!shown) holder.hidden = true;
        },
        remove() {
          pins.delete(state);
          holder.remove();
        },
      };
    },
    project,
    update() {
      const camera = options.camera();
      const width = layer.clientWidth;
      const height = layer.clientHeight;
      for (const pin of pins) {
        const world = pin.point();
        const at = project(world);
        if (!at || !onScreen(at, width || Infinity, height || Infinity)) {
          pin.screen = null;
          pin.holder.hidden = true;
          continue;
        }
        pin.screen = { x: at.x, y: at.y };
        if (!pin.shown) {
          pin.holder.hidden = true;
          continue;
        }
        const scale =
          pin.options.shrink && camera
            ? distanceScale(Vector3.Distance(camera.globalPosition, world))
            : 1;
        const lift = pin.options.side === "above" ? "-100%" : "0%";
        pin.holder.hidden = false;
        pin.holder.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) translate(-50%, ${lift}) scale(${scale.toFixed(3)})`;
        pin.holder.style.transformOrigin = pin.options.side === "above" ? "50% 100%" : "50% 0%";
      }
    },
    setStill(still) {
      layer.classList.toggle("bubble-layer--still", still);
    },
    dispose() {
      pins.clear();
      layer.remove();
    },
  };
}
