// The Scatter tools (spec 220m): T switches the brush on. A panel over the view picks the layer to paint (or starts a
// new one with the first stroke), the models to paint with (trees, rocks, plants and props from the catalog), the tool
// (paint, erase, bake into items), and the brush's size, density, size range, spacing, keep-away and clumping. Absorb
// turns the selected items into copies in the layer.
import type { CatalogEntry } from "@game/map/catalog";
import type { LayoutScatter } from "@game/map/layout";
import type { Brush, EditorApp } from "../app";
import { freshId, takenIds } from "../state/clipboard";
import { absorb, bake, blockedBy, copyCount, heightFor, type ScatterTool } from "../state/scatter";
import { ScatterBrush } from "../viewport/scatter-brush";
import { fill, h, toast } from "./dom";
import { field, slider, textInput } from "./fields";
import { button, type Toolbar } from "./toolbar";

const TOOLS: readonly { id: ScatterTool; label: string; title: string }[] = [
  { id: "paint", label: "Paint", title: "Add copies, filling towards the density" },
  { id: "erase", label: "Erase", title: "Take copies out" },
  { id: "bake", label: "Bake", title: "Turn the copies under the brush into ordinary items" },
];

/** The catalog models worth scattering, by category. */
const SCATTER_CATEGORIES: readonly CatalogEntry["category"][] = ["plant", "tree", "rock", "prop"];

export function setupScatterPanel(app: EditorApp, toolbar: Toolbar): ScatterBrush {
  /** The layer being painted (its id), and the models chosen to paint with. */
  let current: string | null = null;
  let chosen: string[] = [];
  let filter = "";

  /** The layer to paint: the current one with any chosen model added, or a new one (put in by the stroke's command). */
  function workingLayer(): LayoutScatter | null {
    const existing = app.store.layout.scatter.find((l) => l.id === current);
    if (chosen.length === 0 && brush.settings.tool === "paint") {
      toast("Pick one or more models to paint with first", "warn");
      return null;
    }
    if (!existing) {
      if (brush.settings.tool !== "paint") {
        toast("Pick a layer first", "warn");
        return null;
      }
      const id = freshId("scatter", takenIds(app.store.layout));
      current = id;
      return { id, name: displayName(chosen), models: [...chosen], instances: [] };
    }
    const missing = chosen.filter((m) => !existing.models.includes(m));
    return missing.length === 0
      ? existing
      : { ...existing, models: [...existing.models, ...missing] };
  }

  const brush = new ScatterBrush(app.viewport, {
    layer: workingLayer,
    painting: () => {
      const layer = app.store.layout.scatter.find((l) => l.id === current);
      const models = layer
        ? [...layer.models, ...chosen.filter((m) => !layer.models.includes(m))]
        : chosen;
      return chosen.map((m) => models.indexOf(m)).filter((i) => i >= 0);
    },
    world: (settings) => ({
      heightAt: heightFor(app.store.layout, app.store.ground),
      blocked: blockedBy(app.store.layout, app.catalog, settings.keepAway),
    }),
    taken: () => takenIds(app.store.layout),
    bake: (layer, x, z, r, taken) => bake(layer, x, z, r, taken, app.catalog),
    preview: (layer, items) => app.viewport.previewScatter(layer, items),
    commit: (label, layer, items) => {
      app.edit(label, { scatter: [layer], items });
      draw();
    },
  });

  const entry: Brush = {
    get active() {
      return brush.active;
    },
    setActive: (on) => {
      brush.setActive(on);
      draw();
      toolbar.update();
    },
    resize: (by) => {
      brush.settings = {
        ...brush.settings,
        size: Math.max(0.5, Math.min(30, brush.settings.size * by)),
      };
      draw();
    },
  };
  app.brushes.push(entry);
  const toggle = () => app.toggleBrush(entry);
  app.shortcuts.add({
    id: "scatter",
    keys: ["T"],
    label: "Scatter brush on or off",
    group: "Scatter",
    run: toggle,
  });
  toolbar.addGroup(
    button("Scatter", "Paint trees, rocks, flowers and grass (T)", toggle, {
      on: () => brush.active,
    }),
  );

  const panel = h("div", {
    style:
      "position:absolute;top:10px;left:10px;width:250px;max-height:calc(100% - 20px);overflow:auto;user-select:none;background:rgba(27,33,43,0.94);border:1px solid var(--ed-line);border-radius:8px;padding:8px;display:none",
  });
  document.getElementById("centre")!.append(panel);

  function choose(key: string): void {
    chosen = chosen.includes(key) ? chosen.filter((k) => k !== key) : [...chosen, key];
    void app.viewport.loadModels(chosen);
    draw();
  }

  function absorbSelected(): void {
    const layer = app.store.layout.scatter.find((l) => l.id === current);
    if (!layer) return toast("Pick a layer first", "warn");
    const picked = new Set(app.store.selection);
    const items = app.store.layout.items.filter((i) => picked.has(i.id) && !i.locked);
    if (items.length === 0) return toast("Select the items to absorb first", "warn");
    const result = absorb(layer, items);
    if (result.absorbed.length > 0) {
      app.edit(`Absorb ${result.absorbed.length} into ${layer.name}`, {
        scatter: [result.layer],
        remove: result.absorbed,
      });
      app.select([], "replace");
    }
    if (result.skipped.length > 0)
      toast(
        `${result.skipped.length} left as items: tilted, hidden, unevenly scaled or grouped things can't be copies`,
        "warn",
        6000,
      );
  }

  function draw(): void {
    panel.style.display = brush.active ? "block" : "none";
    if (!brush.active) return;
    const s = brush.settings;
    const set = (patch: Partial<typeof s>) => (brush.settings = { ...brush.settings, ...patch });
    const layers = app.store.layout.scatter;
    const layer = layers.find((l) => l.id === current);
    const candidates = [...app.catalog.values()]
      .filter((e) => SCATTER_CATEGORIES.includes(e.category))
      .filter((e) => !filter || `${e.name} ${e.key}`.toLowerCase().includes(filter))
      .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
    fill(
      panel,
      h("div", { class: "section-title", text: "Scatter brush" }),
      h(
        "div",
        { style: "display:flex;flex-wrap:wrap;gap:3px;margin:4px 0" },
        h("button", {
          class: `btn ${layer ? "" : "on"}`,
          text: "New layer",
          title: "The next stroke starts a new layer with the chosen models",
          on: {
            click: () => {
              current = null;
              draw();
            },
          },
        }),
        ...layers.map((l) =>
          h("button", {
            class: `btn ${l.id === current ? "on" : ""}`,
            text: l.name,
            title: `${copyCount(l).toLocaleString()} copies of ${l.models.join(", ")}`,
            on: {
              click: () => {
                current = l.id;
                chosen = [...l.models];
                void app.viewport.loadModels(chosen);
                draw();
              },
            },
          }),
        ),
      ),
      layer
        ? field(
            "Name",
            textInput(layer.name, (v) =>
              app.edit("Rename scatter layer", { scatter: [{ ...layer, name: v || layer.name }] }),
            ),
          )
        : null,
      layer
        ? h("div", {
            class: "muted",
            style: "margin:2px 0 4px",
            text: `${copyCount(layer).toLocaleString()} copies`,
          })
        : null,
      h(
        "div",
        { style: "display:flex;flex-wrap:wrap;gap:3px;margin:4px 0" },
        ...TOOLS.map((t) =>
          h("button", {
            class: `btn ${s.tool === t.id ? "on" : ""}`,
            text: t.label,
            title: t.title,
            on: {
              click: () => {
                set({ tool: t.id });
                draw();
              },
            },
          }),
        ),
      ),
      slider("Size (m)", s.size, 0.5, 30, 0.5, (v) => set({ size: v })),
      s.tool === "paint"
        ? h(
            "div",
            {},
            slider("Density (per m²)", s.density, 0.02, 4, 0.02, (v) => set({ density: v })),
            slider("Smallest", s.scaleMin, 0.2, 3, 0.05, (v) => set({ scaleMin: v })),
            slider("Largest", s.scaleMax, 0.2, 3, 0.05, (v) => set({ scaleMax: v })),
            slider("Spacing (m)", s.spacing, 0.1, 6, 0.1, (v) => set({ spacing: v })),
            slider("Keep away (m)", s.keepAway, 0, 5, 0.1, (v) => set({ keepAway: v })),
            slider("Clumping", s.clumping, 0, 1, 0.05, (v) => set({ clumping: v })),
          )
        : null,
      h("div", {
        class: "section-title",
        style: "margin-top:8px",
        text: `Paint with (${chosen.length})`,
      }),
      textInput(filter, (v) => {
        filter = v.toLowerCase();
        draw();
      }),
      h(
        "div",
        {
          style:
            "display:flex;flex-wrap:wrap;gap:3px;margin-top:4px;max-height:132px;overflow:auto",
        },
        ...candidates.map((e) =>
          h("button", {
            class: `btn ${chosen.includes(e.key) ? "on" : ""}`,
            style: "padding:2px 6px",
            text: e.name.replace(/ \(Kenney\)$/, ""),
            title: `${e.key} · ${e.category}`,
            on: { click: () => choose(e.key) },
          }),
        ),
      ),
      h(
        "div",
        { style: "display:flex;gap:4px;margin-top:8px" },
        h("button", {
          class: "btn",
          text: "Absorb selected",
          title: "Turn the selected items into copies in this layer",
          on: { click: absorbSelected },
        }),
      ),
      h("div", {
        class: "empty",
        style: "padding:6px 0 0",
        text: "Hold the left button and drag. [ ] change the size. T turns the brush off.",
      }),
    );
  }
  app.onRefresh((change) => {
    if (change && !change.layoutChanged) return;
    if (current && !app.store.layout.scatter.some((l) => l.id === current)) current = null;
    draw();
  });
  return brush;
}

/** A new layer's name from its models: "Grass Large", "Grass Large and 2 more". */
function displayName(models: readonly string[]): string {
  const first = models[0]!.replace(/^kenney-/, "").replace(/-/g, " ");
  const name = first.charAt(0).toUpperCase() + first.slice(1);
  return models.length > 1 ? `${name} and ${models.length - 1} more` : name;
}
