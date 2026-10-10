// `npm run eval:referee [-- --case <id>]`: asks the configured model about each case in tools/fixtures/referee-cases.json
// and prints a per-case table and an agreement score. It calls a real model, so it is not part of `npm test`.
// Reads BRAIN_PROVIDER, OLLAMA_URL, and OLLAMA_MODEL from .env. All the work is in tools/referee-eval/.
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { createBrain, describeHealth, warmUpBrain } from "@brain/index";
import { createFileCallLog, DEFAULT_RUNS_DIR } from "@brain/call-log-file";
import { loadEnv } from "@shared/env";
import { createLogger } from "@shared/logger";
import { parseCases } from "./referee-eval/cases";
import { runRefereeEval } from "./referee-eval/run";

const FIXTURES = new URL("./fixtures/referee-cases.json", import.meta.url);
const log = (line: string): void => console.log(line);

try {
  const { values } = parseArgs({
    args: process.argv.slice(2),
    options: { case: { type: "string" } },
    strict: true,
    allowPositionals: false,
  });
  const env = loadEnv();
  if (env.BRAIN_PROVIDER !== "ollama" || env.OLLAMA_MODEL === undefined) {
    log(
      "This needs a real model. Set BRAIN_PROVIDER=ollama and OLLAMA_MODEL in .env (see .env.example).",
    );
    process.exitCode = 1;
  } else {
    const all = parseCases(JSON.parse(readFileSync(FIXTURES, "utf8")) as unknown);
    const cases = values.case === undefined ? all : all.filter((c) => c.id === values.case);
    if (cases.length === 0) {
      log(`No case called "${values.case}". Cases: ${all.map((c) => c.id).join(", ")}`);
      process.exitCode = 1;
    } else {
      const runId = `eval-referee-${new Date().toISOString().replace(/[:.]/g, "-")}`;
      const callLog = createFileCallLog(runId, DEFAULT_RUNS_DIR);
      const brain = createBrain(env, { runId, callLog, logger: createLogger("brain") });
      log(`Model ${brain.model}. Warming up…`);
      const health = await warmUpBrain(brain);
      log(`Health check ${describeHealth(health)}`);
      if (!health.ok) {
        process.exitCode = 1;
      } else {
        await runRefereeEval(cases, brain, { log });
        log(`Every call is logged to ${callLog.path}`);
      }
    }
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  console.error("Usage: npm run eval:referee [-- --case <id>]");
  process.exitCode = 1;
}
