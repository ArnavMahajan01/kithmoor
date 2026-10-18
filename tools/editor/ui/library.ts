// The asset browser (spec 220i): every model in the catalog as a card with a thumbnail, by category, with a search,
// favourites and recently used. Drag a card into the view to place it (the wheel turns it, R by 90°); Shift+click a
// card to paint copies with clicks until Esc. A card's details show its source and licence, and can rebuild it from
// its script (every copy in the view updates), open its .blend, or select every place it is used.
import { serializeCatalog, type CatalogEntry, type ModelCategory } from "@game/map/catalog";
import type { LayoutItem } from "@game/map/layout";
import { openWithSystem, readText, runCommand, writeFile } from "../api";
import type { EditorApp } from "../app";
import { freshId, takenIds } from "../state/clipboard";
import { Placer } from "../viewport/placer";
import { ThumbnailRenderer } from "../viewport/thumbnails";
import type { BottomTabs } from "./bottom-tabs";
import { fill, h, toast } from "./dom";
import { prefs } from "./prefs";

const FILTERS: readonly { id: string; label: string; categories?: readonly ModelCategory[] }[] = [
  { id: "all", label: "All" },
  { id: "favourites", label: "★ Favourites" },
  { id: "recent", label: "Recent" },
  { id: "buildings", label: "Buildings", categories: ["building", "building-piece"] },
  { id: "trees", label: "Trees", categories: ["tree"] },
  { id: "plants", label: "Plants", categories: ["plant"] },
  { id: "rocks", label: "Rocks", categories: ["rock"] },
  { id: "props", label: "Props", categories: ["prop"] },
  { id: "objects", label: "Objects", categories: ["object"] },
  { id: "water", label: "Water & paths", categories: ["water", "path-piece"] },
  { id: "land", label: "Land", categories: ["land"] },
];

const list = (key: string): string[] => {
  try {
    const v = JSON.parse(prefs.get(key, "[]")) as unknown;
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
};

export interface Library {
  readonly placer: Placer;
  /** Draws and saves a model's thumbnail (after an import or a rebuild). */
  readonly makeThumb: (key: string) => Promise<void>;
}

export function setupLibrary(app: EditorApp, tabs: BottomTabs): Library {
  const panel = tabs.add("library", "Library");
  tabs.show("library");
  let filter = prefs.get("library-filter", "all");
  let search = "";
  let selected: string | null = null;
  const stamps = new Map<string, number>();
  const thumbs = new ThumbnailRenderer();
  let making = false;

  const placer = new Placer(app.viewport, {
    catalog: () => app.catalog,
    snapStep: () => (app.transform?.settings.snap ? (app.transform.settings.grid ?? 0) : 0),
    place: (model, position, yaw) => {
      const id = freshId(model, takenIds(app.store.layout));
      const item: LayoutItem = {
        id,
        model,
        position,
        yaw,
        pitch: 0,
        roll: 0,
        scale: [1, 1, 1],
        hidden: false,
        locked: false,
        castShadow: true,
        followGround: true,
      };
      app.edit(`Place ${app.catalog.get(model)?.name ?? model}`, { items: [item] });
      app.select([id], "replace");
      const recent = [model, ...list("recent").filter((k) => k !== model)].slice(0, 16);
      prefs.set("recent", JSON.stringify(recent));
      return id;
    },
    onEnd: () => draw(),
  });

  const searchBox = h("input", {
    class: "search",
    attrs: { type: "search", placeholder: "Search models…" },
  });
  searchBox.addEventListener("input", () => {
    search = searchBox.value.trim().toLowerCase();
    draw();
  });
  searchBox.addEventListener("keydown", (e) => e.stopPropagation());
  const chips = h("div", { style: "display:flex;flex-wrap:wrap;gap:4px" });
  const grid = h("div", { class: "cards" });
  const details = h("div", {
    style: "width:260px;flex:none;border-left:1px solid var(--ed-line);overflow:auto",
  });
  fill(
    panel,
    h(
      "div",
      { style: "display:flex;height:100%" },
      h(
        "div",
        { style: "flex:1;min-width:0;display:flex;flex-direction:column" },
        h(
          "div",
          { style: "display:flex;gap:6px;align-items:center;padding:6px 8px;flex-wrap:wrap" },
          chips,
          h("div", { style: "flex:1;min-width:140px" }, searchBox),
        ),
        h("div", { style: "flex:1;overflow:auto" }, grid),
      ),
      details,
    ),
  );

  function visible(): CatalogEntry[] {
    const all = [...app.catalog.values()];
    const f = FILTERS.find((x) => x.id === filter) ?? FILTERS[0]!;
    let out =
      f.id === "favourites"
        ? all.filter((e) => list("favourites").includes(e.key))
        : f.id === "recent"
          ? list("recent").flatMap((k) => (app.catalog.has(k) ? [app.catalog.get(k)!] : []))
          : f.categories
            ? all.filter((e) => f.categories!.includes(e.category))
            : all;
    if (search)
      out = out.filter((e) =>
        `${e.name} ${e.key} ${e.tags.join(" ")}`.toLowerCase().includes(search),
      );
    if (f.id !== "recent") out.sort((a, b) => a.name.localeCompare(b.name));
    return out;
  }

  function thumbUrl(entry: CatalogEntry): string | null {
    return entry.thumbnail
      ? `/assets/models/${entry.thumbnail}?v=${stamps.get(entry.key) ?? 0}`
      : null;
  }

  function startDrag(entry: CatalogEntry, down: PointerEvent): void {
    const canvas = app.viewport.engine.getRenderingCanvas()!;
    let started = false;
    const over = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return e.clientX >= r.left &&
        e.clientX <= r.right &&
        e.clientY >= r.top &&
        e.clientY <= r.bottom
        ? { x: e.clientX - r.left, y: e.clientY - r.top }
        : null;
    };
    const move = (e: PointerEvent) => {
      if (!started) {
        if (Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) < 5) return;
        started = true;
        void placer.begin(entry.key);
      }
      const at = over(e);
      if (at) placer.moveTo(at.x, at.y);
      else placer.hide();
    };
    const up = (e: PointerEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      if (!started) return;
      const at = over(e);
      if (at) {
        placer.moveTo(at.x, at.y);
        placer.drop(true);
      } else placer.cancel();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  function card(entry: CatalogEntry): HTMLElement {
    const url = thumbUrl(entry);
    const [w, , d] = entry.bounds.max.map((v, i) => v - entry.bounds.min[i]!);
    const el = h(
      "div",
      {
        class: "card",
        title: `${entry.name} · ${entry.key}\n${w!.toFixed(1)} × ${d!.toFixed(1)} m, ${entry.triangles.toLocaleString()} triangles\nDrag into the view to place; Shift+click to paint copies`,
        style: selected === entry.key ? "border-color:var(--ed-accent)" : "",
        on: {
          pointerdown: (e) => {
            if (e.button === 0 && !e.shiftKey) startDrag(entry, e);
          },
          click: (e) => {
            selected = entry.key;
            if (e.shiftKey) {
              void placer.begin(entry.key, true);
              toast(`Painting ${entry.name}: click in the view to place copies, Esc to stop`);
            }
            draw();
          },
        },
      },
      url
        ? h("img", { attrs: { src: url, alt: "", draggable: "false" } })
        : h("div", { class: "noimg", text: "…" }),
      h("div", { class: "label", text: entry.name }),
    );
    return el;
  }

  async function rebuild(entry: CatalogEntry): Promise<void> {
    if (entry.source.kind !== "script") return;
    const log = h("pre", { class: "log", text: "" });
    fill(
      details,
      h(
        "div",
        { class: "fields" },
        h("div", { class: "section-title", text: `Rebuilding ${entry.name}…` }),
        log,
      ),
    );
    const code = await runCommand("art:build", [entry.key], (text) => {
      log.textContent += text;
      log.scrollTop = log.scrollHeight;
    });
    if (code !== 0) return toast(`Rebuilding ${entry.key} failed: see the log`, "bad", 8000);
    await app.loadCatalog();
    await app.viewport.reloadModel(entry.key);
    stamps.set(entry.key, Date.now());
    await makeThumb(entry.key, true);
    toast(`Rebuilt ${entry.name}: every copy updated`);
    draw();
  }

  function detailPane(): HTMLElement {
    const entry = selected ? app.catalog.get(selected) : undefined;
    if (!entry)
      return h("div", {
        class: "empty",
        text: "Click a card for its details. Drag it into the view to place it.",
      });
    const uses = app.store.layout.items.filter((i) => i.model === entry.key).length;
    const favourite = list("favourites").includes(entry.key);
    const source =
      entry.source.kind === "script"
        ? `script ${entry.source.script}`
        : entry.source.kind === "pack"
          ? `pack ${entry.source.pack}: ${entry.source.file}`
          : `imported: ${entry.source.original}`;
    const blend =
      entry.source.kind === "script"
        ? `assets/models/.build/${entry.key}/${entry.key}.blend`
        : null;
    const [w, hgt, d] = entry.bounds.max.map((v, i) => v - entry.bounds.min[i]!);
    return h(
      "div",
      { class: "fields" },
      h("div", { class: "section-title", text: entry.name }),
      h("div", { class: "empty", style: "padding:0", text: `${entry.key} · ${entry.category}` }),
      h("div", { text: `${w!.toFixed(1)} × ${d!.toFixed(1)} m, ${hgt!.toFixed(1)} m tall` }),
      h("div", { text: `${entry.triangles.toLocaleString()} triangles` }),
      h("div", { class: "empty", style: "padding:0", text: source }),
      h("div", {
        class: "empty",
        style: "padding:0",
        text: `${entry.licence} · credit: ${entry.credit}`,
      }),
      h("div", { text: `Used ${uses} time${uses === 1 ? "" : "s"} in this layout` }),
      h(
        "div",
        { style: "display:flex;flex-wrap:wrap;gap:4px" },
        h("button", {
          class: "btn",
          text: favourite ? "★ Favourite" : "☆ Favourite",
          on: {
            click: () => {
              const now = list("favourites").filter((k) => k !== entry.key);
              prefs.set("favourites", JSON.stringify(favourite ? now : [...now, entry.key]));
              draw();
            },
          },
        }),
        h("button", {
          class: "btn",
          text: "Paint copies",
          title: "Click in the view to place copies, Esc to stop (or Shift+click the card)",
          on: { click: () => void placer.begin(entry.key, true) },
        }),
        h("button", {
          class: "btn",
          text: "Select all uses",
          on: {
            click: () =>
              app.select(
                app.store.layout.items.filter((i) => i.model === entry.key).map((i) => i.id),
                "replace",
              ),
          },
        }),
        entry.source.kind === "script"
          ? h("button", {
              class: "btn primary",
              text: "Rebuild",
              title: `npm run art:build -- ${entry.key}`,
              on: { click: () => void rebuild(entry) },
            })
          : null,
        blend
          ? h("button", {
              class: "btn",
              text: "Open in Blender",
              on: {
                click: () =>
                  void openWithSystem(blend).catch(() =>
                    toast("No .blend yet: press Rebuild first (it makes one)", "warn"),
                  ),
              },
            })
          : null,
        h("button", {
          class: "btn",
          text: "New thumbnail",
          on: { click: () => void makeThumb(entry.key, true).then(draw) },
        }),
      ),
    );
  }

  /** Renders and saves a model's thumbnail, and records it in the catalog. */
  async function makeThumb(key: string, force = false): Promise<void> {
    const entry = app.catalog.get(key);
    if (!entry || (entry.thumbnail && !force)) return;
    const blob = await thumbs.render(entry, stamps.get(key) ?? 0);
    const path = `thumbs/${key}.png`;
    await writeFile(`assets/models/${path}`, blob);
    stamps.set(key, Date.now());
    if (!entry.thumbnail) await setThumbnails([[key, path]]);
  }

  /** Writes thumbnail paths into the catalog file (read fresh, so a build in between isn't lost). */
  async function setThumbnails(pairs: readonly [string, string][]): Promise<void> {
    const text = await readText("assets/models/catalog.json");
    if (!text) return;
    const catalog = JSON.parse(text) as { version: 1; models: CatalogEntry[] };
    const byKey = new Map(pairs);
    catalog.models = catalog.models.map((m) =>
      byKey.has(m.key) ? { ...m, thumbnail: byKey.get(m.key)! } : m,
    );
    await writeFile("assets/models/catalog.json", serializeCatalog(catalog));
    await app.loadCatalog();
  }

  /** Makes every missing thumbnail, one after another, in the background. */
  async function makeMissing(): Promise<void> {
    if (making) return;
    making = true;
    const missing = [...app.catalog.values()].filter((e) => !e.thumbnail);
    const done: [string, string][] = [];
    for (const entry of missing) {
      try {
        const blob = await thumbs.render(entry);
        const path = `thumbs/${entry.key}.png`;
        await writeFile(`assets/models/${path}`, blob);
        done.push([entry.key, path]);
        if (done.length % 8 === 0) {
          await setThumbnails(done.splice(0));
          draw();
        }
      } catch (error) {
        toast(
          `Thumbnail for ${entry.key} failed: ${error instanceof Error ? error.message : String(error)}`,
          "warn",
        );
      }
    }
    if (done.length > 0) await setThumbnails(done);
    making = false;
    draw();
  }

  function draw(): void {
    fill(
      chips,
      ...FILTERS.map((f) =>
        h("button", {
          class: `tab ${filter === f.id ? "on" : ""}`,
          text: f.label,
          on: {
            click: () => {
              filter = f.id;
              prefs.set("library-filter", f.id);
              draw();
            },
          },
        }),
      ),
    );
    const entries = visible();
    fill(
      grid,
      ...(entries.length > 0
        ? entries.map(card)
        : [h("div", { class: "empty", text: "No models here." })]),
    );
    fill(details, detailPane());
    tabs.label("library", `Library (${app.catalog.size})`);
  }

  app.onRefresh((change) => {
    if (change === null || change.kind === "load") void makeMissing();
    if (!change || change.layoutChanged) draw();
  });
  app.onCatalogChange(() => draw());
  return { placer, makeThumb: (key) => makeThumb(key, true).then(draw) };
}
