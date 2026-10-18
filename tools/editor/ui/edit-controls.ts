// Undo and redo, the history list, copy / cut / paste, duplicate, delete, groups and repeating along a line (spec
// 220h). Each is one command; the history panel jumps back or forward to any point.
import type { EditorApp } from "../app";
import {
  arrayChanges,
  CLIPBOARD_TAG,
  copySelection,
  deleteChanges,
  groupChanges,
  parseClipboard,
  pasteChanges,
  ungroupChanges,
  type ClipboardPayload,
} from "../state/clipboard";
import type { BottomTabs } from "./bottom-tabs";
import { dialog, fill, h, toast } from "./dom";
import { field, numberInput } from "./fields";
import { button, type Toolbar } from "./toolbar";

export function setupEditControls(app: EditorApp, toolbar: Toolbar, tabs: BottomTabs): void {
  const s = app.shortcuts;
  let internal: ClipboardPayload | null = null;

  const selectionIds = () => app.store.selection;
  const step = () => (app.transform?.settings.grid ?? 0.5) * 2;

  const copy = async (): Promise<boolean> => {
    const payload = copySelection(app.store.layout, selectionIds());
    if (payload.items.length + payload.markers.length === 0) {
      toast("Select something to copy", "warn");
      return false;
    }
    internal = payload;
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload));
    } catch {
      // The system clipboard can refuse; the editor still keeps its own copy.
    }
    toast(`Copied ${payload.items.length + payload.markers.length}`);
    return true;
  };
  const paste = async (): Promise<void> => {
    let payload = internal;
    try {
      const text = await navigator.clipboard.readText();
      if (text.includes(CLIPBOARD_TAG)) payload = parseClipboard(text) ?? payload;
    } catch {
      // No permission to read: use the editor's own copy.
    }
    if (!payload) return toast("Nothing to paste", "warn");
    const { changes, ids } = pasteChanges(app.store.layout, payload, [step(), -step()]);
    app.edit(`Paste ${ids.length}`, changes);
    app.select(ids, "replace");
  };
  const duplicate = () => {
    const payload = copySelection(app.store.layout, selectionIds());
    if (payload.items.length + payload.markers.length === 0)
      return toast("Select something to duplicate", "warn");
    const { changes, ids } = pasteChanges(app.store.layout, payload, [step(), 0]);
    app.edit(`Duplicate ${ids.length}`, changes);
    app.select(ids, "replace");
    app.transform?.setMode("move");
  };
  const remove = () => {
    const ids = selectionIds();
    if (ids.length === 0) return;
    app.edit(
      ids.length === 1 ? "Delete" : `Delete ${ids.length}`,
      deleteChanges(app.store.layout, ids),
    );
  };
  const group = async () => {
    const ids = selectionIds().filter((id) => app.store.layout.items.some((i) => i.id === id));
    if (ids.length === 0) return toast("Select items to group", "warn");
    const name = h("input", { class: "search", attrs: { type: "text", value: "Group" } });
    name.addEventListener("keydown", (e) => e.stopPropagation());
    setTimeout(() => name.select());
    if (
      (await dialog("Group", field("Name", name), [
        { label: "Cancel" },
        { label: "Group", primary: true },
      ])) !== "Group"
    )
      return;
    const { changes } = groupChanges(app.store.layout, ids, name.value.trim() || "Group");
    app.edit(`Group ${ids.length}`, changes);
  };
  const ungroup = () => {
    const ids = selectionIds();
    const changes = ungroupChanges(app.store.layout, ids);
    if ((changes.items?.length ?? 0) === 0) return toast("Nothing selected is in a group", "warn");
    app.edit("Ungroup", changes);
  };
  const repeat = async () => {
    const ids = selectionIds();
    if (ids.length === 0) return toast("Select what to repeat (a fence piece, a tree)", "warn");
    let count = 4;
    let east = 2;
    let north = 0;
    const body = h(
      "div",
      { class: "fields" },
      field(
        "Copies",
        numberInput(count, (v) => (count = Math.max(1, Math.min(200, Math.round(v)))), {
          step: 1,
          min: 1,
        }),
      ),
      field(
        "Step east",
        numberInput(east, (v) => (east = v), {
          step: 0.5,
          title: "Metres east between copies (negative: west)",
        }),
      ),
      field(
        "Step north",
        numberInput(north, (v) => (north = v), {
          step: 0.5,
          title: "Metres north between copies (negative: south)",
        }),
      ),
    );
    if (
      (await dialog("Repeat along a line", body, [
        { label: "Cancel" },
        { label: "Repeat", primary: true },
      ])) !== "Repeat"
    )
      return;
    const { changes, ids: made } = arrayChanges(app.store.layout, ids, count, [east, north]);
    app.edit(`Repeat ×${count}`, changes);
    app.select([...ids, ...made], "replace");
  };

  s.add({ id: "undo", keys: ["Mod+Z"], label: "Undo", group: "Edit", run: () => app.store.undo() });
  s.add({
    id: "redo",
    keys: ["Mod+Shift+Z", "Mod+Y"],
    label: "Redo",
    group: "Edit",
    run: () => app.store.redo(),
  });
  s.add({ id: "copy", keys: ["Mod+C"], label: "Copy", group: "Edit", run: () => void copy() });
  s.add({
    id: "cut",
    keys: ["Mod+X"],
    label: "Cut",
    group: "Edit",
    run: () => void copy().then((ok) => ok && remove()),
  });
  s.add({
    id: "paste",
    keys: ["Mod+V"],
    label: "Paste (also from another layout)",
    group: "Edit",
    run: () => void paste(),
  });
  s.add({ id: "duplicate", keys: ["Mod+D"], label: "Duplicate", group: "Edit", run: duplicate });
  s.add({
    id: "delete",
    keys: ["Delete", "Backspace"],
    label: "Delete",
    group: "Edit",
    run: remove,
  });
  s.add({
    id: "group",
    keys: ["Mod+G"],
    label: "Group (moves as one)",
    group: "Edit",
    run: () => void group(),
  });
  s.add({ id: "ungroup", keys: ["Mod+Shift+G"], label: "Ungroup", group: "Edit", run: ungroup });

  toolbar.addGroup(
    button("↶", s.title("undo"), () => app.store.undo(), { disabled: () => !app.store.canUndo }),
    button("↷", s.title("redo"), () => app.store.redo(), { disabled: () => !app.store.canRedo }),
    button("Duplicate", s.title("duplicate"), duplicate),
    button("Delete", s.title("delete"), remove),
    button("Group", s.title("group"), () => void group()),
    button("Ungroup", s.title("ungroup"), ungroup),
    button("Repeat…", "Copies along a line: fence rows, tree lines", () => void repeat()),
  );

  // The history panel: what can be undone (oldest first), then what can be redone, greyed. Click to jump there.
  const panel = tabs.add("history", "History");
  app.onRefresh(() => {
    const { done, undone } = app.store.history;
    tabs.label("history", `History (${done.length})`);
    const row = (label: string, onClick: () => void, extra = "") =>
      h(
        "div",
        { class: `row ${extra}`, on: { click: onClick } },
        h("span", { class: "name", text: label }),
      );
    fill(
      panel,
      h(
        "div",
        { style: "padding:4px 0" },
        row("Opened", () => app.store.undoTo(0), done.length === 0 ? "selected" : ""),
        ...done.map((label, i) =>
          row(label, () => app.store.undoTo(i + 1), i === done.length - 1 ? "selected" : ""),
        ),
        ...undone.map((label, i) =>
          h(
            "div",
            {
              class: "row",
              style: "opacity:0.45",
              on: {
                click: () => {
                  for (let k = 0; k <= i; k += 1) app.store.redo();
                },
              },
            },
            h("span", { class: "name", text: label }),
          ),
        ),
      ),
    );
  });
}
