import { randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { z } from "zod";
import { MYSTERIES } from "@content/mysteries";
import { err, ok, type Result } from "@shared/result";
import { simulate, type CliIo } from "./cli";
import { mean, type RunReport } from "./report";

// Batch runs (spec 195): the same run over several seeds, one after another, then one table of what matters across
// them. Each run gets its own folder inside the batch folder, and the table is written as batch.json and summary.txt.

export const BATCH_USAGE = `Usage: npm run sim:batch -- --seeds <from..to | a,b,c> [options]

  --seeds <list>         seeds to run, e.g. 1..10 or 3,7,9 (required)
  --days <n>             in-game days per run (default 30)
  --brain <provider>     mock or ollama (default: BRAIN_PROVIDER from .env, else mock)
  --mystery <id|none>    default stolen-relic
  --player-script <file> the scripted player for every run (default tools/fixtures/player-ask-everyone.json; none for no player)
  --out <dir>            where the batch folder goes (default runs)`;

export const DEFAULT_BATCH_SCRIPT = "tools/fixtures/player-ask-everyone.json";

/** "1..10" → 1…10; "3,7,9" → 3, 7, 9. */
export function parseSeeds(text: string): Result<number[], string> {
  const range = /^(-?\d+)\.\.(-?\d+)$/.exec(text);
  if (range) {
    const from = Number(range[1]);
    const to = Number(range[2]);
    if (to < from) return err(`--seeds ${text}: the range runs backwards`);
    if (to - from >= 1000) return err(`--seeds ${text}: at most 1000 seeds`);
    return ok(Array.from({ length: to - from + 1 }, (_, i) => from + i));
  }
  const list = text.split(",").map((part) => part.trim());
  if (list.every((part) => /^-?\d+$/.test(part))) return ok(list.map(Number));
  return err(`--seeds ${text}: use a range like 1..10 or a list like 3,7,9`);
}

const BatchArgsSchema = z.strictObject({
  seeds: z.string(),
  days: z.coerce.number().int().min(1).default(30),
  brain: z.enum(["mock", "ollama"]).optional(),
  mystery: z
    .string()
    .refine((id) => id === "none" || id in MYSTERIES, { message: "unknown mystery" })
    .default("stolen-relic"),
  playerScript: z.string().min(1).default(DEFAULT_BATCH_SCRIPT),
  out: z.string().min(1).default("runs"),
  help: z.boolean().default(false),
});
export type BatchArgs = z.infer<typeof BatchArgsSchema> & { readonly seedList: readonly number[] };

export function parseBatchArgs(argv: readonly string[]): Result<BatchArgs, string> {
  try {
    const { values } = parseArgs({
      args: [...argv],
      options: {
        seeds: { type: "string" },
        days: { type: "string" },
        brain: { type: "string" },
        mystery: { type: "string" },
        "player-script": { type: "string" },
        out: { type: "string" },
        help: { type: "boolean" },
      },
      strict: true,
    });
    if (values.help)
      return ok({ ...BatchArgsSchema.parse({ seeds: "1" }), help: true, seedList: [] });
    const { "player-script": playerScript, ...rest } = values;
    const parsed = BatchArgsSchema.safeParse({ ...rest, playerScript });
    if (!parsed.success) return err(z.prettifyError(parsed.error));
    const seeds = parseSeeds(parsed.data.seeds);
    return seeds.ok ? ok({ ...parsed.data, seedList: seeds.value }) : seeds;
  } catch (thrown) {
    return err(thrown instanceof Error ? thrown.message : String(thrown));
  }
}

/** One row of the table: what one seed's run came to. */
export const BatchRowSchema = z.strictObject({
  seed: z.number().int(),
  runId: z.string(),
  status: z.string(),
  outcome: z.string().nullable(),
  leakDay: z.number().nullable(),
  solvedDay: z.number().nullable(),
  hallucinationRate: z.number().nullable(),
  hallucinationsCaughtRate: z.number().nullable(),
  fallbacks: z.number(),
  avgLatencyMs: z.number(),
  avgDecisionLatencyMs: z.number(),
  callsPerDay: z.number(),
  stalledDays: z.number(),
});
export type BatchRow = z.infer<typeof BatchRowSchema>;

export const BatchFileSchema = z.strictObject({
  batchId: z.string(),
  days: z.number().int(),
  brain: z.string(),
  playerScript: z.string().nullable(),
  rows: z.array(BatchRowSchema),
});
export type BatchFile = z.infer<typeof BatchFileSchema>;

export function rowOf(report: RunReport): BatchRow {
  return {
    seed: report.seed,
    runId: report.runId,
    status: report.status,
    outcome: report.outcome,
    leakDay: report.secretFirstLeakedDay,
    solvedDay: report.solvedByScriptDay,
    hallucinationRate: report.hallucinationRate,
    hallucinationsCaughtRate: report.hallucinationsCaughtRate,
    fallbacks: report.totals.fallbacks,
    avgLatencyMs: report.totals.avgLatencyMs,
    avgDecisionLatencyMs: report.totals.avgDecisionLatencyMs,
    callsPerDay: report.totals.callsPerDay,
    stalledDays: report.totals.stalledDays,
  };
}

const show = (value: number | null, digits = 0) => (value === null ? "—" : value.toFixed(digits));
const pct = (value: number | null) => (value === null ? "—" : `${(value * 100).toFixed(1)}%`);

/** The mean of the values that exist (nulls left out), or null if none do. */
export function meanOf(values: readonly (number | null)[]): number | null {
  const present = values.filter((v): v is number => v !== null);
  return present.length === 0 ? null : mean(present);
}

/** The median, or null for none. O(n log n). */
export function median(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? (sorted[mid] ?? null)
    : ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
}

/** The phase 0 gate's targets (spec 197). */
export const GATE = { medianLeakDay: 3, solvedBy: 20, solvedShare: 0.7, caught: 1 };

/**
 * The batch against the phase 0 gate (spec 197), one line per target with ✓ or ✗. A seed whose secret never leaked
 * counts as leaking after the run ended (later than any day), and a run without a solved day counts as not solved.
 */
export function gateLines(rows: readonly BatchRow[], days: number): string[] {
  const mark = (ok: boolean) => (ok ? "✓" : "✗");
  const crashed = rows.filter((r) => r.status === "crashed").length;
  const stalled = rows.reduce((sum, r) => sum + r.stalledDays, 0);
  const leak = median(rows.map((r) => r.leakDay ?? days + 1));
  const solved = rows.filter((r) => r.solvedDay !== null && r.solvedDay <= GATE.solvedBy).length;
  const caught = meanOf(rows.map((r) => r.hallucinationsCaughtRate));
  const leakText = leak === null ? "—" : leak > days ? "never" : `day ${leak}`;
  return [
    "Phase 0 gate:",
    `  ${mark(crashed === 0 && stalled === 0)} crashes ${crashed}, stalled days ${stalled} (target 0)`,
    `  ${mark(leak !== null && leak >= GATE.medianLeakDay)} secret first leaked: median ${leakText} (target day ${GATE.medianLeakDay} or later)`,
    `  ${mark(solved >= Math.ceil(rows.length * GATE.solvedShare))} solved by day ${GATE.solvedBy}: ${solved} of ${rows.length} (target ${Math.ceil(rows.length * GATE.solvedShare)})`,
    `  ${mark(caught === null || caught >= GATE.caught)} hallucination rate ${pct(meanOf(rows.map((r) => r.hallucinationRate)))}, caught as rumours ${pct(caught)} (target 100%)`,
    `  · decision latency avg ${show(meanOf(rows.map((r) => r.avgDecisionLatencyMs)))} ms, ${show(meanOf(rows.map((r) => r.callsPerDay)), 1)} calls per game day`,
  ];
}

/** The table as text: one row per seed, then the means (and how many solved). */
export function batchTable(rows: readonly BatchRow[]): string[] {
  const header = [
    "seed",
    "status",
    "outcome",
    "leak day",
    "solved day",
    "halluc.",
    "caught",
    "fallbacks",
    "avg ms",
    "decision ms",
    "calls/day",
    "stalled",
  ];
  const body = rows.map((r) => [
    String(r.seed),
    r.status,
    r.outcome ?? "open",
    show(r.leakDay),
    show(r.solvedDay),
    pct(r.hallucinationRate),
    pct(r.hallucinationsCaughtRate),
    String(r.fallbacks),
    String(r.avgLatencyMs),
    String(r.avgDecisionLatencyMs),
    show(r.callsPerDay, 1),
    String(r.stalledDays),
  ]);
  const solved = rows.filter((r) => r.outcome === "solved").length;
  const means = [
    "mean",
    `${rows.filter((r) => r.status === "crashed").length} crashed`,
    `${solved}/${rows.length} solved`,
    show(meanOf(rows.map((r) => r.leakDay)), 1),
    show(meanOf(rows.map((r) => r.solvedDay)), 1),
    pct(meanOf(rows.map((r) => r.hallucinationRate))),
    pct(meanOf(rows.map((r) => r.hallucinationsCaughtRate))),
    show(meanOf(rows.map((r) => r.fallbacks)), 1),
    show(meanOf(rows.map((r) => r.avgLatencyMs))),
    show(meanOf(rows.map((r) => r.avgDecisionLatencyMs))),
    show(meanOf(rows.map((r) => r.callsPerDay)), 1),
    show(meanOf(rows.map((r) => r.stalledDays)), 1),
  ];
  const table = [header, ...body, means];
  const widths = header.map((_, i) => Math.max(...table.map((row) => (row[i] ?? "").length)));
  const line = (row: string[]) =>
    row
      .map((cell, i) => cell.padEnd(widths[i] ?? 0))
      .join("  ")
      .trimEnd();
  const rule = widths.map((w) => "─".repeat(w)).join("  ");
  return [line(header), rule, ...body.map(line), rule, line(means)];
}

/** Runs every seed in turn (quietly), then prints and writes the table. Returns the exit code. */
export async function runBatch(args: BatchArgs, io: CliIo): Promise<{ code: number; dir: string }> {
  const batchId = `batch-${new Date().toISOString().slice(0, 10)}-${randomBytes(3).toString("hex")}`;
  const dir = join(args.out, batchId);
  mkdirSync(dir, { recursive: true });
  const script = args.playerScript === "none" ? undefined : args.playerScript;
  const rows: BatchRow[] = [];
  io.print(
    `Batch ${batchId}: seeds ${args.seeds}, ${args.days} day(s) each${script ? `, player ${script}` : ""}`,
  );
  for (const seed of args.seedList) {
    const result = await simulate(
      {
        days: args.days,
        seed,
        brain: args.brain,
        mystery: args.mystery,
        out: dir,
        playerScript: script,
        interactive: false,
        replay: undefined,
        quiet: true,
        help: false,
      },
      {
        ...io,
        print: (text) =>
          text.startsWith("Done") || text.startsWith("Run ") ? io.print(text) : undefined,
      },
    );
    if (result.report) rows.push(rowOf(result.report));
    if (io.signal?.aborted) break;
  }
  const table = [...batchTable(rows), "", ...gateLines(rows, args.days)];
  for (const line of table) io.print(line);
  const file: BatchFile = {
    batchId,
    days: args.days,
    brain: args.brain ?? io.env.BRAIN_PROVIDER,
    playerScript: script ?? null,
    rows,
  };
  writeFileSync(
    join(dir, "batch.json"),
    `${JSON.stringify(BatchFileSchema.parse(file), null, 2)}\n`,
  );
  writeFileSync(join(dir, "summary.txt"), `${table.join("\n")}\n`);
  io.print(`Written to ${dir}`);
  return { code: rows.some((r) => r.status === "crashed") ? 1 : 0, dir };
}

/** Reads a batch folder's batch.json. */
export function readBatch(dir: string): Result<BatchFile, string> {
  try {
    const parsed = BatchFileSchema.safeParse(
      JSON.parse(readFileSync(join(dir, "batch.json"), "utf8")),
    );
    return parsed.success ? ok(parsed.data) : err(z.prettifyError(parsed.error));
  } catch (thrown) {
    return err(thrown instanceof Error ? thrown.message : String(thrown));
  }
}
