// The inspector (spec 220f): the selection's properties as fields. One item: its name, model (swap it for another and
// it keeps its place and turn), position, turn, scale, group and flags. Several items: the fields they share, and a
// typed value goes to all of them. One marker: its location or object (from src/content), number, position, facing,
// and for zones and blockers their size. Every edit is one undoable command.
import { starterLocations } from "@content/locations";
import { starterObjects } from "@content/objects";
import {
  SCATTER_STRIDE,
  type LayoutItem,
  type LayoutMarker,
  type LayoutPath,
  type LayoutScatter,
  type LayoutWater,
  type Vec3,
} from "@game/map/layout";
import type { EditorApp } from "../app";
import { itemLabel, omit, shared } from "../state/selectors";
import { fill, h } from "./dom";
import {
  checkInput,
  choiceInput,
  compassInput,
  field,
  numberInput,
  textInput,
  tripleInput,
  type Choice,
} from "./fields";

const namePart = (id: string) => id.slice(id.indexOf(":") + 1);
const LOCATIONS: readonly Choice[] = starterLocations.map((l) => ({
  value: namePart(l.id),
  label: `${l.name} (${namePart(l.id)})`,
}));
const OBJECTS: readonly Choice[] = starterObjects.map((o) => ({
  value: namePart(o.id),
  label: `${o.name} (${namePart(o.id)})`,
}));

const withAxis = (v: Vec3, axis: 0 | 1 | 2, value: number): Vec3 =>
  v.map((n, i) => (i === axis ? value : n)) as unknown as Vec3;

export function setupInspector(host: HTMLElement, app: EditorApp): void {
  app.onRefresh((change) => {
    // Typing in a field and a refresh that only moved the selection elsewhere shouldn't fight: redraw on any change.
    if (change && !change.layoutChanged && !change.selectionChanged) return;
    draw();
  });

  function editItems(
    label: string,
    ids: readonly string[],
    fn: (item: LayoutItem) => LayoutItem,
  ): void {
    const items = app.store.layout.items.filter((i) => ids.includes(i.id));
    app.edit(label, { items: items.map(fn) });
  }

  function draw(): void {
    const { layout, selection } = app.store;
    const picked = new Set(selection);
    const items = layout.items.filter((i) => picked.has(i.id));
    const markers = layout.markers.filter((m) => picked.has(m.id));
    const paths = layout.paths.filter((p) => picked.has(p.id));
    const water = layout.water.filter((w) => picked.has(w.id));
    const scatter = layout.scatter.filter((s) => picked.has(s.id));
    if (items.length === 0 && markers.length === 0 && paths.length + water.length === 1) {
      fill(host, featureFields(paths[0] ?? water[0]!));
      return;
    }
    if (items.length + markers.length + paths.length + water.length === 0 && scatter.length === 1) {
      fill(host, scatterFields(scatter[0]!));
      return;
    }
    if (items.length === 0 && markers.length === 0) {
      fill(
        host,
        h("div", {
          class: "empty",
          text: "Nothing selected. Click something in the view or the outliner.",
        }),
      );
      return;
    }
    if (items.length > 0 && markers.length > 0) {
      fill(
        host,
        h("div", {
          class: "empty",
          text: `${items.length} items and ${markers.length} markers selected.`,
        }),
      );
      return;
    }
    if (markers.length === 1) return fill(host, markerFields(markers[0]!));
    if (markers.length > 1) {
      fill(host, h("div", { class: "empty", text: `${markers.length} markers selected.` }));
      return;
    }
    fill(host, itemFields(items));
  }

  function itemFields(items: readonly LayoutItem[]): HTMLElement {
    const ids = items.map((i) => i.id);
    const one = items.length === 1 ? items[0]! : null;
    const catalog = app.catalog;
    const models: Choice[] = [...catalog.values()]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((m) => ({ value: m.key, label: m.name, group: m.category }));
    const groups: Choice[] = [
      { value: "-", label: "(no group)" },
      ...app.store.layout.groups.map((g) => ({ value: g.id, label: g.name })),
    ];
    const pos = [0, 1, 2].map((a) => shared(items.map((i) => i.position[a]!)));
    const scale = [0, 1, 2].map((a) => shared(items.map((i) => i.scale[a]!)));
    const title = one ? itemLabel(one, catalog) : `${items.length} items`;
    const model = shared(items.map((i) => i.model));
    return h(
      "div",
      { class: "fields" },
      h("div", { class: "section-title", text: one ? `${title} · ${one.id}` : title }),
      one
        ? field(
            "Name",
            textInput(
              one.name,
              (v) => editItems("Rename", ids, (i) => (v ? { ...i, name: v } : omit(i, "name"))),
              catalog.get(one.model)?.name ?? "",
            ),
          )
        : null,
      field(
        "Model",
        choiceInput(model, models, (v) =>
          editItems(
            items.length === 1 ? "Swap model" : `Swap ${items.length} models`,
            ids,
            (i) => ({ ...i, model: v }),
          ),
        ),
      ),
      h("div", { class: "section-title", text: "Where" }),
      field(
        "Position",
        tripleInput(
          pos,
          (axis, v) =>
            editItems("Move", ids, (i) => ({ ...i, position: withAxis(i.position, axis, v) })),
          {
            titles: ["east (m)", "up (m)", "north (m)"],
          },
        ),
      ),
      field(
        "Yaw",
        numberInput(
          shared(items.map((i) => i.yaw)),
          (v) => editItems("Turn", ids, (i) => ({ ...i, yaw: ((v % 360) + 360) % 360 })),
          {
            step: 15,
            title: "Compass degrees, clockwise from above",
          },
        ),
      ),
      field(
        "Pitch",
        numberInput(
          shared(items.map((i) => i.pitch)),
          (v) => editItems("Tilt", ids, (i) => ({ ...i, pitch: v })),
          {
            step: 5,
            title: "Tip forward / back (degrees)",
          },
        ),
      ),
      field(
        "Roll",
        numberInput(
          shared(items.map((i) => i.roll)),
          (v) => editItems("Tilt", ids, (i) => ({ ...i, roll: v })),
          {
            step: 5,
            title: "Lean left / right (degrees)",
          },
        ),
      ),
      field(
        "Scale",
        tripleInput(
          scale,
          (axis, v) =>
            editItems("Scale", ids, (i) => ({ ...i, scale: withAxis(i.scale, axis, v) })),
          {
            step: 0.05,
            titles: ["east–west", "up", "north–south"],
          },
        ),
      ),
      field(
        "Size",
        numberInput(
          items.every((i) => i.scale[0] === i.scale[1] && i.scale[1] === i.scale[2])
            ? shared(items.map((i) => i.scale[0]))
            : undefined,
          (v) => editItems("Scale", ids, (i) => ({ ...i, scale: [v, v, v] })),
          { step: 0.05, min: 0.01, title: "Uniform scale" },
        ),
      ),
      h("div", { class: "section-title", text: "More" }),
      field(
        "Group",
        choiceInput(shared(items.map((i) => i.group ?? "-")), groups, (v) =>
          editItems("Change group", ids, (i) =>
            v === "-" ? omit(i, "group") : { ...i, group: v },
          ),
        ),
      ),
      field(
        "Casts shadow",
        checkInput(shared(items.map((i) => i.castShadow)), (v) =>
          editItems("Shadow", ids, (i) => ({ ...i, castShadow: v })),
        ),
      ),
      field(
        "Hidden in game",
        checkInput(shared(items.map((i) => i.hidden)), (v) =>
          editItems("Hide in game", ids, (i) => ({ ...i, hidden: v })),
        ),
      ),
      field(
        "Locked",
        checkInput(shared(items.map((i) => i.locked)), (v) =>
          editItems(v ? "Lock" : "Unlock", ids, (i) => ({ ...i, locked: v })),
        ),
      ),
      one && catalog.get(one.model)
        ? h("div", {
            class: "empty",
            text: `${catalog.get(one.model)!.triangles.toLocaleString()} triangles · ${catalog.get(one.model)!.licence} · ${catalog.get(one.model)!.credit}`,
          })
        : null,
    );
  }

  /** A scatter layer: its name, and its models with how many copies each has (a model can be taken out). */
  function scatterFields(layer: LayoutScatter): HTMLElement {
    const counts = layer.models.map(() => 0);
    for (let o = 0; o < layer.instances.length; o += SCATTER_STRIDE)
      counts[layer.instances[o]!] = (counts[layer.instances[o]!] ?? 0) + 1;
    /** The layer without one model and its copies (the later models' indexes move down one). */
    const withoutModel = (m: number): LayoutScatter => {
      const kept: number[] = [];
      const a = layer.instances;
      for (let o = 0; o < a.length; o += SCATTER_STRIDE) {
        const index = a[o]!;
        if (index === m) continue;
        kept.push(index > m ? index - 1 : index, ...a.slice(o + 1, o + SCATTER_STRIDE));
      }
      return { ...layer, models: layer.models.filter((_, i) => i !== m), instances: kept };
    };
    return h(
      "div",
      { class: "fields" },
      h("div", { class: "section-title", text: `scatter · ${layer.id}` }),
      field(
        "Name",
        textInput(layer.name, (v) =>
          app.edit("Rename scatter layer", { scatter: [{ ...layer, name: v || layer.name }] }),
        ),
      ),
      h("div", {
        class: "muted",
        text: `${(layer.instances.length / SCATTER_STRIDE).toLocaleString()} copies. Paint, erase or bake them with the Scatter brush (T).`,
      }),
      h("div", { class: "section-title", text: "Models" }),
      ...layer.models.map((model, m) =>
        h(
          "div",
          { style: "display:flex;justify-content:space-between;align-items:center;gap:4px" },
          h("span", { text: app.catalog.get(model)?.name ?? model }),
          h("span", { class: "muted", text: counts[m]!.toLocaleString() }),
          h("button", {
            class: "icon-btn",
            text: "×",
            title:
              layer.models.length > 1
                ? "Take this model and its copies out of the layer"
                : "A layer needs a model: delete the layer instead",
            on: {
              click: () => {
                if (layer.models.length > 1)
                  app.edit("Remove a scatter model", { scatter: [withoutModel(m)] });
              },
            },
          }),
        ),
      ),
    );
  }

  /** A path's or water's fields, and its points (each can be removed, or a point added after it). */
  function featureFields(f: LayoutPath | LayoutWater): HTMLElement {
    const isPath = "style" in f;
    const put = (label: string, next: LayoutPath | LayoutWater) =>
      app.edit(label, "style" in next ? { paths: [next] } : { water: [next] });
    const none: Choice = { value: "-", label: "(none)" };
    const rows: (HTMLElement | null)[] = [
      h("div", { class: "section-title", text: `${isPath ? "path" : f.kind} · ${f.id}` }),
    ];
    if (isPath) {
      const p = f;
      rows.push(
        field(
          "Style",
          choiceInput(
            p.style,
            [
              { value: "dirt", label: "Dirt" },
              { value: "cobbles", label: "Cobbles" },
              { value: "stones", label: "Stepping stones" },
            ],
            (v) => put("Path style", { ...p, style: v as LayoutPath["style"] }),
          ),
        ),
        field(
          "Width",
          numberInput(p.width, (v) => put("Path width", { ...p, width: Math.max(0.5, v) }), {
            step: 0.25,
            min: 0.5,
          }),
        ),
        field(
          "From",
          choiceInput(p.from ?? "-", [none, ...LOCATIONS], (v) =>
            put("Path ends", v === "-" ? omit(p, "from") : { ...p, from: v }),
          ),
        ),
        field(
          "To",
          choiceInput(p.to ?? "-", [none, ...LOCATIONS], (v) =>
            put("Path ends", v === "-" ? omit(p, "to") : { ...p, to: v }),
          ),
        ),
      );
    } else {
      const w = f;
      if (w.kind === "river")
        rows.push(
          field(
            "Width",
            numberInput(
              w.width ?? 4,
              (v) => put("River width", { ...w, width: Math.max(0.5, v) }),
              { step: 0.5 },
            ),
          ),
        );
      rows.push(
        field(
          "Depth",
          numberInput(w.depth, (v) => put("Water depth", { ...w, depth: Math.max(0.1, v) }), {
            step: 0.1,
          }),
        ),
        field(
          "Level",
          numberInput(w.level, (v) => put("Water level", { ...w, level: v }), {
            step: 0.05,
            title: "The water surface's height",
          }),
        ),
      );
    }
    rows.push(h("div", { class: "section-title", text: `Points (${f.points.length})` }));
    const min = !isPath && f.kind === "pond" ? 3 : 2;
    f.points.forEach(([x, z], i) => {
      const at = (axis: 0 | 1, v: number) =>
        put("Move a point", {
          ...f,
          points: f.points.map((q, k) => (k === i ? (axis === 0 ? [v, q[1]] : [q[0], v]) : q)),
        });
      const next = f.points[i + 1];
      rows.push(
        h(
          "div",
          {
            style:
              "display:grid;grid-template-columns:1fr 1fr auto auto;gap:4px;align-items:center",
          },
          numberInput(x, (v) => at(0, v), { step: 0.5, title: "east (m)" }),
          numberInput(z, (v) => at(1, v), { step: 0.5, title: "north (m)" }),
          h("button", {
            class: "icon-btn",
            text: "+",
            title: "Add a point after this one",
            on: {
              click: () => {
                const mid: [number, number] = next
                  ? [(x + next[0]) / 2, (z + next[1]) / 2]
                  : [x + 2, z];
                put("Add a point", {
                  ...f,
                  points: [
                    ...f.points.slice(0, i + 1),
                    mid,
                    ...f.points.slice(i + 1),
                  ] as typeof f.points,
                });
              },
            },
          }),
          h("button", {
            class: "icon-btn",
            text: "×",
            title: f.points.length > min ? "Remove this point" : `Needs at least ${min} points`,
            on: {
              click: () => {
                if (f.points.length > min)
                  put("Remove a point", {
                    ...f,
                    points: f.points.filter((_, k) => k !== i),
                  });
              },
            },
          }),
        ),
      );
    });
    rows.push(
      h("div", {
        class: "empty",
        style: "padding:0",
        text: "Drag the gold handles in the view to move points.",
      }),
    );
    return h("div", { class: "fields" }, ...rows);
  }

  function markerFields(m: LayoutMarker): HTMLElement {
    const edit = (label: string, next: LayoutMarker) => app.edit(label, { markers: [next] });
    const rows: (HTMLElement | null)[] = [
      h("div", { class: "section-title", text: `${m.kind} marker · ${m.id}` }),
    ];
    if ("location" in m)
      rows.push(
        field(
          "Location",
          choiceInput(m.location, LOCATIONS, (v) => edit("Change location", { ...m, location: v })),
        ),
      );
    if (m.kind === "point")
      rows.push(
        field(
          "Object",
          choiceInput(m.object, OBJECTS, (v) => edit("Change object", { ...m, object: v })),
        ),
      );
    if (m.kind === "spawn" || m.kind === "block")
      rows.push(
        field(
          "Name",
          textInput(m.name, (v) => v && edit("Rename", { ...m, name: v })),
        ),
      );
    if (m.kind === "anchor" || m.kind === "slot")
      rows.push(
        field(
          "Number",
          numberInput(
            m.index,
            (v) => edit("Renumber", { ...m, index: Math.max(1, Math.round(v)) }),
            { step: 1, min: 1 },
          ),
        ),
      );
    rows.push(
      field(
        "Position",
        tripleInput(
          m.position,
          (axis, v) => edit("Move", { ...m, position: withAxis(m.position, axis, v) }),
          {
            titles: ["east (m)", "up (m)", "north (m)"],
          },
        ),
      ),
    );
    if (m.kind === "zone" || m.kind === "block") {
      rows.push(
        field(
          "Size",
          tripleInput(
            m.size,
            (axis, v) => edit("Resize", { ...m, size: withAxis(m.size, axis, Math.max(0.1, v)) }),
            {
              titles: ["east–west (m)", "height (m)", "north–south (m)"],
            },
          ),
        ),
        field(
          "Yaw",
          numberInput(m.yaw, (v) => edit("Turn", { ...m, yaw: ((v % 360) + 360) % 360 }), {
            step: 15,
          }),
        ),
      );
    }
    if (m.kind === "spawn" || m.kind === "anchor" || m.kind === "point" || m.kind === "door")
      rows.push(
        field(
          "Facing",
          compassInput(m.facing, (v) => edit("Face", { ...m, facing: v })),
        ),
      );
    return h("div", { class: "fields" }, ...rows);
  }
}
