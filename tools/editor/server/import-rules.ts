// What an import must say about itself, and what it writes (spec 220j; the `asset-licensing` skill). Pure, so it is
// tested directly and shared by the server and the page.
import { MODEL_CATEGORIES } from "@game/map/catalog";
import { z } from "zod";

/** Licences an imported model may have. Anything not commercial-friendly, or that forbids changes, is refused. */
export const LICENCES = [
  {
    id: "cc0",
    label: "CC0 1.0 (public domain)",
    name: "CC0 1.0",
    link: "https://creativecommons.org/publicdomain/zero/1.0/",
  },
  {
    id: "cc-by-4",
    label: "CC BY 4.0 (credit the author)",
    name: "CC BY 4.0",
    link: "https://creativecommons.org/licenses/by/4.0/",
  },
  {
    id: "cc-by-3",
    label: "CC BY 3.0 (credit the author)",
    name: "CC BY 3.0",
    link: "https://creativecommons.org/licenses/by/3.0/",
  },
  { id: "own", label: "Our own work", name: "own work", link: "" },
  {
    id: "other",
    label: "The creator's own licence (allows a commercial game)",
    name: "creator's licence",
    link: "",
  },
] as const;
export type LicenceId = (typeof LICENCES)[number]["id"];

/** Words in a licence that make it unusable for a game that will be sold or that we change. */
const REFUSED = [
  {
    pattern: /\bnon[- ]?commercial\b|\bNC\b|personal use only|not for commercial/i,
    why: "it doesn't allow commercial use",
  },
  {
    pattern: /\bno ?deriv|\bND\b/i,
    why: "it doesn't allow changes (we convert and optimise every model)",
  },
  { pattern: /editorial use/i, why: "it is for editorial use only" },
];

const Part = z.string().regex(/^[a-z0-9][a-z0-9-]*$/, "lowercase letters, digits and -");

export const ImportFormSchema = z
  .object({
    key: Part,
    name: z.string().trim().min(1, "a name"),
    category: z.enum(MODEL_CATEGORIES),
    author: z.string().trim().min(1, "who made it"),
    /** Where it was downloaded from (a page, not a file mirror). Empty for our own work. */
    source: z.string().trim(),
    licence: z.enum(LICENCES.map((l) => l.id) as [LicenceId, ...LicenceId[]]),
    /** The licence's own words: required for "the creator's own licence", kept with the file. */
    licenceText: z.string().trim(),
    /** The folder under assets/third-party/ the original goes in (a pack). */
    pack: Part,
    /** When it was downloaded, YYYY-MM-DD. */
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    notes: z.string().trim(),
    walkable: z.boolean(),
  })
  .strict();
export type ImportForm = z.infer<typeof ImportFormSchema>;

/** The fixes applied while converting, chosen in the page. */
export const ImportFixesSchema = z
  .object({
    /** Multiplies every size: 0.01 turns centimetres into metres. */
    scale: z.number().positive(),
    /** Stands up a model lying on its side (it was made Y-up and came in wrong). */
    standUp: z.boolean(),
    /** Turns it about the vertical so its front faces south: 0, 90, 180 or 270 degrees. */
    turn: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]),
    /** Moves its origin to the middle of its base. */
    baseOrigin: z.boolean(),
    /** Material renames, old name -> one of our shared names; others are kept. */
    materials: z.record(z.string(), z.string()),
  })
  .strict();
export type ImportFixes = z.infer<typeof ImportFixesSchema>;

/** Why an import can't be saved, or null if it can. */
export function licenceProblem(
  form: Pick<ImportForm, "licence" | "licenceText" | "source" | "author">,
): string | null {
  for (const r of REFUSED)
    if (r.pattern.test(form.licenceText)) return `Refused: the licence text says ${r.why}.`;
  if (form.licence === "other" && form.licenceText.length < 40)
    return "Paste the creator's licence text: it has to be read, and kept with the file.";
  if (form.licence !== "own" && !/^https?:\/\//.test(form.source))
    return "Give the page it came from (an http(s) link), so it can be checked later.";
  return null;
}

/** Sizes that suggest the wrong units: taller than 30 m or shorter than 5 cm. */
export function sizeWarnings(size: readonly [number, number, number]): string[] {
  const height = size[1];
  const out: string[] = [];
  if (height > 30)
    out.push(`It is ${height.toFixed(1)} m tall: probably centimetres (try scale 0.01).`);
  if (height < 0.05)
    out.push(`It is ${(height * 100).toFixed(1)} cm tall: probably too small (try scale 100).`);
  return out;
}

const licenceOf = (id: LicenceId) => LICENCES.find((l) => l.id === id)!;

/** The credits row name for an import, which the catalog entry points at. */
export function creditName(form: Pick<ImportForm, "name" | "author">): string {
  return `${form.name} (${form.author})`;
}

/** The pack's SOURCE.md (the `asset-licensing` skill): where, when, which licence, which files. */
export function sourceMarkdown(form: ImportForm, files: readonly string[]): string {
  const l = licenceOf(form.licence);
  return [
    `# ${form.name}`,
    "",
    `- Author: ${form.author}`,
    `- Downloaded from: ${form.source || "(our own work)"}`,
    `- Date: ${form.date}`,
    `- Licence (as stated on the page that day): ${l.name}${l.link ? ` (${l.link})` : ""}`,
    `- Files kept, unmodified: ${files.map((f) => `\`${f}\``).join(", ")}`,
    `- Imported into the game as \`assets/models/${form.category}/${form.key}.glb\` (converted, fixed and optimised by the map editor's import, spec 220j)`,
    ...(form.notes ? ["", form.notes] : []),
    "",
  ].join("\n");
}

/** The licence file kept beside the original. */
export function licenceFile(form: ImportForm): string {
  const l = licenceOf(form.licence);
  if (form.licenceText) return `${form.licenceText}\n`;
  return `${l.name}${l.link ? `\n${l.link}` : ""}\n\nRecorded by the map editor's import on ${form.date}; the page it came from: ${form.source}\n`;
}

/**
 * assets/CREDITS.md with a row for an import added to its "Imported models" table (made if missing). Time O(L).
 */
export function withCreditRow(credits: string, form: ImportForm): string {
  const l = licenceOf(form.licence);
  const clean = (s: string) => s.replace(/\|/g, "/");
  const row = `| ${clean(creditName(form))} | ${clean(form.author)} | ${l.name} | ${form.source || "—"} | \`${form.key}\` (${form.category}), imported ${form.date} |`;
  const heading = "## Imported models";
  if (!credits.includes(heading))
    return `${credits.trimEnd()}\n\n${heading}\n\n| Source | Author | Licence | Link | Used for |\n|---|---|---|---|---|\n${row}\n`;
  const lines = credits.split("\n");
  let at = lines.indexOf(heading) + 1;
  while (at < lines.length && !lines[at]!.startsWith("|")) at += 1;
  while (at < lines.length && lines[at]!.startsWith("|")) at += 1;
  lines.splice(at, 0, row);
  return lines.join("\n");
}
