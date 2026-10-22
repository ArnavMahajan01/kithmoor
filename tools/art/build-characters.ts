// Build reference-based humans as editable Blender sources and self-contained game GLBs.
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { optimiseGlb, run } from "./optimise";

const CHARACTERS = ["cloaked-traveler", "woodcutter", "tunic-traveler", "vest-villager"];
const args = process.argv.slice(2);
const only = args.indexOf("--only");
const keys = only >= 0 ? [args[only + 1] ?? ""] : CHARACTERS;
if (keys.some((key) => !CHARACTERS.includes(key)))
  throw new Error(`Choose --only ${CHARACTERS.join(" | ")}`);
if (!args.includes("--optimize-only"))
  run(process.env["BLENDER"] ?? "blender", [
    "--background",
    "--factory-startup",
    "--python-exit-code",
    "1",
    "--python",
    "tools/art/characters/build_reference_humans.py",
    "--",
    ...(only >= 0 ? ["--only", keys[0]!] : []),
    ...(args.includes("--no-render") ? ["--no-render"] : []),
  ]);
for (const key of keys) {
  const folder = "assets/art/characters/reference-humans";
  const raw = join(folder, `${key}.raw.glb`),
    output = join(folder, `${key}.glb`);
  if (!existsSync(raw)) throw new Error(`Missing ${raw}: run the Blender build first.`);
  optimiseGlb(raw, output);
  const bytes = readFileSync(output);
  const document = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString("utf8")) as {
    accessors: { count: number }[];
    meshes: { primitives: { indices: number }[] }[];
    skins: unknown[];
    images: unknown[];
  };
  const reportPath = join(folder, `${key}.json`);
  const sourceReport = JSON.parse(readFileSync(reportPath, "utf8")) as Record<string, unknown>;
  writeFileSync(
    reportPath,
    JSON.stringify(
      {
        ...sourceReport,
        exportTriangles: document.meshes.reduce(
          (total, mesh) =>
            total +
            mesh.primitives.reduce(
              (count, primitive) => count + document.accessors[primitive.indices]!.count / 3,
              0,
            ),
          0,
        ),
        exportBytes: bytes.length,
        exportMeshes: document.meshes.length,
        exportSkins: document.skins.length,
        embeddedImages: document.images.length,
      },
      null,
      2,
    ) + "\n",
  );
  console.log(`${key}: ${(statSync(output).size / 1024 / 1024).toFixed(2)} MiB`);
}
