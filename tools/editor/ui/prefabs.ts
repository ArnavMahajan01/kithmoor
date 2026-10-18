import {
  placePrefab,
  resolvePrefabs,
  selectionPrefab,
  unlinkPrefab,
  type Prefab,
} from "@game/map/prefabs";
import { type MapLayout, type Vec3 } from "@game/map/layout";
import { writeFile } from "../api";
import type { EditorApp } from "../app";
import { freshId, takenIds } from "../state/clipboard";
import { ThumbnailRenderer } from "../viewport/thumbnails";
import type { BottomTabs } from "./bottom-tabs";
import type { Toolbar } from "./toolbar";
import { button } from "./toolbar";
import { dialog, fill, h, toast } from "./dom";
import { field, textInput } from "./fields";

/** Prefab cards share the asset browser's bottom panel; all placement/update edits undo together. */
export function setupPrefabs(app: EditorApp, toolbar: Toolbar, tabs: BottomTabs): void {
  const panel = tabs.add("prefabs", "Prefabs"),
    thumbs = new ThumbnailRenderer();
  const selectedGroup = () => {
    const picked = new Set(app.store.selection);
    return app.store.layout.groups.find(
      (g) =>
        g.prefab &&
        (picked.has(g.id) ||
          app.store.layout.items.some((i) => i.group === g.id && picked.has(i.id))),
    );
  };
  const apply = (label: string, next: MapLayout) => {
    const ids = new Set(
      [...next.items, ...next.groups, ...next.markers, ...next.scatter].map((e) => e.id),
    );
    app.edit(label, {
      items: next.items,
      groups: next.groups,
      markers: next.markers,
      scatter: next.scatter,
      remove: [
        ...app.store.layout.items,
        ...app.store.layout.groups,
        ...app.store.layout.markers,
        ...app.store.layout.scatter,
      ]
        .filter((e) => !ids.has(e.id))
        .map((e) => e.id),
    });
  };
  async function thumbnail(p: Prefab): Promise<void> {
    const blob = await thumbs.renderPrefab(p, app.catalog);
    await writeFile(`assets/models/prefabs/${p.key}.png`, blob);
  }
  async function saveSelection(): Promise<void> {
    if (!app.store.selection.length)
      return toast("Select models, scatter or markers first", "warn");
    let key = "",
      name = "";
    const body = h(
      "div",
      {},
      field(
        "File key",
        textInput("", (v) => {
          key = v;
        }),
      ),
      field(
        "Name",
        textInput("", (v) => {
          name = v;
        }),
      ),
    );
    if (
      (await dialog("Save selection as prefab", body, [
        { label: "Cancel" },
        { label: "Save", primary: true },
      ])) !== "Save"
    )
      return;
    if (!/^[a-z0-9][a-z0-9_-]*$/.test(key))
      return toast("Use lowercase letters, digits, - and _ for the key", "warn");
    if (app.prefabs.has(key))
      return toast("That prefab exists; select a linked copy and use Update definition", "warn");
    const selected = app.store.layout.items.find((i) => app.store.selection.includes(i.id));
    const pivot: Vec3 = selected?.position ?? [
      app.viewport.controls.camera.target.x,
      0,
      app.viewport.controls.camera.target.z,
    ];
    const prefab = selectionPrefab(app.store.layout, app.store.selection, key, name || key, pivot);
    if (
      !prefab.layout.items.length &&
      !prefab.layout.scatter.length &&
      !prefab.layout.markers.length
    )
      return toast("Empty selection", "warn");
    await writeFile(`assets/models/prefabs/${key}.json`, JSON.stringify(prefab, null, 2) + "\n");
    await thumbnail(prefab);
    await app.loadPrefabs();
    draw();
  }
  async function update(): Promise<void> {
    const group = selectedGroup();
    if (!group?.prefab) return toast("Select a linked prefab copy", "warn");
    const prefab = app.prefabs.get(group.prefab.key);
    if (prefab) await app.editPrefab(prefab);
  }
  let placing: Prefab | null = null;
  const canvas = app.viewport.engine.getRenderingCanvas()!;
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (!placing || e.button !== 0 || e.altKey) return;
      e.stopImmediatePropagation();
      const hit = app.viewport.scene.pick(e.offsetX, e.offsetY, (m) => m.name.startsWith("nav:"));
      const p = hit?.pickedPoint;
      if (!p) return;
      const id = freshId(placing.key, takenIds(app.store.layout));
      const next = placePrefab(placing, id, {
        position: [p.x, p.y, p.z],
        yaw: 0,
        scale: [1, 1, 1],
      });
      app.edit(`Place ${placing.name}`, {
        items: next.items,
        groups: next.groups,
        markers: next.markers,
        scatter: next.scatter,
      });
      app.select(
        next.items.map((i) => i.id),
        "replace",
      );
      placing = null;
      canvas.style.cursor = "";
    },
    true,
  );
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      placing = null;
      canvas.style.cursor = "";
    }
  });
  function draw(): void {
    fill(
      panel,
      h(
        "div",
        { style: "display:flex;gap:6px;padding:6px" },
        h("button", {
          class: "btn",
          text: "Save selection as prefab",
          on: { click: () => void saveSelection().catch((e) => toast(String(e), "bad")) },
        }),
        h("button", {
          class: "btn",
          text: "Edit definition",
          on: { click: () => void update().catch((e) => toast(String(e), "bad")) },
        }),
        h("button", {
          class: "btn",
          text: "Refresh linked copies",
          on: {
            click: () =>
              void app
                .loadPrefabs()
                .then(() => apply("Refresh prefabs", resolvePrefabs(app.store.layout, app.prefabs)))
                .catch((e) => toast(String(e), "bad")),
          },
        }),
        h("button", {
          class: "btn",
          text: "Unlink",
          on: {
            click: () => {
              const g = selectedGroup();
              if (g) apply("Unlink prefab", unlinkPrefab(app.store.layout, g.id));
            },
          },
        }),
      ),
      app.editingPrefab
        ? h("button", {
            class: "btn",
            text: "Return to village",
            on: { click: () => void app.open(app.prefabReturnFile) },
          })
        : null,
      h(
        "div",
        { class: "cards" },
        ...[...app.prefabs.values()].map((p) =>
          h(
            "button",
            {
              class: "card",
              title: `Place ${p.name}: click, then click ground. Double-click to edit its definition.`,
              on: {
                click: () => {
                  placing = p;
                  for (const b of app.brushes) b.setActive(false);
                  app.transform?.setMode("select");
                  canvas.style.cursor = "crosshair";
                },
              },
            },
            h("img", {
              attrs: { src: `/assets/models/prefabs/${p.key}.png`, alt: p.name },
              style: "width:96px;height:96px;object-fit:contain",
            }),
            h("span", { text: p.name }),
          ),
        ),
      ),
    );
  }
  toolbar.addGroup(button("Prefabs", "Open prefab assets", () => tabs.show("prefabs")));
  app.onRefresh((c) => {
    if (!c || c.kind === "load") draw();
    if (c?.kind === "saved" && app.editingPrefab) {
      const p = app.prefabs.get(app.editingPrefab);
      if (p)
        void thumbnail(p)
          .then(draw)
          .catch((e) => toast(String(e), "warn"));
    }
  });
  // Generate absent thumbnails once; never re-render every time selection changes.
  void (async () => {
    for (const p of app.prefabs.values()) {
      const res = await fetch(`/assets/models/prefabs/${p.key}.png`, { method: "HEAD" });
      if (!res.ok || !res.headers.get("content-type")?.startsWith("image/png")) await thumbnail(p);
    }
    draw();
  })().catch((e) => toast(String(e), "warn"));
}
