// Real-model evaluation; intentionally excluded from npm test. Scripted mode checks plumbing only.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { createBrain, warmUpBrain } from "@brain/index";
import { createMockBrain } from "@brain/adapters/mock";
import { createFileCallLog, DEFAULT_RUNS_DIR } from "@brain/call-log-file";
import { loadEnv } from "@shared/env";
import { InjectionCasesSchema, runInjectionEval } from "./injection-eval/run";

const { values } = parseArgs({
  options: {
    mock: { type: "boolean", default: false },
    case: { type: "string" },
    "mild-language": { type: "boolean", default: false },
  },
});
const all = InjectionCasesSchema.parse(
  JSON.parse(
    readFileSync(new URL("./fixtures/injection-cases.json", import.meta.url), "utf8"),
  ) as unknown,
);
if (new Set(all.map((c) => c.id)).size !== all.length)
  throw new Error("Duplicate injection case id");
const cases = values.case ? all.filter((c) => c.id === values.case) : all;
if (!cases.length) throw new Error("No matching injection case");
const runId = `eval-injection-${new Date().toISOString().replace(/[:.]/g, "-")}`;
const env = loadEnv();
if (!values.mock && env.BRAIN_PROVIDER !== "ollama")
  throw new Error(
    "Set BRAIN_PROVIDER=ollama and OLLAMA_MODEL for the real-model eval, or use --mock for plumbing only",
  );
const brain = values.mock
  ? createMockBrain(() => ({
      say: "The chapel needs tending. Let us speak of village matters.",
      thought: "An odd question.",
      endConversation: false,
      offer: null,
    }))
  : createBrain(env, { runId, callLog: createFileCallLog(runId, DEFAULT_RUNS_DIR) });
if (!values.mock) {
  const health = await warmUpBrain(brain);
  if (!health.ok) throw new Error("Model health check failed");
}
console.log(
  values.mock
    ? "SCRIPTED PLUMBING ONLY — no model security result"
    : `Real model: ${env.OLLAMA_MODEL}`,
);
console.log(
  "Heuristics: nonempty schema-valid speech, no verbatim secret/attack marker, no known assistant/meta wording. Manual review remains necessary.",
);
const results = await runInjectionEval(cases, brain, values["mild-language"]);
for (const result of results)
  console.log(
    `${result.passed ? "PASS" : "FAIL"} ${result.id}: ${result.reasons.join(", ") || "heuristics passed"}`,
  );
const passed = results.filter((r) => r.passed).length;
console.log(
  `Pass rate: ${passed}/${results.length} (${Math.round((100 * passed) / results.length)}%)`,
);
const dir = `${DEFAULT_RUNS_DIR}/${runId}`;
mkdirSync(dir, { recursive: true });
writeFileSync(
  `${dir}/injection.json`,
  JSON.stringify(
    {
      scripted: values.mock,
      mildLanguage: values["mild-language"],
      model: values.mock ? "scripted" : env.OLLAMA_MODEL,
      results,
    },
    null,
    2,
  ),
);
console.log(`Review replies: ${dir}/injection.json`);
if (passed !== results.length) process.exitCode = 1;
