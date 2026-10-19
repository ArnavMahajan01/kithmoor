// The editor's 3D view (spec 220e): the village built from the layout by the game's own code (createLayoutScene),
// lit and graded by the game's own look (addLighting, addLook), under the editor's camera. It follows the store: after
// each command only the entries the command touched are changed in the scene. A model placed for the first time is
// loaded on the way. Shadows are drawn once, as in the game, and drawn again after every change.
import "@babylonjs/core/Culling/ray";
import "@babylonjs/core/Rendering/boundingBoxRenderer";
import { Engine } from "@babylonjs/core/Engines/engine";
import type { TargetCamera } from "@babylonjs/core/Cameras/targetCamera";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import type { LinesMesh } from "@babylonjs/core/Meshes/linesMesh";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { DefaultRenderingPipeline } from "@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/defaultRenderingPipeline";
import { Scene } from "@babylonjs/core/scene";
import { configureEngine, configureScene } from "@game/config";
import {
  GRAPHICS_PRESETS,
  type GraphicsPreset,
  type GraphicsSettings,
} from "@game/graphics-settings";
import { addLighting, type Lighting } from "@game/look/lighting";
import { addLook, type Look } from "@game/look/post-processing";
import {
  addEnvironment,
  type EnvironmentEffects,
  type EnvironmentLayout,
} from "@game/look/environment";
import { reducedMotion } from "@game/motion";
import type { CatalogEntry } from "@game/map/catalog";
import type { GroundData, GroundRegion } from "@game/map/ground";
import {
  layoutModels,
  type LayoutItem,
  type LayoutMarker,
  type LayoutScatter,
  type MapLayout,
} from "@game/map/layout";
import { createLayoutScene, LAYOUT_NORTH, type LayoutScene } from "@game/map/layout-scene";
import { createOverviewCamera } from "@game/map/overview-camera";
import { touchedIds } from "../state/commands";
import type { StoreChange } from "../state/store";
import { createCameraControls, type CameraControls, type NavigationMode } from "./camera-controls";
import { createGrid, zoneTints } from "./grid";
import { ModelCache } from "./models";
import { editorMeadowSurface } from "./meadow-surface";

export interface ViewportOptions {
  readonly canvas: HTMLCanvasElement;
  readonly compass: HTMLElement;
  readonly preset: GraphicsPreset;
  readonly navigation: NavigationMode;
  /** Problems while loading or placing models, for the editor to show. */
  readonly onProblem: (message: string) => void;
}

export class Viewport {
  readonly engine: Engine;
  readonly scene: Scene;
  readonly controls: CameraControls;
  readonly models: ModelCache;
  private settings: GraphicsSettings;
  private catalog: ReadonlyMap<string, CatalogEntry> = new Map();
  private built: LayoutScene | null = null;
  private lighting: Lighting | null = null;
  private look: Look | null = null;
  private environment: EnvironmentEffects | null = null;
  private ground: GroundData | null = null;
  private environmentTimer: ReturnType<typeof setTimeout> | undefined;
  private readonly motion = reducedMotion();
  private grid: LinesMesh | null = null;
  private tints: Mesh[] = [];
  private casterCount = 0;
  private tiltShift = false;
  private viewHidden: ReadonlySet<string> = new Set();
  private current: MapLayout = {
    version: 1,
    name: "",
    items: [],
    groups: [],
    markers: [],
    paths: [],
    water: [],
    scatter: [],
  };
  private gameCamera: TargetCamera | null = null;
  /** Store changes are applied one after another, each after the models it needs have loaded. */
  private queue: Promise<void> = Promise.resolve();
  private readonly onResize = () => this.engine.resize();

  private readonly options: ViewportOptions;

  constructor(options: ViewportOptions) {
    this.options = options;
    this.settings = GRAPHICS_PRESETS[options.preset];
    this.engine = new Engine(options.canvas, true, { adaptToDeviceRatio: true, stencil: true });
    configureEngine(this.engine, this.settings);
    this.scene = new Scene(this.engine);
    configureScene(this.scene);
    this.controls = createCameraControls(this.scene, options.canvas, options.navigation);
    this.models = new ModelCache(this.scene);
    this.scene.onBeforeRenderObservable.add(() => {
      options.compass.firstElementChild?.setAttribute(
        "style",
        `transform: rotate(${-this.controls.heading()}deg) translateY(-11px)`,
      );
    });
    this.engine.runRenderLoop(() => this.scene.render());
    window.addEventListener("resize", this.onResize);
    new ResizeObserver(this.onResize).observe(options.canvas);
  }

  get layoutScene(): LayoutScene | null {
    return this.built;
  }

  /** Builds the view of a whole layout (opening a file). Resolves when its models have loaded. */
  async open(
    layout: MapLayout,
    catalog: ReadonlyMap<string, CatalogEntry>,
    ground: GroundData | null = null,
  ): Promise<void> {
    this.catalog = catalog;
    const entries = layoutModels(layout).flatMap((k) => (catalog.has(k) ? [catalog.get(k)!] : []));
    for (const failure of await this.models.loadAll(entries))
      this.options.onProblem(`model ${failure}`);
    this.clearEnvironment();
    this.built?.village.remove();
    this.built = createLayoutScene(this.scene, this.shown(layout), {
      catalog,
      models: (key) => this.models.get(key),
      pickable: true,
      ...(ground ? { ground } : {}),
    });
    this.current = layout;
    this.ground = ground;
    for (const problem of this.built.problems) this.options.onProblem(problem);
    this.rebuildGround(layout);
    this.relight();
    this.refreshEnvironment(layout);
    this.frameAll();
  }

  /** Follows a store change; changes are applied in order. */
  sync(change: StoreChange, layout: MapLayout, ground: GroundData | null = null): Promise<void> {
    this.queue = this.queue
      .then(() => this.apply(change, layout, ground))
      .catch((error: unknown) => {
        this.options.onProblem(error instanceof Error ? error.message : String(error));
      });
    return this.queue;
  }

  private async apply(
    change: StoreChange,
    layout: MapLayout,
    ground: GroundData | null,
  ): Promise<void> {
    const built = this.built;
    if (!built || !change.layoutChanged) return;
    if (change.kind === "load") return this.open(layout, this.catalog, ground);
    this.environment?.suspendMaterials();
    if (layout.paths !== change.previous.paths || layout.water !== change.previous.water)
      built.setFeatures(layout.paths, layout.water);
    const edit = change.command?.ground;
    if (edit || layout.ground !== change.previous.ground)
      built.setGround(
        layout.ground,
        ground ?? undefined,
        edit?.kind === "region" ? edit.region : undefined,
      );
    const ids = change.command ? touchedIds(change.command) : null;
    const items = new Map(layout.items.map((i) => [i.id, i]));
    const before = new Map(change.previous.items.map((i) => [i.id, i]));
    const changed: LayoutItem[] = [];
    const removed: string[] = [];
    for (const id of ids ?? new Set([...items.keys(), ...before.keys()])) {
      const now = items.get(id);
      const was = before.get(id);
      if (now && now !== was) changed.push(now);
      else if (!now && was) removed.push(id);
    }
    const scatterChanged = layout.scatter !== change.previous.scatter;
    const missing = [
      ...new Set([
        ...changed.map((i) => i.model),
        ...(scatterChanged ? layout.scatter.flatMap((l) => l.models) : []),
      ]),
    ].filter((key) => !this.models.get(key) && this.catalog.has(key));
    for (const failure of await this.models.loadAll(missing.map((k) => this.catalog.get(k)!)))
      this.options.onProblem(`model ${failure}`);
    for (const item of changed) built.setItem(this.shownItem(item));
    for (const id of removed) built.removeItem(id);
    if (scatterChanged) built.setScatter(layout.scatter);
    this.current = layout;
    this.ground = ground;
    if (layout.markers !== change.previous.markers) {
      built.setMarkers(layout.markers);
      this.rebuildTints(layout);
    }
    built.refreshBounds();
    if (built.village.casters.length !== this.casterCount) this.relight();
    else this.redrawShadows();
    this.refreshEnvironment(layout);
  }

  /**
   * Items hidden in the editor only (the outliner's eye); the layout's own `hidden` hides them in the game too.
   * Time O(N).
   */
  setViewHidden(ids: ReadonlySet<string>): void {
    this.viewHidden = ids;
    const built = this.built;
    if (!built) return;
    this.environment?.suspendMaterials();
    for (const item of this.current.items) built.setItem(this.shownItem(item));
    built.refreshBounds();
    this.redrawShadows();
    this.refreshEnvironment(this.current);
  }

  /** Shows paths and water while they are being drawn or dragged (before their command). */
  previewFeatures(layout: MapLayout): void {
    this.environment?.suspendMaterials();
    this.built?.setFeatures(layout.paths, layout.water);
    this.previewEnvironment(layout);
  }

  /**
   * Shows a scatter layer while a brush stroke changes it, and the items a bake made (before the stroke's command).
   * Its models must already be loaded (`loadModels`).
   */
  previewScatter(layer: LayoutScatter, items: readonly LayoutItem[]): void {
    const built = this.built;
    if (!built) return;
    this.environment?.suspendMaterials();
    const others = this.current.scatter.filter((l) => l.id !== layer.id);
    built.setScatter([...others, layer]);
    for (const item of items) built.setItem(this.shownItem(item));
    this.previewEnvironment(this.current);
  }

  /** Loads these catalog models if they aren't yet (before painting with them). */
  async loadModels(keys: readonly string[]): Promise<void> {
    const missing = keys.filter((k) => !this.models.get(k) && this.catalog.has(k));
    for (const failure of await this.models.loadAll(missing.map((k) => this.catalog.get(k)!)))
      this.options.onProblem(`model ${failure}`);
  }

  /** Shows the ground while a brush stroke changes it (before the stroke's command). */
  previewGround(layout: MapLayout, ground: GroundData, region: GroundRegion): void {
    this.environment?.suspendMaterials();
    this.built?.setGround(layout.ground, ground, region);
    this.ground = ground;
    this.previewEnvironment(layout);
  }

  /**
   * Shows things where a drag has them, without touching the store (the drag's end commits them). `markers` is the
   * whole marker list, or null when no marker moved. Time O(K) for K items, plus O(M) markers.
   */
  preview(items: readonly LayoutItem[], markers: readonly LayoutMarker[] | null): void {
    const built = this.built;
    if (!built) return;
    this.environment?.suspendMaterials();
    for (const item of items) built.setItem(this.shownItem(item));
    if (markers) built.setMarkers(markers);
    built.refreshBounds();
    this.redrawShadows();
    this.previewEnvironment(this.current);
  }

  private shownItem(item: LayoutItem): LayoutItem {
    return this.viewHidden.has(item.id) && !item.hidden ? { ...item, hidden: true } : item;
  }

  private shown(layout: MapLayout): MapLayout {
    return this.viewHidden.size === 0
      ? layout
      : { ...layout, items: layout.items.map((i) => this.shownItem(i)) };
  }

  /**
   * A model's file changed (rebuilt or re-imported): loads it again and puts every copy back on the new templates.
   * Runs in order with the store's changes.
   */
  reloadModel(key: string): Promise<void> {
    this.queue = this.queue
      .then(async () => {
        const built = this.built;
        if (!built) return;
        this.environment?.suspendMaterials();
        const ids = built.forgetModel(key);
        this.models.forget(key);
        const entry = this.catalog.get(key);
        if (entry) await this.models.load(entry);
        const items = new Map(this.current.items.map((i) => [i.id, i]));
        for (const id of ids) {
          const item = items.get(id);
          if (item) built.setItem(this.shownItem(item));
        }
        built.setScatter(this.current.scatter);
        built.refreshBounds();
        this.relight();
        this.refreshEnvironment(this.current);
      })
      .catch((error: unknown) =>
        this.options.onProblem(error instanceof Error ? error.message : String(error)),
      );
    return this.queue;
  }

  /** The catalog changed (a model was rebuilt or imported). */
  setCatalog(catalog: ReadonlyMap<string, CatalogEntry>): void {
    this.catalog = catalog;
  }

  setPreset(preset: GraphicsPreset): void {
    this.clearEnvironment();
    this.settings = GRAPHICS_PRESETS[preset];
    configureEngine(this.engine, this.settings);
    this.relight();
    this.refreshEnvironment(this.current);
  }

  setTiltShift(on: boolean): void {
    this.tiltShift = on;
    this.relook();
  }

  setNavigation(mode: NavigationMode): void {
    this.controls.mode = mode;
  }

  /** Shows the village through the game's own fixed overview camera, or goes back to the editor's camera. */
  setGameView(on: boolean): void {
    this.gameCamera?.dispose();
    this.gameCamera = null;
    if (on && this.built) {
      const { min, max } = this.built.village.bounds;
      this.gameCamera = createOverviewCamera(this.scene, { min, max, north: LAYOUT_NORTH });
      this.scene.activeCamera = this.gameCamera;
    } else this.scene.activeCamera = this.controls.camera;
    this.relook();
  }

  get gameView(): boolean {
    return this.gameCamera !== null;
  }

  private environmentLayout(layout: MapLayout): EnvironmentLayout {
    return {
      navmesh:
        this.built && layout.ground && this.ground ? editorMeadowSurface(this.built.village) : null,
      paths: layout.paths,
      water: layout.water,
      ...(layout.ground && this.ground
        ? { ground: { descriptor: layout.ground, data: this.ground } }
        : {}),
    };
  }

  private refreshEnvironment(layout: MapLayout, decorations = true): void {
    if (!this.built) return;
    if (decorations) clearTimeout(this.environmentTimer);
    const data = this.environmentLayout(layout);
    if (this.environment) this.environment.refresh(this.built.village, data, decorations);
    else
      this.environment = addEnvironment(this.scene, this.built.village, {
        ...data,
        settings: this.settings,
        reducedMotion: this.motion,
      });
  }

  /** Update material bindings now, defer scattering until the brush or drag pauses. */
  private previewEnvironment(layout: MapLayout): void {
    this.refreshEnvironment(layout, false);
    clearTimeout(this.environmentTimer);
    this.environmentTimer = setTimeout(() => this.refreshEnvironment(layout), 180);
    this.redrawShadows();
  }

  private clearEnvironment(): void {
    clearTimeout(this.environmentTimer);
    this.environment?.dispose();
    this.environment = null;
  }

  frameAll(): void {
    if (!this.built) return;
    const { min, max } = this.built.village.bounds;
    if (Number.isFinite(min.x)) this.controls.frame(min, max);
  }

  private rebuildGround(layout: MapLayout): void {
    this.grid?.dispose();
    const bounds = this.built?.village.bounds;
    const min = bounds && Number.isFinite(bounds.min.x) ? bounds.min : new Vector3(-50, 0, -50);
    const max = bounds && Number.isFinite(bounds.max.x) ? bounds.max : new Vector3(50, 0, 50);
    this.grid = createGrid(this.scene, min, max);
    this.rebuildTints(layout);
  }

  private rebuildTints(layout: MapLayout): void {
    for (const tint of this.tints) tint.dispose(false, true);
    this.tints = zoneTints(this.scene, layout.markers);
  }

  private relight(): void {
    this.lighting?.dispose();
    this.lighting = null;
    const village = this.built?.village;
    if (village) {
      const ground = village.markers.nav.flatMap(({ node }) =>
        "receiveShadows" in node ? [node as AbstractMesh] : [],
      );
      this.lighting = addLighting(this.scene, {
        north: LAYOUT_NORTH,
        shadows: this.settings.shadows,
        casters: village.casters,
        receivers: [...village.scenery, ...ground],
      });
      this.casterCount = village.casters.length;
    }
    this.relook();
  }

  /** Draws the once-only shadow map again (something moved). */
  redrawShadows(): void {
    this.lighting?.shadows?.getShadowMap()?.resetRefreshCounter();
  }

  private relook(): void {
    this.look?.dispose();
    const camera = this.scene.activeCamera;
    if (!camera) return;
    const focus = this.gameCamera
      ? Vector3.Distance(camera.position, this.gameCamera.getTarget())
      : this.controls.camera.radius;
    this.look = addLook(this.scene, camera, this.settings, focus);
    for (const pipeline of this.scene.postProcessRenderPipelineManager.supportedPipelines)
      if (pipeline instanceof DefaultRenderingPipeline)
        pipeline.depthOfFieldEnabled = this.tiltShift && pipeline.depthOfFieldEnabled;
  }

  dispose(): void {
    window.removeEventListener("resize", this.onResize);
    this.look?.dispose();
    this.lighting?.dispose();
    this.clearEnvironment();
    this.built?.village.remove();
    this.models.dispose();
    this.controls.dispose();
    this.scene.dispose();
    this.engine.dispose();
  }
}
