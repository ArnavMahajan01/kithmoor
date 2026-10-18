// The outliner (spec 220f): everything in the layout as a tree — groups (nested) holding their items, ungrouped items
// by category, markers by kind — with a search box. Click selects (Shift or ⌘ adds), double-click frames it, F2
// renames an item or group. The eye hides a row in the editor only; the lock stops an item being picked or moved in
// the view and is saved in the layout.
import type { EditorApp } from "../app";
import { omit, outlinerRows, type OutlinerRow } from "../state/selectors";
import { fill, h } from "./dom";

export function setupOutliner(host: HTMLElement, app: EditorApp): void {
  const open = new Set<string>();
  let search = "";
  let renaming: string | null = null;
  let lastClicked: string | null = null;

  const searchBox = h("input", {
    class: "search",
    attrs: { type: "search", placeholder: "Search names, ids, models…" },
  });
  searchBox.addEventListener("input", () => {
    search = searchBox.value;
    draw();
  });
  searchBox.addEventListener("keydown", (e) => e.stopPropagation());
  const list = h("div");
  fill(host, h("div", { style: "padding:6px" }, searchBox), list);

  app.shortcuts.add({
    id: "rename",
    keys: ["F2"],
    label: "Rename the selected item or group",
    group: "Select",
    run: () => {
      const id = app.store.selection.at(-1);
      if (id && app.store.layout.items.some((i) => i.id === id)) {
        renaming = id;
        draw();
      }
    },
  });

  app.onRefresh((change) => {
    if (change && !change.layoutChanged && !change.selectionChanged && change.kind !== "saved")
      return;
    draw();
  });
  app.onHiddenChange(() => draw());

  function click(row: OutlinerRow, e: MouseEvent): void {
    lastClicked = row.key;
    app.select(row.selects, e.shiftKey || e.metaKey || e.ctrlKey ? "toggle" : "replace");
  }

  function toggleHidden(row: OutlinerRow): void {
    app.setHidden(row.selects, !row.hidden);
  }

  function toggleLocked(row: OutlinerRow): void {
    const ids = new Set(row.selects);
    const items = app.store.layout.items.filter((i) => ids.has(i.id));
    const lock = !items.every((i) => i.locked);
    app.edit(lock ? "Lock" : "Unlock", { items: items.map((i) => ({ ...i, locked: lock })) });
  }

  function rename(row: OutlinerRow, name: string): void {
    renaming = null;
    const layout = app.store.layout;
    if (row.group) {
      const group = layout.groups.find((g) => g.id === row.group);
      if (group && name) app.edit("Rename group", { groups: [{ ...group, name }] });
      else draw();
      return;
    }
    const item = layout.items.find((i) => i.id === row.key);
    if (!item) return draw();
    app.edit("Rename", { items: [name ? { ...item, name } : omit(item, "name")] });
  }

  function rowElement(row: OutlinerRow, selected: ReadonlySet<string>): HTMLElement {
    const isSelected =
      row.kind === "folder"
        ? row.selects.length > 0 && row.selects.every((id) => selected.has(id))
        : selected.has(row.key);
    const twisty =
      row.kind === "folder"
        ? h("span", {
            class: "twisty",
            text: row.open ? "▾" : "▸",
            on: {
              click: (e) => {
                e.stopPropagation();
                if (open.has(row.key)) open.delete(row.key);
                else open.add(row.key);
                draw();
              },
            },
          })
        : h("span", { class: "twisty" });
    const eye =
      row.kind === "feature"
        ? h("span", { class: "twisty" })
        : h("button", {
            class: `icon-btn ${row.hidden ? "" : "on"}`,
            text: row.hidden ? "◌" : "●",
            title: row.hidden ? "Show in the editor" : "Hide in the editor (not in the game)",
            on: {
              click: (e) => {
                e.stopPropagation();
                toggleHidden(row);
              },
            },
          });
    const groupEntry = row.group
      ? app.store.layout.groups.find((g) => g.id === row.group)
      : undefined;
    const chain = groupEntry
      ? h("button", {
          class: `icon-btn ${groupEntry.together ? "on" : ""}`,
          text: groupEntry.together ? "⛓" : "▢",
          title: groupEntry.together
            ? "Moves as one (a click in the view takes the whole group). Click to make it a plain folder."
            : "A plain folder. Click to make it move as one.",
          on: {
            click: (e) => {
              e.stopPropagation();
              app.edit(groupEntry.together ? "Ungroup movement" : "Move as one", {
                groups: [{ ...groupEntry, together: !groupEntry.together }],
              });
            },
          },
        })
      : null;
    const lock =
      row.kind === "item" || row.group
        ? h("button", {
            class: `icon-btn ${row.locked ? "on" : ""}`,
            text: row.locked ? "🔒" : "·",
            title: row.locked ? "Unlock" : "Lock: can't be picked or moved in the view",
            on: {
              click: (e) => {
                e.stopPropagation();
                toggleLocked(row);
              },
            },
          })
        : null;
    const label =
      renaming === row.key || renaming === row.group
        ? (() => {
            const input = h("input", { class: "search", attrs: { type: "text" } });
            input.value = row.label;
            input.addEventListener("keydown", (e) => {
              e.stopPropagation();
              if (e.key === "Enter") rename(row, input.value.trim());
              if (e.key === "Escape") {
                renaming = null;
                draw();
              }
            });
            input.addEventListener("blur", () => renaming && rename(row, input.value.trim()));
            setTimeout(() => {
              input.focus();
              input.select();
            });
            return input;
          })()
        : h("span", { class: "name", text: row.label });
    return h(
      "div",
      {
        class: `row ${isSelected ? "selected" : ""}`,
        style: `padding-left:${6 + row.depth * 14}px`,
        title: row.kind === "item" ? `${row.key} · ${row.detail}` : row.label,
        on: {
          click: (e) => click(row, e),
          dblclick: () => {
            if (row.kind !== "folder") app.focusSelection();
            else if (row.group) {
              renaming = row.group;
              draw();
            }
          },
        },
      },
      twisty,
      eye,
      lock,
      chain,
      label,
      row.kind === "folder"
        ? h("span", { class: "muted", text: String(row.count ?? 0) })
        : h("span", { class: "muted", text: row.detail }),
    );
  }

  function draw(): void {
    const selected = new Set(app.store.selection);
    // Open the folders that hold the selection, so a pick in the view shows up here.
    if (lastClicked === null && selected.size > 0 && selected.size <= 20) {
      for (const item of app.store.layout.items)
        if (selected.has(item.id)) {
          if (item.group) open.add(`group:${item.group}`);
          else open.add(`category:${app.catalog.get(item.model)?.category ?? "unknown"}`);
        }
    }
    lastClicked = null;
    const rows = outlinerRows(app.store.layout, app.catalog, { open, hidden: app.hidden, search });
    fill(list, ...rows.map((row) => rowElement(row, selected)));
    list.querySelector(".row.selected")?.scrollIntoView({ block: "nearest" });
  }
}
