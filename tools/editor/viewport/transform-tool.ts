// Moving, turning and scaling the selection (spec 220g; the `map-editor` skill). Babylon's gizmos drag a proxy node at
// the selection's middle; each drag frame works out the proxy's change since the drag began and applies it to every
// selected item and marker as a preview (straight into the layout scene), and the drag's end becomes one command.
// A selected item can also be dragged straight across the ground with the left button. Snapping steps come from the
// toolbar; holding Ctrl flips snapping for one drag. "Stay on ground" keeps things at their height above the ground.
import "@babylonjs/core/Culling/ray";
import { GizmoCoordinatesMode } from "@babylonjs/core/Gizmos/gizmo";
import { GizmoManager } from "@babylonjs/core/Gizmos/gizmoManager";
import { Matrix, Quaternion, Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Ray } from "@babylonjs/core/Culling/ray";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { LayoutItem, LayoutMarker, MapLayout, Vec3 } from "@game/map/layout";
import { snap, wrapDegrees } from "../state/arrange";
import type { Viewport } from "./viewport";

export type ToolMode = "select" | "move" | "rotate" | "scale";
export type Pivot = "centre" | "each";

export interface TransformSettings {
  snap: boolean;
  /** Grid step in metres. */
  grid: number;
  /** Angle step in degrees. */
  angle: number;
  local: boolean;
  pivot: Pivot;
  stayOnGround: boolean;
}

export interface TransformHost {
  readonly layout: () => MapLayout;
  readonly selection: () => readonly string[];
  /** Selects one item (a drag that starts on an unselected item takes it first). */
  readonly selectOnly: (id: string) => void;
  readonly commit: (
    label: string,
    items: readonly LayoutItem[],
    markers: readonly LayoutMarker[],
  ) => void;
  /** Hides the selection boxes while dragging (they follow the store, which only changes at the end). */
  readonly dragging: (on: boolean) => void;
  readonly pickItem: (x: number, y: number) => string | null;
}

const DEG = Math.PI / 180;
const DRAG_PIXELS = 4;

interface DragStart {
  readonly items: readonly LayoutItem[];
  readonly markers: readonly LayoutMarker[];
  readonly pivot: Vector3;
  readonly rotation: Quaternion;
  readonly scaling: Vector3;
  /** Each thing's height above the ground when the drag began. */
  readonly lift: ReadonlyMap<string, number>;
}

const rotationOf = (item: LayoutItem) =>
  Quaternion.RotationYawPitchRoll(item.yaw * DEG, item.pitch * DEG, item.roll * DEG);

export class TransformTool {
  readonly gizmos: GizmoManager;
  mode: ToolMode = "move";
  readonly settings: TransformSettings;
  private readonly proxy: TransformNode;
  private readonly viewport: Viewport;
  private readonly host: TransformHost;
  private start: DragStart | null = null;
  private ctrl = false;
  private ground: {
    x: number;
    y: number;
    id: number;
    hit: Vector3 | null;
    moving: boolean;
  } | null = null;

  constructor(viewport: Viewport, host: TransformHost, settings: TransformSettings) {
    this.viewport = viewport;
    this.host = host;
    this.settings = settings;
    const scene = viewport.scene;
    this.proxy = new TransformNode("editor-transform-proxy", scene);
    this.proxy.rotationQuaternion = Quaternion.Identity();
    this.gizmos = new GizmoManager(scene, 2);
    this.gizmos.usePointerToAttachGizmos = false;
    this.gizmos.clearGizmoOnEmptyPointerEvent = false;
    // Make every gizmo once, so their drag observables can be hooked up.
    this.gizmos.positionGizmoEnabled = true;
    this.gizmos.rotationGizmoEnabled = true;
    this.gizmos.scaleGizmoEnabled = true;
    const g = this.gizmos.gizmos;
    for (const gizmo of [g.positionGizmo, g.rotationGizmo, g.scaleGizmo]) {
      if (!gizmo) continue;
      gizmo.onDragStartObservable.add(() => this.begin());
      gizmo.onDragObservable.add(() => this.update());
      gizmo.onDragEndObservable.add(() => this.end());
    }
    if (g.scaleGizmo) g.scaleGizmo.incrementalSnap = true;
    for (const gizmo of [g.positionGizmo, g.rotationGizmo, g.scaleGizmo])
      if (gizmo) gizmo.scaleRatio = 1.5;
    window.addEventListener("keydown", (e) => (this.ctrl = e.ctrlKey));
    window.addEventListener("keyup", (e) => (this.ctrl = e.ctrlKey));

    const canvas = viewport.engine.getRenderingCanvas()!;
    canvas.addEventListener("pointerdown", (e) => this.groundDown(e));
    canvas.addEventListener("pointermove", (e) => this.groundMove(e));
    canvas.addEventListener("pointerup", (e) => this.groundUp(e));
    this.attach();
  }

  /** Whether the pointer is on a gizmo (then a click isn't a selection). */
  get busy(): boolean {
    return this.gizmos.isHovered || this.start !== null;
  }

  private snapping(): boolean {
    return this.settings.snap !== this.ctrl;
  }

  /** The selected things that can move: unlocked items, and markers. */
  private movable(): { items: LayoutItem[]; markers: LayoutMarker[] } {
    const layout = this.host.layout();
    const picked = new Set(this.host.selection());
    return {
      items: layout.items.filter((i) => picked.has(i.id) && !i.locked),
      markers: layout.markers.filter((m) => picked.has(m.id)),
    };
  }

  /** Puts the proxy (and the gizmo) on the selection, or hides it. Call after the selection or layout changes. */
  attach(): void {
    if (this.start) return;
    const { items, markers } = this.movable();
    const points = [...items.map((i) => i.position), ...markers.map((m) => m.position)];
    if (points.length === 0 || this.mode === "select") {
      this.gizmos.attachToNode(null);
      return;
    }
    const centre = points.reduce(
      (sum, p) => sum.addInPlaceFromFloats(p[0], p[1], p[2]),
      Vector3.Zero(),
    );
    centre.scaleInPlace(1 / points.length);
    this.proxy.position.copyFrom(centre);
    const active = items.at(-1);
    this.proxy.rotationQuaternion =
      this.settings.local && active && items.length === 1
        ? rotationOf(active)
        : Quaternion.Identity();
    this.proxy.scaling.setAll(1);
    this.gizmos.positionGizmoEnabled = this.mode === "move";
    this.gizmos.rotationGizmoEnabled = this.mode === "rotate";
    this.gizmos.scaleGizmoEnabled = this.mode === "scale";
    this.gizmos.coordinatesMode = this.settings.local
      ? GizmoCoordinatesMode.Local
      : GizmoCoordinatesMode.World;
    const g = this.gizmos.gizmos;
    if (g.positionGizmo) g.positionGizmo.snapDistance = this.settings.snap ? this.settings.grid : 0;
    if (g.rotationGizmo)
      g.rotationGizmo.snapDistance = this.settings.snap ? this.settings.angle * DEG : 0;
    if (g.scaleGizmo) g.scaleGizmo.snapDistance = this.settings.snap ? 0.1 : 0;
    this.gizmos.attachToNode(this.proxy);
  }

  setMode(mode: ToolMode): void {
    this.mode = mode;
    this.attach();
  }

  /** The ground's height under a point: the highest `nav:` surface there, or 0. */
  groundHeight(x: number, z: number): number {
    const ray = new Ray(new Vector3(x, 500, z), new Vector3(0, -1, 0), 1000);
    const hit = this.viewport.scene.pickWithRay(ray, (mesh) => mesh.name.startsWith("nav:"));
    return hit?.hit && hit.pickedPoint ? hit.pickedPoint.y : 0;
  }

  private begin(): void {
    const { items, markers } = this.movable();
    const lift = new Map<string, number>();
    for (const t of [...items, ...markers])
      lift.set(t.id, t.position[1] - this.groundHeight(t.position[0], t.position[2]));
    this.start = {
      items,
      markers,
      pivot: this.proxy.position.clone(),
      rotation: (this.proxy.rotationQuaternion ?? Quaternion.Identity()).clone(),
      scaling: this.proxy.scaling.clone(),
      lift,
    };
    // Ctrl flips snapping for this drag.
    const g = this.gizmos.gizmos;
    const on = this.snapping();
    if (g.positionGizmo) g.positionGizmo.snapDistance = on ? this.settings.grid : 0;
    if (g.rotationGizmo) g.rotationGizmo.snapDistance = on ? this.settings.angle * DEG : 0;
    if (g.scaleGizmo) g.scaleGizmo.snapDistance = on ? 0.1 : 0;
    this.host.dragging(true);
  }

  /** Everything as it would be with the proxy where it is now. */
  private moved(): { items: LayoutItem[]; markers: LayoutMarker[] } {
    const s = this.start!;
    const translate = this.proxy.position.subtract(s.pivot);
    const rotation = this.proxy.rotationQuaternion ?? Quaternion.Identity();
    // The proxy's change of turn in the world: start, then `delta`, gives now.
    const delta = Quaternion.Inverse(s.rotation).multiply(rotation);
    const deltaMatrix = Matrix.Identity();
    delta.toRotationMatrix(deltaMatrix);
    const scale = new Vector3(
      this.proxy.scaling.x / s.scaling.x,
      this.proxy.scaling.y / s.scaling.y,
      this.proxy.scaling.z / s.scaling.z,
    );
    const centre = this.settings.pivot === "centre";

    const place = (id: string, p: Vec3): Vec3 => {
      let at = new Vector3(...p);
      if (this.mode === "move") at.addInPlace(translate);
      if (this.mode === "rotate" && centre)
        at = Vector3.TransformCoordinates(at.subtract(s.pivot), deltaMatrix).addInPlace(s.pivot);
      if (this.mode === "scale" && centre)
        at = at.subtract(s.pivot).multiplyInPlace(scale).addInPlace(s.pivot);
      if (this.settings.stayOnGround && this.mode !== "scale")
        at.y = this.groundHeight(at.x, at.z) + (s.lift.get(id) ?? 0);
      const r = (n: number) => Math.round(n * 1000) / 1000 || 0;
      return [r(at.x), r(at.y), r(at.z)];
    };

    const items = s.items.map((item) => {
      const next: LayoutItem = { ...item, position: place(item.id, item.position) };
      if (this.mode === "rotate") {
        const euler = rotationOf(item).multiply(delta).toEulerAngles();
        next.yaw = wrapDegrees(Math.round((euler.y / DEG) * 1000) / 1000);
        next.pitch = Math.round((euler.x / DEG) * 1000) / 1000 || 0;
        next.roll = Math.round((euler.z / DEG) * 1000) / 1000 || 0;
      }
      if (this.mode === "scale")
        next.scale = [
          Math.max(0.01, item.scale[0] * scale.x),
          Math.max(0.01, item.scale[1] * scale.y),
          Math.max(0.01, item.scale[2] * scale.z),
        ].map((n) => Math.round(n * 1000) / 1000) as unknown as Vec3;
      return next;
    });
    const turn = this.mode === "rotate" ? delta.toEulerAngles().y / DEG : 0;
    const markers = s.markers.map((m): LayoutMarker => {
      const position = place(m.id, m.position);
      if (m.kind === "zone" || m.kind === "block") {
        const size =
          this.mode === "scale"
            ? ([m.size[0] * scale.x, m.size[1] * scale.y, m.size[2] * scale.z].map((n) =>
                Math.max(0.1, Math.round(n * 1000) / 1000),
              ) as unknown as Vec3)
            : m.size;
        return { ...m, position, size, yaw: wrapDegrees(m.yaw + turn) };
      }
      if ("facing" in m && m.facing !== undefined)
        return { ...m, position, facing: wrapDegrees(m.facing + turn) };
      return { ...m, position };
    });
    return { items, markers };
  }

  private update(): void {
    if (!this.start) return;
    const { items, markers } = this.moved();
    this.viewport.preview(items, markers.length > 0 ? this.mergeMarkers(markers) : null);
  }

  private mergeMarkers(changed: readonly LayoutMarker[]): LayoutMarker[] {
    const byId = new Map(changed.map((m) => [m.id, m]));
    return this.host.layout().markers.map((m) => byId.get(m.id) ?? m);
  }

  private end(): void {
    if (!this.start) return;
    const { items, markers } = this.moved();
    const label = { move: "Move", rotate: "Turn", scale: "Scale", select: "Edit" }[this.mode];
    const count = items.length + markers.length;
    this.start = null;
    this.host.dragging(false);
    this.host.commit(count > 1 ? `${label} ${count}` : label, items, markers);
    this.attach();
  }

  // --- dragging a selected item across the ground, without the gizmo ---------------------------------------------

  private groundDown(e: PointerEvent): void {
    if (e.button !== 0 || e.altKey || this.mode === "select" || this.gizmos.isHovered) return;
    const id = this.host.pickItem(e.offsetX, e.offsetY);
    if (!id) return;
    this.ground = { x: e.offsetX, y: e.offsetY, id: e.pointerId, hit: null, moving: false };
  }

  private groundPoint(x: number, y: number, height: number): Vector3 | null {
    const scene = this.viewport.scene;
    const camera = scene.activeCamera;
    if (!camera) return null;
    const ray = scene.createPickingRay(x, y, Matrix.Identity(), camera);
    if (Math.abs(ray.direction.y) < 1e-6) return null;
    const t = (height - ray.origin.y) / ray.direction.y;
    return t > 0 ? ray.origin.add(ray.direction.scale(t)) : null;
  }

  private groundMove(e: PointerEvent): void {
    const g = this.ground;
    if (!g || e.pointerId !== g.id) return;
    if (!g.moving) {
      if (Math.hypot(e.offsetX - g.x, e.offsetY - g.y) <= DRAG_PIXELS) return;
      const id = this.host.pickItem(g.x, g.y);
      if (id && !this.host.selection().includes(id)) this.host.selectOnly(id);
      g.moving = true;
      this.mode = "move";
      this.attach();
      this.begin();
      g.hit = this.groundPoint(g.x, g.y, this.start?.pivot.y ?? 0);
    }
    const now = this.groundPoint(e.offsetX, e.offsetY, this.start?.pivot.y ?? 0);
    if (!now || !g.hit || !this.start) return;
    const step = this.snapping() ? this.settings.grid : 0;
    const dx = snap(now.x - g.hit.x, step);
    const dz = snap(now.z - g.hit.z, step);
    this.proxy.position.set(this.start.pivot.x + dx, this.start.pivot.y, this.start.pivot.z + dz);
    this.update();
  }

  private groundUp(e: PointerEvent): void {
    const g = this.ground;
    if (!g || e.pointerId !== g.id) return;
    this.ground = null;
    if (g.moving) this.end();
  }

  /** Each selected item stood on the ground (and, with `slope`, tilted to it). */
  dropToGround(slope: boolean): { items: LayoutItem[]; markers: LayoutMarker[] } {
    const { items, markers } = this.movable();
    const scene = this.viewport.scene;
    return {
      items: items.map((item) => {
        const [x, , z] = item.position;
        const next: LayoutItem = {
          ...item,
          position: [x, Math.round(this.groundHeight(x, z) * 1000) / 1000, z],
        };
        if (!slope) return next;
        const hit = scene.pickWithRay(
          new Ray(new Vector3(x, 500, z), new Vector3(0, -1, 0), 1000),
          (m) => m.name.startsWith("nav:"),
        );
        const n = hit?.getNormal(true);
        if (!n) return next;
        // Tip the model so its up follows the ground's normal, keeping its yaw.
        next.pitch = Math.round((Math.atan2(n.z, n.y) / DEG) * 10) / 10 || 0;
        next.roll = Math.round((-Math.atan2(n.x, n.y) / DEG) * 10) / 10 || 0;
        return next;
      }),
      markers: markers.map((m) => ({
        ...m,
        position: [
          m.position[0],
          Math.round(this.groundHeight(m.position[0], m.position[2]) * 1000) / 1000,
          m.position[2],
        ] as Vec3,
      })),
    };
  }
}
