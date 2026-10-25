import { mkdirSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { z } from "zod";
import { PROMPT_VERSION } from "@minds/prompts/decision";
import { createBrain } from "@brain/factory";
import { createFileCallLog, DEFAULT_RUNS_DIR } from "@brain/call-log-file";
import { warmUpBrain } from "@brain/warmup";
import { describeBrainError } from "@brain/errors";
import { loadEnv } from "@shared/env";
import {
  BENCHMARK_CASES,
  benchmarkModel,
  benchmarkTable,
  type ModelBenchmark,
} from "./bench-models/run";

const { values } = parseArgs({ options: { models: { type: "string" } } });
if (!values.models)
  throw new Error(
    "Usage: npm run bench:models -- --models installed-a,installed-b (no models are downloaded)",
  );
const models = z.array(z.string().trim().min(1)).min(1).max(8).parse(values.models.split(","));
if (new Set(models).size !== models.length) throw new Error("List each model once");
const env = loadEnv();
const runId = `bench-models-${new Date().toISOString().replace(/[:.]/g, "-")}`;
const directory = `${DEFAULT_RUNS_DIR}/${runId}`;
mkdirSync(directory, { recursive: true });
writeFileSync(`${directory}/cases.json`, `${JSON.stringify(BENCHMARK_CASES, null, 2)}\n`);
const rows: ModelBenchmark[] = [];
for (const [index, model] of models.entries()) {
  const modelRunId = `${runId}-model-${index + 1}`;
  const brain = createBrain(
    { ...env, BRAIN_PROVIDER: "ollama", OLLAMA_MODEL: model },
    {
      runId: modelRunId,
      maxConcurrent: 1,
      callLog: createFileCallLog(modelRunId, DEFAULT_RUNS_DIR),
    },
  );
  console.log(`Warming ${model}; twenty fixed prompts follow if available.`);
  const health = await warmUpBrain(brain);
  rows.push(
    health.ok
      ? await benchmarkModel(model, brain)
      : { model, available: false, error: describeBrainError(health.error), cases: [] },
  );
  writeFileSync(
    `${directory}/results.json`,
    `${JSON.stringify(
      { promptSet: "decision-contexts@1", promptVersion: PROMPT_VERSION, rows },
      null,
      2,
    )}\n`,
  );
}
const table = benchmarkTable(rows);
writeFileSync(`${directory}/table.md`, `${table}\n`);
console.log(table);
console.log(
  `Recorded ${directory}; per-model call logs retain raw replies. Warm-up is excluded; request latency includes retries. No quality scoring.`,
);
if (rows.some((row) => !row.available)) process.exitCode = 1;
