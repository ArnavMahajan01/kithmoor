// The editor's state (specs 220e–220h): the layout being edited, what is selected, and the history of commands. The
// viewport and the panels follow it; they never change the layout themselves, they `run` commands. Pure apart from
// calling listeners, so it is tested without a browser.
import type { MapLayout } from "@game/map/layout";
import type { GroundData } from "@game/map/ground";
import { pasteRegion } from "./brush";
import {
  applyPatch,
  isEmptyCommand,
  mergeCommands,
  type Command,
  type GroundEdit,
} from "./commands";

export interface StoreChange {
  /** The layout before this change (the same object as now if only the selection changed). */
  readonly previous: MapLayout;
  readonly layoutChanged: boolean;
  readonly selectionChanged: boolean;
  /** What happened: a command run, undone or redone, a whole layout loaded, the selection, or a save. */
  readonly kind: "run" | "undo" | "redo" | "load" | "select" | "saved";
  readonly command?: Command;
}

export type StoreListener = (change: StoreChange) => void;

/** How many commands are kept for undo. */
export const HISTORY_LIMIT = 500;

export class EditorStore {
  private current: MapLayout;
  private groundData: GroundData | null = null;
  private selected: readonly string[] = [];
  private done: Command[] = [];
  private undone: Command[] = [];
  /** `done.length` when last saved; -1 when that point can no longer be reached by undo or redo. */
  private savedAt = 0;
  private readonly listeners = new Set<StoreListener>();

  constructor(layout: MapLayout) {
    this.current = layout;
  }

  get layout(): MapLayout {
    return this.current;
  }

  /** The ground's heights and paint (220k), or null when the layout has no ground. Changed only by commands. */
  get ground(): GroundData | null {
    return this.groundData;
  }

  /** The selected ids, in the order they were selected (the last one is the "active" one). */
  get selection(): readonly string[] {
    return this.selected;
  }

  get dirty(): boolean {
    return this.done.length !== this.savedAt;
  }

  get canUndo(): boolean {
    return this.done.length > 0;
  }

  get canRedo(): boolean {
    return this.undone.length > 0;
  }

  /** Labels of what can be undone, oldest first, and of what can be redone, next first. */
  get history(): { readonly done: readonly string[]; readonly undone: readonly string[] } {
    return {
      done: this.done.map((c) => c.label),
      undone: [...this.undone].reverse().map((c) => c.label),
    };
  }

  subscribe(listener: StoreListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /**
   * Replaces the whole layout (opening a file); history starts again. It counts as saved, unless `unsaved` (a draft
   * brought back after a crash).
   */
  load(layout: MapLayout, options: { unsaved?: boolean; ground?: GroundData | null } = {}): void {
    const previous = this.current;
    this.current = layout;
    this.groundData = options.ground ?? null;
    this.done = [];
    this.undone = [];
    this.savedAt = options.unsaved ? -1 : 0;
    const ids = layoutIds(layout);
    this.selected = this.selected.filter((id) => ids.has(id));
    this.emit({ previous, layoutChanged: true, selectionChanged: true, kind: "load" });
  }

  /**
   * Runs a command. With `merge`, it joins the last command instead of adding an entry (the steps of one drag or one
   * brush stroke). Redo is cleared. Time O(N) for applying the patch.
   */
  run(command: Command, options: { merge?: boolean } = {}): void {
    if (isEmptyCommand(command)) return;
    const previous = this.current;
    this.current = applyPatch(previous, command.after);
    this.applyGround(command.ground, "after");
    const last = this.done.at(-1);
    if (options.merge && last) {
      // The saved state was the end of the command being extended: no undo leads back to it now.
      if (this.savedAt === this.done.length) this.savedAt = -1;
      this.done[this.done.length - 1] = mergeCommands(last, command);
    } else this.done.push(command);
    if (this.undone.length > 0 && this.savedAt > this.done.length - 1) this.savedAt = -1;
    this.undone = [];
    if (this.done.length > HISTORY_LIMIT) {
      this.done.shift();
      this.savedAt = this.savedAt > 0 ? this.savedAt - 1 : -1;
    }
    this.afterLayoutChange(previous, "run", command);
  }

  undo(): void {
    const command = this.done.pop();
    if (!command) return;
    const previous = this.current;
    this.current = applyPatch(previous, command.before);
    this.applyGround(command.ground, "before");
    this.undone.push(command);
    this.afterLayoutChange(previous, "undo", command);
  }

  redo(): void {
    const command = this.undone.pop();
    if (!command) return;
    const previous = this.current;
    this.current = applyPatch(previous, command.after);
    this.applyGround(command.ground, "after");
    this.done.push(command);
    this.afterLayoutChange(previous, "redo", command);
  }

  /** Undoes until `count` commands are left done (the history panel's "jump back"). */
  undoTo(count: number): void {
    while (this.done.length > count) this.undo();
  }

  setSelection(ids: readonly string[]): void {
    const all = layoutIds(this.current);
    const next = [...new Set(ids)].filter((id) => all.has(id));
    if (next.length === this.selected.length && next.every((id, i) => id === this.selected[i]))
      return;
    this.selected = next;
    this.emit({
      previous: this.current,
      layoutChanged: false,
      selectionChanged: true,
      kind: "select",
    });
  }

  markSaved(): void {
    this.savedAt = this.done.length;
    this.emit({
      previous: this.current,
      layoutChanged: false,
      selectionChanged: false,
      kind: "saved",
    });
  }

  private applyGround(edit: GroundEdit | undefined, side: "before" | "after"): void {
    if (!edit) return;
    if (edit.kind === "replace") {
      this.groundData = edit[side];
      return;
    }
    const g = this.current.ground;
    if (g && this.groundData) pasteRegion(g, this.groundData, edit.region, edit[side]);
  }

  private afterLayoutChange(
    previous: MapLayout,
    kind: "run" | "undo" | "redo",
    command: Command,
  ): void {
    const before = this.selected;
    const ids = layoutIds(this.current);
    this.selected = before.filter((id) => ids.has(id));
    this.emit({
      previous,
      layoutChanged: true,
      selectionChanged: this.selected.length !== before.length,
      kind,
      command,
    });
  }

  private emit(change: StoreChange): void {
    for (const listener of this.listeners) listener(change);
  }
}

const ID_SETS = new WeakMap<MapLayout, Set<string>>();

/** Every id in the layout, in any section; made once per layout object. Time O(N) the first time, then O(1). */
export function layoutIds(layout: MapLayout): ReadonlySet<string> {
  let ids = ID_SETS.get(layout);
  if (!ids) {
    ids = new Set<string>();
    for (const list of [
      layout.items,
      layout.markers,
      layout.groups,
      layout.paths,
      layout.water,
      layout.scatter,
    ])
      for (const entry of list) ids.add(entry.id);
    ID_SETS.set(layout, ids);
  }
  return ids;
}
