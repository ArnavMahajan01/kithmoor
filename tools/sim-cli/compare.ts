import { existsSync } from "node:fs";
import { join } from "node:path";
import { err, ok, type Result } from "@shared/result";
import { meanOf, readBatch, rowOf, type BatchRow } from "./batch";
import { readReport } from "./run-dir";

// Comparing two runs (spec 196), to see what a prompt change did: the same numbers for A and B and the difference.
// Either side can be one run's folder (its report.json) or a batch folder (the mean over its seeds). Means only.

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

/** The rows a folder holds: one for a run, one per seed for a batch. */
export function rowsIn(dir: string): Result<{ kind: "run" | "batch"; rows: BatchRow[] }, string> {
  if (existsSync(join(dir, "batch.json"))) {
    const batch = readBatch(dir);
    return batch.ok ? ok({ kind: "batch", rows: batch.value.rows }) : err(`${dir}: ${batch.error}`);
  }
  const report = readReport(dir);
  return report.ok ? ok({ kind: "run", rows: [rowOf(report.value)] }) : err(report.error);
}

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
