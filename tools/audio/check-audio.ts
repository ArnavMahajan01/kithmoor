import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve, sep } from "node:path";
import { z } from "zod";
const root = resolve("assets/third-party/audio"),
  art = resolve("assets/art/audio");
const sources = z
  .array(
    z.object({
      key: z.string(),
      page: z.url(),
      file: z.string(),
      sha256: z.string().regex(/^[a-f0-9]{64}$/),
      license: z.literal("CC0-1.0"),
    }),
  )
  .length(7)
  .parse(JSON.parse(readFileSync(`${root}/sources.json`, "utf8")) as unknown);
const clips = z
  .array(
    z.object({
      id: z.string(),
      source: z.string(),
      sourceSha256: z.string(),
      file: z.string(),
      sha256: z.string(),
      durationSeconds: z.number().positive(),
      license: z.literal("CC0-1.0"),
    }),
  )
  .length(12)
  .parse(JSON.parse(readFileSync(`${art}/manifest.json`, "utf8")) as unknown);
const hash = (path: string) => createHash("sha256").update(readFileSync(path)).digest("hex");
const within = (base: string, path: string) => {
  const result = resolve(base, path);
  if (!result.startsWith(`${base}${sep}`))
    throw Error("Audio manifest path escapes its asset root");
  return result;
};
for (const row of sources) {
  if (hash(within(root, row.file)) !== row.sha256) throw Error(`Changed original ${row.key}`);
  for (const file of ["LICENSE.txt", "SOURCE.md", "source-page.html"])
    if (!existsSync(`${root}/${row.key}/${file}`))
      throw Error(`Missing provenance ${row.key}/${file}`);
  if (!readFileSync("assets/CREDITS.md", "utf8").includes(row.page))
    throw Error(`Uncredited source ${row.key}`);
}
for (const clip of clips)
  if (
    hash(within(root, clip.source)) !== clip.sourceSha256 ||
    hash(within(art, clip.file)) !== clip.sha256
  )
    throw Error(`Changed audio ${clip.id}`);
if (!readFileSync(`${root}/CC0-1.0.txt`, "utf8").includes("CC0 1.0 Universal"))
  throw Error("Missing full CC0 text");
console.log(
  `Verified ${sources.length} CC0 originals and ${clips.length} playback derivatives, hashes, licences and credits.`,
);
