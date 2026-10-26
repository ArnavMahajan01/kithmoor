import { CastSelectionSchema } from "@shared/cast-selection";
import { z } from "zod";
import { mean, type RunReport } from "./report";

// The pure half of batches and comparisons (specs 195, 196, 197): one row per run, the table, the phase 0 gate lines,
// and the comparison of two sets of rows. No files and no Node modules, so the guide map can use it in the browser;
// batch.ts and compare.ts read and write the files.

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
  cast: CastSelectionSchema.optional(),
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

export interface Metric {
  readonly label: string;
  readonly pick: (row: BatchRow) => number | null;
  /** Whether a bigger number is better, for the arrow next to the change. */
  readonly better: "higher" | "lower";
  readonly percent?: boolean;
}

export const METRICS: readonly Metric[] = [
  {
    label: "solved (share of runs)",
    pick: (r) => (r.outcome === "solved" ? 1 : 0),
    better: "higher",
    percent: true,
  },
  { label: "solved day", pick: (r) => r.solvedDay, better: "lower" },
  { label: "secret first leaked day", pick: (r) => r.leakDay, better: "higher" },
  { label: "hallucination rate", pick: (r) => r.hallucinationRate, better: "lower", percent: true },
  {
    label: "hallucinations caught",
    pick: (r) => r.hallucinationsCaughtRate,
    better: "higher",
    percent: true,
  },
  { label: "fallbacks", pick: (r) => r.fallbacks, better: "lower" },
  { label: "avg latency ms", pick: (r) => r.avgLatencyMs, better: "lower" },
  { label: "avg decision latency ms", pick: (r) => r.avgDecisionLatencyMs, better: "lower" },
  { label: "calls per day", pick: (r) => r.callsPerDay, better: "lower" },
  { label: "stalled days", pick: (r) => r.stalledDays, better: "lower" },
];

const format = (value: number | null, percent = false) =>
  value === null
    ? "—"
    : percent
      ? `${(value * 100).toFixed(1)}%`
      : String(Math.round(value * 10) / 10);

/** The comparison as lines: metric, A, B, B − A, and whether that's better (▲) or worse (▼). */
export function compareLines(a: readonly BatchRow[], b: readonly BatchRow[]): string[] {
  const rows = METRICS.map((metric) => {
    const va = meanOf(a.map(metric.pick));
    const vb = meanOf(b.map(metric.pick));
    const delta = va === null || vb === null ? null : vb - va;
    const sign = delta === null || delta === 0 ? "" : delta > 0 ? "+" : "";
    const mark =
      delta === null || delta === 0 ? "" : delta > 0 === (metric.better === "higher") ? " ▲" : " ▼";
    return [
      metric.label,
      format(va, metric.percent),
      format(vb, metric.percent),
      delta === null ? "—" : `${sign}${format(delta, metric.percent)}${mark}`,
    ];
  });
  const table = [["metric", "A", "B", "B − A"], ...rows];
  const widths = [0, 1, 2, 3].map((i) => Math.max(...table.map((row) => (row[i] ?? "").length)));
  return table.map((row) =>
    row
      .map((cell, i) => cell.padEnd(widths[i] ?? 0))
      .join("  ")
      .trimEnd(),
  );
}
