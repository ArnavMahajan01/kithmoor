// The map editor's composition root (spec 220e): the store, the viewport, the panels and the shortcuts, the open
// layout file and the catalog, saving and the draft autosave. Panels and tools added by later specs register here.
import { parsePrefab, resolvePrefabs, type Prefab } from "@game/map/prefabs";
import { checkLayout } from "@game/map/checks/layout-checks";
import { catalogIndex, parseCatalog, type CatalogEntry } from "@game/map/catalog";
import {
  decodeGround,
  encodeHeights,
  flatGround,
  GROUND_LAYERS,
  type GroundData,
} from "@game/map/ground";
import {
  emptyLayout,
  parseLayout,
  serializeLayout,
  type LayoutGround,
  type MapLayout,
} from "@game/map/layout";
import type { GraphicsPreset } from "@game/graphics-settings";
import { listFiles, readBytes, readText, writeFile } from "./api";
import { linkedTransformChanges } from "./state/prefabs";
import { expandTogether } from "./state/clipboard";
import { changeCommand, type Changes } from "./state/commands";
import { EditorStore, type StoreChange } from "./state/store";
import { dialog, h, toast } from "./ui/dom";
import { setupPanels, type Panels } from "./ui/panels";
import { prefs } from "./ui/prefs";
import { Shortcuts } from "./ui/shortcuts";
import type { NavigationMode } from "./viewport/camera-controls";
import { SelectionView, type SelectMode } from "./viewport/selection";
import type { TransformTool } from "./viewport/transform-tool";
import type { FeatureTools } from "./ui/feature-tools";
import { Viewport } from "./viewport/viewport";

export const CATALOG_PATH = "assets/models/catalog.json";
export const DEFAULT_LAYOUT = "assets/maps/village.layout.json";
/** How often unsaved work is written to the drafts folder. */
export const DRAFT_EVERY_MS = 30_000;

/** Where a layout's draft lives: assets/maps/.drafts/<file name> (gitignored). */
export const draftPath = (file: string) => `assets/maps/.drafts/${file.split("/").pop()}`;

/** A brush tool (ground 220k, scatter 220m): one is on at a time, and [ and ] resize the one that is on. */
export interface Brush {
  readonly active: boolean;
  setActive(on: boolean): void;
  resize(by: number): void;
}

export class EditorApp {
  readonly store: EditorStore;
  readonly viewport: Viewport;
  readonly shortcuts = new Shortcuts();
  readonly panels: Panels;
  catalog: ReadonlyMap<string, CatalogEntry> = new Map();
  file = DEFAULT_LAYOUT;
  prefabs: ReadonlyMap<string, Prefab> = new Map();
  editingPrefab: string | null = null;
  prefabReturnFile = DEFAULT_LAYOUT;
  readonly selectionView: SelectionView;
  /** Set once the toolbar has made it (220g). */
  transform: TransformTool | null = null;
  /** Set once the toolbar has made them (220l). */
  features: FeatureTools | null = null;
  readonly brushes: Brush[] = [];
  private readonly refreshers: ((change: StoreChange | null) => void)[] = [];
  private readonly hiddenListeners: (() => void)[] = [];
  private readonly catalogListeners: (() => void)[] = [];
  private hiddenIds = new Set<string>();
  /** Groups double-clicked into: their members are picked one at a time until the selection is cleared. */
  private readonly entered = new Set<string>();
  private lastDraft = "";

  private constructor(layout: MapLayout) {
    this.store = new EditorStore(layout);
    this.panels = setupPanels(document.getElementById("editor")!);
    this.viewport = new Viewport({
      canvas: document.getElementById("viewport") as HTMLCanvasElement,
      compass: document.getElementById("compass")!,
      preset: prefs.get("preset", "medium") as GraphicsPreset,
      navigation: prefs.get(
        "navigation",
        navigator.platform.includes("Mac") ? "trackpad" : "mouse",
      ) as NavigationMode,
      onProblem: (message) => toast(message, "warn", 6000),
    });
    this.selectionView = new SelectionView(this.viewport, {
      layout: () => this.store.layout,
      catalog: () => this.catalog,
      hidden: () => this.hiddenIds,
      select: (ids, mode) => {
        // A click in the view takes a whole group that moves as one, unless that group was entered.
        if (ids.length === 0) this.entered.clear();
        this.select(expandTogether(this.store.layout, ids, this.entered), mode);
      },
      enter: (id) => {
        const groups = new Map(this.store.layout.groups.map((g) => [g.id, g]));
        let g = this.store.layout.items.find((i) => i.id === id)?.group;
        for (let steps = 0; g && steps <= groups.size; steps += 1) {
          this.entered.add(g);
          g = groups.get(g)?.parent;
        }
        this.select([id], "replace");
      },
      busy: () => this.transform?.busy ?? false,
      pickOther: (x, y) => this.features?.pick(x, y) ?? null,
    });
    this.store.subscribe((change) => {
      void this.viewport.sync(change, this.store.layout, this.store.ground).then(() => {
        if (change.layoutChanged || change.selectionChanged)
          this.selectionView.show(this.store.selection);
      });
      this.refresh(change);
    });
    this.shortcuts.add({
      id: "focus",
      keys: ["F"],
      label: "Frame the selection",
      group: "Select",
      run: () => this.focusSelection(),
    });
    this.shortcuts.add({
      id: "select-all",
      keys: ["Mod+A"],
      label: "Select every item",
      group: "Select",
      run: () =>
        this.select(
          this.store.layout.items
            .filter((i) => !i.locked && !this.hiddenIds.has(i.id))
            .map((i) => i.id),
          "replace",
        ),
    });
    this.shortcuts.add({
      id: "deselect",
      keys: ["Escape"],
      label: "Select nothing",
      group: "Select",
      run: () => this.select([], "replace"),
    });
    window.addEventListener("beforeunload", (e) => {
      if (this.store.dirty) e.preventDefault();
    });
    setInterval(() => void this.writeDraft(), DRAFT_EVERY_MS);
  }

  /** Opens the editor on the layout named in `?file=` (or the village), offering back a newer draft. */
  static async start(): Promise<EditorApp> {
    const app = new EditorApp(emptyLayout("loading"));
    await app.loadCatalog();
    const file = new URLSearchParams(location.search).get("file") ?? DEFAULT_LAYOUT;
    await app.open(file);
    return app;
  }

  /** Calls `fn` after every change (and once now), to keep a panel up to date. */
  onRefresh(fn: (change: StoreChange | null) => void): void {
    this.refreshers.push(fn);
    fn(null);
  }

  refresh(change: StoreChange | null = null): void {
    for (const fn of this.refreshers) fn(change);
  }

  /** Runs one undoable command that puts these entries in and removes these ids. */
  edit(label: string, changes: Changes, options: { merge?: boolean } = {}): void {
    this.store.run(
      changeCommand(
        this.store.layout,
        label,
        linkedTransformChanges(this.store.layout, changes, this.prefabs),
      ),
      options,
    );
  }

  /** Turns a brush on or off; turning one on turns the others off and leaves the transform tool. */
  toggleBrush(brush: Brush): void {
    const on = !brush.active;
    for (const other of this.brushes) if (other !== brush && other.active) other.setActive(false);
    brush.setActive(on);
    if (on) this.transform?.setMode("select");
    this.refresh();
  }

  /** Changes the selection: replace it, toggle these ids in it, or add them. */
  select(ids: readonly string[], mode: SelectMode): void {
    const current = this.store.selection;
    if (mode === "replace" && ids.length === 0) this.entered.clear();
    if (mode === "replace") return this.store.setSelection(ids);
    if (mode === "add") return this.store.setSelection([...current, ...ids]);
    const all = ids.every((id) => current.includes(id));
    this.store.setSelection(all ? current.filter((id) => !ids.includes(id)) : [...current, ...ids]);
  }

  /** Frames the selection in the view (or the whole map when nothing is selected). */
  focusSelection(): void {
    if (this.viewport.gameView) this.viewport.setGameView(false);
    const box = this.selectionView.bounds(this.store.selection);
    if (box) this.viewport.controls.frame(box.min, box.max);
    else this.viewport.frameAll();
  }

  /** What is hidden in the editor only (not saved; the layout's `hidden` hides things in the game). */
  get hidden(): ReadonlySet<string> {
    return this.hiddenIds;
  }

  setHidden(ids: readonly string[], hidden: boolean): void {
    const next = new Set(this.hiddenIds);
    for (const id of ids) {
      if (hidden) next.add(id);
      else next.delete(id);
    }
    this.hiddenIds = next;
    this.viewport.setViewHidden(next);
    for (const fn of this.hiddenListeners) fn();
  }

  /** Calls `fn` whenever the catalog is read again (a model built, imported or given a thumbnail). */
  onCatalogChange(fn: () => void): void {
    this.catalogListeners.push(fn);
  }

  onHiddenChange(fn: () => void): void {
    this.hiddenListeners.push(fn);
  }

  async loadCatalog(): Promise<void> {
    const text = await readText(CATALOG_PATH);
    if (text === null) {
      toast(`${CATALOG_PATH} is missing: run npm run art:build`, "bad", 10_000);
      return;
    }
    const parsed = parseCatalog(JSON.parse(text));
    if (!parsed.ok) {
      toast(`The model catalog is broken: ${parsed.error[0]}`, "bad", 10_000);
      return;
    }
    this.catalog = catalogIndex(parsed.value);
    this.viewport.setCatalog(this.catalog);
    for (const fn of this.catalogListeners) fn();
    this.refresh();
  }

  /** Every layout file in assets/maps/. */
  async layoutFiles(): Promise<string[]> {
    const files = await listFiles("assets/maps");
    return files.filter((f) => f.name.endsWith(".layout.json")).map((f) => `assets/maps/${f.name}`);
  }

  async open(file: string): Promise<void> {
    if (this.store.dirty) {
      const choice = await dialog("Unsaved changes", h("p", { text: `Save ${this.file} first?` }), [
        { label: "Cancel" },
        { label: "Don't save" },
        { label: "Save", primary: true },
      ]);
      if (choice === "Cancel") return;
      if (choice === "Save") await this.save();
    }
    const text = await readText(file);
    if (text === null) return toast(`${file} doesn't exist`, "bad");
    const parsed = parseLayout(JSON.parse(text));
    if (!parsed.ok) {
      await dialog(
        `${file} can't be opened`,
        h("pre", { class: "log", text: parsed.error.join("\n") }),
        [{ label: "OK", primary: true }],
      );
      return;
    }
    let layout = parsed.value;
    let unsaved = false;
    const draft = await readText(draftPath(file));
    if (draft && draft !== text && (await this.draftIsNewer(file))) {
      const back = parseLayout(JSON.parse(draft));
      if (back.ok) {
        const choice = await dialog(
          "Unsaved changes found",
          h("p", {
            text: `There is a newer draft of ${file} from an earlier session that wasn't saved. Bring it back?`,
          }),
          [{ label: "Discard it" }, { label: "Bring it back", primary: true }],
        );
        if (choice === "Bring it back") {
          layout = back.value;
          unsaved = true;
        } else await writeFile(draftPath(file), text);
      }
    }
    await this.loadPrefabs();
    layout = resolvePrefabs(layout, this.prefabs);
    this.editingPrefab = /\/prefab-edit-([a-z0-9_-]+)\.layout\.json$/.exec(file)?.[1] ?? null;
    this.file = file;
    this.lastDraft = unsaved ? (draft ?? "") : text;
    history.replaceState(null, "", `?file=${encodeURIComponent(file)}`);
    document.title = `${file.split("/").pop()} · Kithmoor map editor`;
    this.hiddenIds = new Set();
    this.viewport.setViewHidden(this.hiddenIds);
    const ground = await this.readGround(layout);
    this.store.load(layout, { unsaved, ground });
    await this.viewport.open(layout, this.catalog, ground);
    this.refresh();
  }

  /** Whether the file's draft was written after the file itself (a crash, not an older leftover). */
  private async draftIsNewer(file: string): Promise<boolean> {
    const name = file.split("/").pop()!;
    const folder = file.slice(0, file.lastIndexOf("/"));
    const [files, drafts] = await Promise.all([listFiles(folder), listFiles(`${folder}/.drafts`)]);
    const saved = files.find((f) => f.name === name)?.modified ?? 0;
    const draft = drafts.find((f) => f.name === name)?.modified ?? 0;
    return draft > saved;
  }

  /** A layout's ground data from its two files (flat ground, with a warning, if they are missing or wrong). */
  private async readGround(layout: MapLayout): Promise<GroundData | null> {
    const g = layout.ground;
    if (!g) return null;
    const [heights, paint] = await Promise.all([
      readBytes(`assets/maps/${g.heights}`),
      readBytes(`assets/maps/${g.paint}`),
    ]);
    if (heights && paint) {
      const decoded = decodeGround(g, heights, paint);
      if (decoded.ok) return decoded.value;
      toast(`The ground files don't fit: ${decoded.error}. Starting flat.`, "warn", 8000);
    } else
      toast("The ground's files are missing: starting flat (saving writes them).", "warn", 8000);
    return flatGround(g);
  }

  /** The ground descriptor for a layout file: its files sit in <name>.ground/ beside it. */
  groundFor(origin: [number, number], size: [number, number], cell: number): LayoutGround {
    const name = this.file
      .split("/")
      .pop()!
      .replace(/\.layout\.json$/, "");
    return {
      origin,
      cells: [Math.max(1, Math.round(size[0] / cell)), Math.max(1, Math.round(size[1] / cell))],
      cell,
      heights: `${name}.ground/heights.f32`,
      paint: `${name}.ground/paint.u8`,
      layers: [...GROUND_LAYERS],
    };
  }

  /** Adds flat ground under the whole layout (one undoable command). */
  addGround(origin: [number, number], size: [number, number], cell: number): void {
    const g = this.groundFor(origin, size, cell);
    this.store.run({
      ...changeCommand(this.store.layout, "Add ground", { ground: g }),
      ground: { kind: "replace", before: this.store.ground, after: flatGround(g) },
    });
  }

  /** Makes a new, empty layout file with flat ground, and opens it. */
  async newLayout(name: string, size: [number, number], cell: number): Promise<void> {
    const file = `assets/maps/${name}.layout.json`;
    const layout: MapLayout = { ...emptyLayout(name) };
    const g: LayoutGround = {
      origin: [-size[0] / 2, -size[1] / 2],
      cells: [Math.round(size[0] / cell), Math.round(size[1] / cell)],
      cell,
      heights: `${name}.ground/heights.f32`,
      paint: `${name}.ground/paint.u8`,
      layers: [...GROUND_LAYERS],
    };
    layout.ground = g;
    const data = flatGround(g);
    await writeFile(file, serializeLayout(layout));
    await writeFile(`assets/maps/${g.heights}`, encodeHeights(data.heights));
    await writeFile(`assets/maps/${g.paint}`, new Uint8Array(data.paint).buffer);
    await this.open(file);
  }

  /** Fresh prefab definitions from the editor file API. */
  async loadPrefabs(): Promise<void> {
    const entries = await listFiles("assets/models/prefabs");
    const found = new Map<string, Prefab>();
    for (const entry of entries.filter((e) => !e.dir && e.name.endsWith(".json"))) {
      const text = await readText(`assets/models/prefabs/${entry.name}`);
      if (!text) continue;
      const parsed = parsePrefab(JSON.parse(text));
      if (!parsed.ok) throw new Error(`${entry.name}: ${parsed.error.join("; ")}`);
      found.set(parsed.value.key, parsed.value);
    }
    this.prefabs = found;
  }

  /** Open a definition in the same graphical editor, keeping its models in local coordinates. */
  async editPrefab(prefab: Prefab): Promise<void> {
    const file = `assets/maps/.drafts/prefab-edit-${prefab.key}.layout.json`;
    const back = this.editingPrefab ? this.prefabReturnFile : this.file;
    await writeFile(file, serializeLayout(prefab.layout));
    await this.open(file);
    if (this.file === file) this.prefabReturnFile = back;
  }

  async save(): Promise<void> {
    const text = serializeLayout(this.store.layout);
    try {
      if (this.editingPrefab) {
        const previous = this.prefabs.get(this.editingPrefab);
        const definition = parsePrefab({
          version: 1,
          key: this.editingPrefab,
          name: previous?.name ?? this.editingPrefab,
          layout: this.store.layout,
        });
        if (!definition.ok) throw new Error(definition.error.join("; "));
        await writeFile(
          `assets/models/prefabs/${this.editingPrefab}.json`,
          JSON.stringify(definition.value, null, 2) + "\n",
        );
        await this.loadPrefabs();
      }
      await writeFile(this.file, text);
      const g = this.store.layout.ground;
      const data = this.store.ground;
      if (g && data) {
        await writeFile(`assets/maps/${g.heights}`, encodeHeights(data.heights));
        await writeFile(`assets/maps/${g.paint}`, new Uint8Array(data.paint).buffer);
      }
      await writeFile(draftPath(this.file), text);
      this.lastDraft = text;
      this.store.markSaved();
      const problems = checkLayout(this.store.layout, this.catalog, { ground: this.store.ground });
      toast(
        `Saved ${this.file}${problems.length ? ` · ${problems.length} problems (see Problems)` : ""}`,
        problems.length ? "warn" : "info",
      );
    } catch (error) {
      toast(error instanceof Error ? error.message : String(error), "bad", 8000);
    }
  }

  /** Writes unsaved work to the drafts folder, if it changed since the last draft. */
  private async writeDraft(): Promise<void> {
    if (!this.store.dirty) return;
    const text = serializeLayout(this.store.layout);
    if (text === this.lastDraft) return;
    try {
      await writeFile(draftPath(this.file), text);
      this.lastDraft = text;
    } catch {
      // The next save reports a problem; a failed draft isn't worth a message every 30 s.
    }
  }

  setPreset(preset: GraphicsPreset): void {
    prefs.set("preset", preset);
    this.viewport.setPreset(preset);
  }

  setNavigation(mode: NavigationMode): void {
    prefs.set("navigation", mode);
    this.viewport.setNavigation(mode);
    this.refresh();
  }
}
