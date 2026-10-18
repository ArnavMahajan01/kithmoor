// Placing a model from the asset browser (spec 220i): a ghost copy of the model follows the cursor over the ground
// (snapped to the grid when snapping is on), the wheel turns it by 15° and R by 90°, and dropping places it, as one
// command. In paint mode (Shift+click a card) every click places another copy until Esc. The ghost is a real thin
// instance under a reserved id, so it looks exactly like the placed model.
import { Ray } from "@babylonjs/core/Culling/ray";
import { Matrix, Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { CatalogEntry } from "@game/map/catalog";
import type { LayoutItem } from "@game/map/layout";
import { snap, wrapDegrees } from "../state/arrange";
import type { Viewport } from "./viewport";

export const GHOST_ID = "__ghost__";

export interface PlacerHost {
  readonly catalog: () => ReadonlyMap<string, CatalogEntry>;
  /** The grid step to snap to, or 0. */
  readonly snapStep: () => number;
  /** Puts a new item in the layout (one command); returns its id. */
  readonly place: (model: string, position: [number, number, number], yaw: number) => string;
  readonly onEnd: () => void;
}

export class Placer {
  private model: string | null = null;
  private yaw = 0;
  private at: [number, number, number] | null = null;
  private paint = false;
  private readonly viewport: Viewport;
  private readonly host: PlacerHost;

  constructor(viewport: Viewport, host: PlacerHost) {
    this.viewport = viewport;
    this.host = host;
    const canvas = viewport.engine.getRenderingCanvas()!;
    canvas.addEventListener("pointermove", (e) => {
      if (this.paint) this.moveTo(e.offsetX, e.offsetY);
    });
    canvas.addEventListener(
      "pointerdown",
      (e) => {
        if (!this.paint || e.button !== 0 || e.altKey) return;
        e.stopImmediatePropagation();
        this.moveTo(e.offsetX, e.offsetY);
        this.drop(false);
      },
      { capture: true },
    );
    window.addEventListener(
      "wheel",
      (e) => {
        if (!this.model) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        this.turn(e.deltaY > 0 ? 15 : -15);
      },
      { passive: false, capture: true },
    );
    window.addEventListener(
      "keydown",
      (e) => {
        if (!this.model) return;
        if (e.key === "Escape") {
          e.stopImmediatePropagation();
          this.cancel();
        } else if (e.key.toLowerCase() === "r") {
          e.stopImmediatePropagation();
          this.turn(90);
        }
      },
      { capture: true },
    );
  }

  get active(): boolean {
    return this.model !== null;
  }

  /** Starts placing a model (loading it first if needed). `paint`: keep placing on every click. */
  async begin(model: string, paint = false): Promise<void> {
    const entry = this.host.catalog().get(model);
    if (!entry) return;
    await this.viewport.models.load(entry);
    this.model = model;
    this.paint = paint;
    this.at = null;
    this.viewport.engine.getRenderingCanvas()!.style.cursor = "copy";
  }

  /** Where on the ground a canvas point is (the `nav:` ground, or the level plane at 0). */
  groundAt(x: number, y: number): [number, number, number] | null {
    const scene = this.viewport.scene;
    const camera = scene.activeCamera;
    if (!camera) return null;
    const pick = scene.pick(x, y, (m) => m.name.startsWith("nav:"));
    let p: Vector3 | null = pick?.hit && pick.pickedPoint ? pick.pickedPoint : null;
    if (!p) {
      const ray = scene.createPickingRay(x, y, Matrix.Identity(), camera);
      const t = -ray.origin.y / ray.direction.y;
      if (!(t > 0)) return null;
      p = ray.origin.add(ray.direction.scale(t));
    }
    const step = this.host.snapStep();
    const sx = snap(p.x, step);
    const sz = snap(p.z, step);
    const down = scene.pickWithRay(
      new Ray(new Vector3(sx, 500, sz), new Vector3(0, -1, 0), 1000),
      (m) => m.name.startsWith("nav:"),
    );
    const y0 = down?.hit && down.pickedPoint ? down.pickedPoint.y : 0;
    return [sx, Math.round(y0 * 1000) / 1000, sz];
  }

  /** Moves the ghost under a canvas point. */
  moveTo(x: number, y: number): void {
    if (!this.model) return;
    this.at = this.groundAt(x, y);
    this.show();
  }

  /** Hides the ghost (the pointer left the view) without stopping. */
  hide(): void {
    this.at = null;
    this.viewport.layoutScene?.removeItem(GHOST_ID);
  }

  turn(degrees: number): void {
    this.yaw = wrapDegrees(this.yaw + degrees);
    this.show();
  }

  private show(): void {
    const built = this.viewport.layoutScene;
    if (!built || !this.model) return;
    if (!this.at) return this.hide();
    const ghost: LayoutItem = {
      id: GHOST_ID,
      model: this.model,
      position: this.at,
      yaw: this.yaw,
      pitch: 0,
      roll: 0,
      scale: [1, 1, 1],
      hidden: false,
      locked: true,
      castShadow: false,
      followGround: true,
    };
    built.setItem(ghost);
    built.refreshBounds();
  }

  /** Places a copy where the ghost is. `end`: stop placing afterwards. Returns the new id, or null. */
  drop(end = true): string | null {
    if (!this.model || !this.at) {
      if (end) this.cancel();
      return null;
    }
    const id = this.host.place(this.model, this.at, this.yaw);
    if (end) this.cancel();
    return id;
  }

  cancel(): void {
    this.hide();
    this.model = null;
    this.paint = false;
    this.viewport.engine.getRenderingCanvas()!.style.cursor = "";
    this.host.onEnd();
  }
}
