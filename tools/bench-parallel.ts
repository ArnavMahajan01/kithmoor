// Two real concurrent requests. Records transport overlap, not a claim of GPU throughput or decision quality.
import { mkdirSync, writeFileSync } from "node:fs";
import { z } from "zod";
import { createBrain } from "@brain/factory";
import { warmUpBrain } from "@brain/warmup";
import { loadEnv } from "@shared/env";
import { createFileCallLog, DEFAULT_RUNS_DIR } from "@brain/call-log-file";

const env = loadEnv();
if (env.BRAIN_PROVIDER !== "ollama" || (env.OLLAMA_MAX_CONCURRENT ?? 1) < 2)
  throw new Error(
    "Set BRAIN_PROVIDER=ollama and OLLAMA_MAX_CONCURRENT=2; configure server capacity separately",
  );
const runId = `bench-parallel-${new Date().toISOString().replace(/[:.]/g, "-")}`;
let active = 0,
  peak = 0;
const tracedFetch: typeof fetch = async (input, init) => {
  active++;
  peak = Math.max(peak, active);
  try {
    return await fetch(input, init);
  } finally {
    active--;
  }
};
const brain = createBrain(env, {
  runId,
  fetch: tracedFetch,
  callLog: createFileCallLog(runId, DEFAULT_RUNS_DIR),
});
if (!(await warmUpBrain(brain)).ok) throw new Error("Warm-up failed");
peak = 0;
const calls = ["chapel", "river"].map((place) =>
  brain.think({
    purpose: "parallel-check",
    system:
      'Reply with one JSON object: {"description":"..."}. Describe the named village place in one sentence of at most twelve words.',
    messages: [{ role: "user", content: place }],
    schema: z.strictObject({ description: z.string().min(1).max(140) }),
    priority: "near",
    maxTokens: 256,
    temperature: 0,
    signal: AbortSignal.timeout(90_000),
  }),
);
const admitted = brain.stats();
const replies = await Promise.all(calls);
const result = {
  model: brain.model,
  configuredServerParallel: env.OLLAMA_NUM_PARALLEL ?? null,
  peakOverlappingFetches: peak,
  admitted,
  replies: replies.map((r) =>
    r.ok
      ? { ok: true, latencyMs: r.value.latencyMs, attempts: r.value.attempts }
      : { ok: false, error: r.error.kind },
  ),
};
const directory = `${DEFAULT_RUNS_DIR}/${runId}`;
mkdirSync(directory, { recursive: true });
writeFileSync(`${directory}/result.json`, `${JSON.stringify(result, null, 2)}\n`);
console.log(JSON.stringify(result));
console.log(`Retained ${directory}/result.json`);
if (admitted.inFlight !== 2 || peak !== 2 || replies.some((r) => !r.ok)) process.exitCode = 1;
