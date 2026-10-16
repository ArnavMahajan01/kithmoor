import { existsSync } from "node:fs";
import { join } from "node:path";
import { err, ok, type Result } from "@shared/result";
import { readBatch } from "./batch";
import { rowOf, type BatchRow } from "./table";

export { METRICS, compareLines, type Metric } from "./table";
import { readReport } from "./run-dir";

// Comparing two runs (spec 196), to see what a prompt change did: the same numbers for A and B and the difference.
// Either side can be one run's folder (its report.json) or a batch folder (the mean over its seeds). Means only.

/** The rows a folder holds: one for a run, one per seed for a batch. */
export function rowsIn(dir: string): Result<{ kind: "run" | "batch"; rows: BatchRow[] }, string> {
  if (existsSync(join(dir, "batch.json"))) {
    const batch = readBatch(dir);
    return batch.ok ? ok({ kind: "batch", rows: batch.value.rows }) : err(`${dir}: ${batch.error}`);
  }
  const report = readReport(dir);
  return report.ok ? ok({ kind: "run", rows: [rowOf(report.value)] }) : err(report.error);
}
