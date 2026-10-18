// Importing a model (spec 220j): drop files anywhere on the editor, or use Import…. The files go to a staging folder;
// "Check" converts them with the chosen fixes and shows a preview, the size, the triangle count against the
// category's budget, and the materials (each can be renamed to one of our shared names). The form records where it
// came from and its licence; the import is refused unless the licence allows a commercial game and changes. On
// import the original is kept unmodified with SOURCE.md and its licence, and the model, the catalog entry and the
// credits row are written (server/import-model.ts).
import { MODEL_CATEGORIES, triangleBudget, type ModelCategory } from "@game/map/catalog";
import { runCommand, writeFile } from "../api";
import type { EditorApp } from "../app";
import { API_PREFIX } from "../server/file-api-paths";
import {
  ImportFormSchema,
  LICENCES,
  licenceProblem,
  type ImportFixes,
  type ImportForm,
} from "../server/import-rules";
import { ThumbnailRenderer } from "../viewport/thumbnails";
import { fill, h, toast } from "./dom";
import { checkInput, choiceInput, field, textInput } from "./fields";
import { button, type Toolbar } from "./toolbar";

const STAGING = "assets/third-party/.incoming";
const MODEL_EXTENSIONS = [".glb", ".gltf", ".fbx", ".obj", ".blend"];
/** The art kit's shared material names (STYLE.md), offered as renames. */
const SHARED = [
  "wood",
  "paint",
  "plaster",
  "stone",
  "roof",
  "thatch",
  "leaf",
  "bark",
  "grass",
  "flower",
  "foliage",
  "glass",
  "glow",
  "lamp",
  "metal",
  "cloth",
  "water",
  "ground",
];

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "model";

interface Inspection {
  readonly ok: boolean;
  readonly error?: string;
  readonly size?: [number, number, number];
  readonly triangles?: number;
  readonly materials?: string[];
  readonly warnings?: string[];
  readonly preview?: string;
}

function resultOf(output: string): Inspection {
  const line = output
    .split("\n")
    .reverse()
    .find((l) => l.startsWith("RESULT "));
  return line
    ? (JSON.parse(line.slice(7)) as Inspection)
    : { ok: false, error: "the import command reported nothing" };
}

export function setupImport(
  app: EditorApp,
  toolbar: Toolbar,
  makeThumb: (key: string) => Promise<void>,
): void {
  const thumbs = new ThumbnailRenderer();
  const picker = h("input", {
    attrs: {
      type: "file",
      multiple: "",
      accept: [...MODEL_EXTENSIONS, ".bin", ".png", ".jpg", ".jpeg"].join(","),
    },
    style: "display:none",
  });
  document.body.append(picker);
  picker.addEventListener("change", () => {
    if (picker.files?.length) void start([...picker.files]);
    picker.value = "";
  });
  toolbar.addGroup(
    button(
      "Import…",
      "Import a model file (.glb .gltf .fbx .obj .blend), or drop it on the editor",
      () => picker.click(),
    ),
  );
  window.addEventListener("dragover", (e) => {
    if (e.dataTransfer?.types.includes("Files")) e.preventDefault();
  });
  window.addEventListener("drop", (e) => {
    if (!e.dataTransfer?.files.length) return;
    e.preventDefault();
    void start([...e.dataTransfer.files]);
  });

  async function start(files: File[]): Promise<void> {
    const main = files.find((f) => MODEL_EXTENSIONS.some((x) => f.name.toLowerCase().endsWith(x)));
    if (!main) return toast("No model file among those (.glb .gltf .fbx .obj .blend)", "warn");
    const id = `imp-${Date.now().toString(36)}`;
    const dir = `${STAGING}/${id}`;
    toast(`Uploading ${files.length} file${files.length > 1 ? "s" : ""}…`);
    for (const f of files) await writeFile(`${dir}/${f.name}`, f);

    const fixes: ImportFixes = {
      scale: 1,
      standUp: false,
      turn: 0,
      baseOrigin: true,
      materials: {},
    };
    const today = new Date().toISOString().slice(0, 10);
    const form: ImportForm = {
      key: slug(main.name),
      name: main.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "),
      category: "prop",
      author: "",
      source: "",
      licence: "cc0",
      licenceText: "",
      pack: "",
      date: today,
      notes: "",
      walkable: false,
    };
    let inspection: Inspection | null = null;
    let busy = false;
    const host = document.getElementById("dialog")!;
    const log = h("pre", { class: "log", style: "max-height:120px;overflow:auto;display:none" });
    const close = () => {
      host.hidden = true;
      fill(host);
    };

    async function check(): Promise<void> {
      busy = true;
      draw();
      log.textContent = "";
      log.style.display = "block";
      await writeFile(`${dir}/request.json`, JSON.stringify({ main: main!.name, fixes }));
      let out = "";
      await runCommand("import:inspect", [id], (t) => {
        out += t;
        log.textContent += t;
      });
      inspection = resultOf(out);
      busy = false;
      if (inspection.ok) {
        log.style.display = "none";
        try {
          const blob = await thumbs.renderUrl(
            `${API_PREFIX}/file?path=${encodeURIComponent(inspection.preview!)}&v=${Date.now()}`,
          );
          previewUrl = URL.createObjectURL(blob);
        } catch {
          previewUrl = null;
        }
      }
      draw();
    }

    async function commit(): Promise<void> {
      const pack = form.pack || slug(form.author || "imported");
      const full = { ...form, pack };
      const valid = ImportFormSchema.safeParse(full);
      if (!valid.success)
        return toast(
          valid.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
          "bad",
          8000,
        );
      const refused = licenceProblem(full);
      if (refused) return toast(refused, "bad", 9000);
      busy = true;
      draw();
      await writeFile(
        `${dir}/request.json`,
        JSON.stringify({ main: main!.name, fixes, form: full }),
      );
      let out = "";
      await runCommand("import:commit", [id], (t) => (out += t));
      const done = resultOf(out);
      busy = false;
      if (!done.ok) {
        toast(`Not imported: ${done.error ?? "unknown error"}`, "bad", 10_000);
        return draw();
      }
      close();
      await app.loadCatalog();
      await makeThumb(full.key);
      toast(`Imported ${full.name}: it's in the library under ${full.category}`);
    }

    let previewUrl: string | null = null;
    function draw(): void {
      const budget = triangleBudget({ category: form.category, tags: [] });
      const ins = inspection;
      const materials = ins?.ok ? (ins.materials ?? []) : [];
      fill(
        host,
        h(
          "div",
          { class: "box", style: "width:min(720px,94vw)" },
          h("h2", { text: `Import ${main!.name}` }),
          h(
            "div",
            { style: "display:grid;grid-template-columns:1fr 200px;gap:12px" },
            h(
              "div",
              { class: "fields", style: "padding:0" },
              h("div", { class: "section-title", text: "1. Fix it" }),
              field(
                "Scale",
                choiceInput(
                  String(fixes.scale),
                  [
                    { value: "1", label: "× 1 (made in metres)" },
                    { value: "0.01", label: "× 0.01 (made in centimetres)" },
                    { value: "0.1", label: "× 0.1" },
                    { value: "10", label: "× 10" },
                    { value: "100", label: "× 100" },
                  ],
                  (v) => (fixes.scale = Number(v)),
                ),
              ),
              field(
                "Stand it up",
                checkInput(fixes.standUp, (v) => (fixes.standUp = v)),
              ),
              field(
                "Turn",
                choiceInput(
                  String(fixes.turn),
                  [0, 90, 180, 270].map((t) => ({
                    value: String(t),
                    label: `${t}° (so its front faces south)`,
                  })),
                  (v) => (fixes.turn = Number(v) as ImportFixes["turn"]),
                ),
              ),
              field(
                "Origin at base",
                checkInput(fixes.baseOrigin, (v) => (fixes.baseOrigin = v)),
              ),
              ...materials.map((m) =>
                field(
                  `“${m}”`,
                  choiceInput(
                    fixes.materials[m] ?? "",
                    [
                      { value: "", label: "keep its name" },
                      ...SHARED.map((s) => ({ value: s, label: `→ ${s}` })),
                    ],
                    (v) => {
                      if (v) fixes.materials[m] = v;
                      else delete fixes.materials[m];
                    },
                  ),
                ),
              ),
              h(
                "div",
                {},
                h("button", {
                  class: "btn primary",
                  text: busy ? "Working…" : ins ? "Check again" : "Check",
                  on: { click: () => !busy && void check() },
                }),
              ),
              log,
            ),
            h(
              "div",
              {},
              previewUrl
                ? h("img", { attrs: { src: previewUrl }, style: "width:200px;border-radius:6px" })
                : h("div", {
                    class: "card noimg",
                    style: "width:200px;height:200px",
                    text: "Check to see it",
                  }),
              ins?.ok
                ? h(
                    "div",
                    { style: "font-size:12px;margin-top:6px" },
                    h("div", {
                      text: `${ins.size![0]} × ${ins.size![2]} m, ${ins.size![1]} m tall`,
                    }),
                    h("div", {
                      text: `${ins.triangles!.toLocaleString()} triangles (${form.category} budget ${budget.toLocaleString()})`,
                      style: ins.triangles! > budget ? "color:var(--ed-bad)" : "",
                    }),
                    ...(ins.warnings ?? []).map((w) =>
                      h("div", { text: w, style: "color:var(--ed-warn)" }),
                    ),
                  )
                : ins
                  ? h("div", { text: ins.error ?? "", style: "color:var(--ed-bad);font-size:12px" })
                  : null,
            ),
          ),
          h("div", {
            class: "section-title",
            text: "2. Where it came from (required)",
            style: "margin-top:10px",
          }),
          h(
            "div",
            { class: "fields", style: "padding:0;grid-template-columns:1fr 1fr" },
            field(
              "Key",
              textInput(form.key, (v) => (form.key = v)),
            ),
            field(
              "Name",
              textInput(form.name, (v) => (form.name = v)),
            ),
            field(
              "Category",
              choiceInput(
                form.category,
                MODEL_CATEGORIES.map((c) => ({ value: c, label: c })),
                (v) => {
                  form.category = v as ModelCategory;
                  draw();
                },
              ),
            ),
            field(
              "Author",
              textInput(form.author, (v) => (form.author = v), "who made it"),
            ),
            field(
              "Page",
              textInput(form.source, (v) => (form.source = v), "https://… where you downloaded it"),
            ),
            field(
              "Licence",
              choiceInput(
                form.licence,
                LICENCES.map((l) => ({ value: l.id, label: l.label })),
                (v) => {
                  form.licence = v as ImportForm["licence"];
                  draw();
                },
              ),
            ),
            field(
              "Licence text",
              textInput(
                form.licenceText,
                (v) => (form.licenceText = v),
                form.licence === "other" ? "paste the creator's licence" : "optional",
              ),
            ),
            field(
              "Pack folder",
              textInput(form.pack, (v) => (form.pack = v), "assets/third-party/<this>"),
            ),
            field(
              "Downloaded",
              textInput(form.date, (v) => (form.date = v)),
            ),
            field(
              "Walkable",
              checkInput(form.walkable, (v) => (form.walkable = v)),
            ),
            field(
              "Notes",
              textInput(form.notes, (v) => (form.notes = v)),
            ),
          ),
          h(
            "div",
            { class: "actions" },
            h("button", { class: "btn", text: "Cancel", on: { click: close } }),
            h("button", {
              class: "btn primary",
              text: busy ? "Working…" : "Import",
              on: { click: () => !busy && void commit() },
              ...(ins?.ok ? {} : { title: "Check it first" }),
            }),
          ),
        ),
      );
      host.hidden = false;
    }
    draw();
    void check();
  }
}
