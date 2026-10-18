// `npm run import:model -- inspect|commit <id>` (spec 220j): the map editor's import, run by the file API like the art
// build. The page has put the dropped files and a request.json in assets/third-party/.incoming/<id>/.
//   inspect: converts the model with the chosen fixes (Blender, headless), optimises it into preview.glb for the page,
//            and reports its size, triangles, materials and warnings.
//   commit:  checks the form and the licence (refusing non-commercial, no-changes or unknown ones), converts again,
//            and only then saves: the original files unmodified in assets/third-party/<pack>/ with SOURCE.md and the
//            licence, the optimised model in assets/models/<category>/<key>.glb, a catalog entry and a credits row.
// Prints one line "RESULT <json>" at the end.
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { basename, extname, join, resolve } from "node:path";
import type { CatalogEntry } from "@game/map/catalog";
import { readCatalog, writeCatalog } from "../../art/catalog-file";
import { upsertEntries } from "../../art/catalog-tools";
import { measureModel } from "../../art/measure-model";
import { optimiseGlb, run } from "../../art/optimise";
import {
  creditName,
  ImportFixesSchema,
  ImportFormSchema,
  LICENCES,
  licenceFile,
  licenceProblem,
  sizeWarnings,
  sourceMarkdown,
  withCreditRow,
  type ImportFixes,
} from "./import-rules";

export const STAGING = "assets/third-party/.incoming";
const CONVERTIBLE = new Set([".glb", ".gltf", ".fbx", ".obj", ".blend"]);

interface Request {
  readonly main: string;
  readonly fixes: unknown;
  readonly form?: unknown;
}

function result(value: unknown): void {
  console.log(`RESULT ${JSON.stringify(value)}`);
}

/** Converts the staged model with the fixes into a .glb (Blender), returning what the script reported. */
function convert(dir: string, main: string, fixes: ImportFixes, root: string, out: string) {
  const spec = join(dir, "convert.json");
  writeFileSync(
    spec,
    JSON.stringify({ input: resolve(dir, main), output: resolve(out), root, ...fixes }),
  );
  const output = run(
    process.env["BLENDER"] ?? "blender",
    [
      "--background",
      "--factory-startup",
      "--python-exit-code",
      "1",
      "--python",
      "tools/editor/server/convert_model.py",
      "--",
      resolve(spec),
    ],
    true,
  );
  const line = output.split("\n").find((l) => l.startsWith("KITHMOOR_INFO "));
  if (!line) throw new Error("the conversion reported nothing");
  return JSON.parse(line.slice("KITHMOOR_INFO ".length)) as {
    triangles: number;
    size: [number, number, number];
    materials: string[];
  };
}

async function inspect(dir: string, request: Request): Promise<void> {
  const fixes = ImportFixesSchema.parse(request.fixes);
  if (!CONVERTIBLE.has(extname(request.main).toLowerCase()))
    throw new Error(`${request.main}: only .glb, .gltf, .fbx, .obj and .blend can be imported`);
  const info = convert(dir, request.main, fixes, "preview", join(dir, "preview.raw.glb"));
  optimiseGlb(join(dir, "preview.raw.glb"), join(dir, "preview.glb"));
  const measure = await measureModel(join(dir, "preview.glb"));
  const size = measure.bounds.max.map(
    (v, i) => Math.round((v - measure.bounds.min[i]!) * 1000) / 1000,
  ) as [number, number, number];
  result({
    ok: true,
    size,
    triangles: measure.triangles,
    materials: info.materials,
    warnings: sizeWarnings(size),
    preview: `${dir}/preview.glb`,
  });
}

async function commit(dir: string, request: Request): Promise<void> {
  const fixes = ImportFixesSchema.parse(request.fixes);
  const parsed = ImportFormSchema.safeParse(request.form);
  if (!parsed.success)
    return result({
      ok: false,
      error: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
    });
  const form = parsed.data;
  const refused = licenceProblem(form);
  if (refused) return result({ ok: false, error: refused });
  const catalog = readCatalog();
  if (catalog.models.some((m) => m.key === form.key))
    return result({ ok: false, error: `a model called "${form.key}" is already in the catalog` });

  const out = join("assets/models", form.category, `${form.key}.glb`);
  mkdirSync(join("assets/models", form.category), { recursive: true });
  convert(dir, request.main, fixes, form.key, join(dir, "final.raw.glb"));
  optimiseGlb(join(dir, "final.raw.glb"), out);
  const measure = await measureModel(out);

  // The original files, unmodified, in their pack folder (the `asset-licensing` skill).
  const pack = join("assets/third-party", form.pack);
  mkdirSync(pack, { recursive: true });
  const originals = readdirSync(dir).filter(
    (f) =>
      !["request.json", "convert.json"].includes(f) &&
      !f.startsWith("preview") &&
      !f.startsWith("final"),
  );
  for (const file of originals) copyFileSync(join(dir, file), join(pack, file));
  const source = join(pack, "SOURCE.md");
  const section = sourceMarkdown(form, originals);
  writeFileSync(
    source,
    existsSync(source) ? `${readFileSync(source, "utf8").trimEnd()}\n\n${section}` : section,
  );
  const licencePath = join(pack, "LICENSE.txt");
  if (!existsSync(licencePath)) writeFileSync(licencePath, licenceFile(form));

  const licence = LICENCES.find((l) => l.id === form.licence)!;
  const entry: CatalogEntry = {
    key: form.key,
    name: form.name,
    file: `${form.category}/${form.key}.glb`,
    category: form.category,
    tags: ["imported"],
    bounds: measure.bounds,
    triangles: measure.triangles,
    ...(measure.door ? { door: measure.door } : {}),
    walkable: form.walkable,
    source: { kind: "import", original: join(pack, basename(request.main)) },
    licence: licence.name,
    credit: creditName(form),
  };
  writeCatalog(upsertEntries(catalog, [entry]));
  writeFileSync(
    "assets/CREDITS.md",
    withCreditRow(readFileSync("assets/CREDITS.md", "utf8"), form),
  );
  rmSync(dir, { recursive: true, force: true });
  result({ ok: true, entry });
}

const [mode = "", id = ""] = process.argv.slice(2);
if (!/^[a-z0-9-]+$/.test(id)) throw new Error("usage: import:model -- inspect|commit <staging id>");
const dir = join(STAGING, id);
const request = JSON.parse(readFileSync(join(dir, "request.json"), "utf8")) as Request;
try {
  if (mode === "inspect") await inspect(dir, request);
  else if (mode === "commit") await commit(dir, request);
  else throw new Error(`unknown mode ${mode}`);
} catch (error) {
  result({
    ok: false,
    error: error instanceof Error ? error.message.split("\n")[0] : String(error),
  });
}
