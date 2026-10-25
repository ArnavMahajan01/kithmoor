// Local repeat-latency observation, not a quality benchmark or proof of backend cache hits.
import { mkdirSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { z } from "zod";
import { createBrain, warmUpBrain } from "@brain/index";
import { createFileCallLog, DEFAULT_RUNS_DIR } from "@brain/call-log-file";
import { STARTER_NPCS, MARA } from "@content/npcs";
import { createCast } from "@minds/cast";
import { PlayerReplySchema } from "@minds/conversation/schema";
import { turnContext } from "@minds/conversation/turns";
import { buildReplyPrompt, REPLY_PROMPT_VERSION } from "@minds/prompts/turn";
import { buildNames } from "@sim/perception-text";
import { startConversation, speakInConversation } from "@sim/conversation/session";
import { loadEnv } from "@shared/env";
import { startingWorld } from "@bridge/starting-world";

const { values } = parseArgs({
  options: {
    label: { type: "string", default: "observation" },
    iterations: { type: "string", default: "6" },
    probe: { type: "boolean", default: false },
  },
});
const label = z
  .string()
  .regex(/^[a-z0-9-]+$/)
  .parse(values.label);
const iterations = z.coerce.number().int().min(2).max(20).parse(values.iterations);
const env = loadEnv();
if (env.BRAIN_PROVIDER !== "ollama")
  throw new Error("This benchmark needs the configured local Ollama model");
const runId = `bench-prefix-${label}-${new Date().toISOString().replace(/[:.]/g, "-")}`;
const brain = createBrain(env, {
  runId,
  callLog: createFileCallLog(runId, DEFAULT_RUNS_DIR),
  maxConcurrent: 1,
});
const health = await warmUpBrain(brain);
if (!health.ok) throw new Error("Model warm-up/health check failed");
const initial = startingWorld(42, "stolen-relic"),
  cast = createCast(STARTER_NPCS);
const placed = {
  ...initial,
  npcs: { ...initial.npcs, [MARA]: { ...initial.npcs[MARA]!, location: initial.player.location } },
};
const started = startConversation(placed, "player", [MARA], placed.player.location);
const spoken = speakInConversation(
  started.world,
  started.conversationId,
  "player",
  "Good morning.",
);
if (!spoken.ok) throw new Error("Cannot construct benchmark conversation");
const world = spoken.value.world,
  conversation = world.conversations[started.conversationId]!;
const context = turnContext(world, conversation, MARA, cast, buildNames(world, STARTER_NPCS));
const prompt = buildReplyPrompt(context);
const changed = buildReplyPrompt({
  ...context,
  placeName: "The Chapel",
  state: { ...context.state, energy: 0 },
});
let sharedSystemChars = 0;
while (
  sharedSystemChars < Math.min(prompt.system.length, changed.system.length) &&
  prompt.system[sharedSystemChars] === changed.system[sharedSystemChars]
)
  sharedSystemChars++;
const rows: {
  ok: boolean;
  latencyMs: number | null;
  attempts: number | null;
  error: string | null;
}[] = [];
for (let i = 0; i < iterations; i++) {
  const request = {
    purpose: "bench-prefix",
    promptVersion: REPLY_PROMPT_VERSION,
    system: prompt.system,
    messages: prompt.messages,
    priority: "player" as const,
    temperature: 0,
    signal: AbortSignal.timeout(90_000),
  };
  // Probe isolates prompt-processing/repeated-request effects with a tiny constrained response. It is not NPC latency.
  const result = values.probe
    ? await brain.think({
        ...request,
        schema: z.strictObject({ ok: z.literal(true) }),
        maxTokens: 20,
      })
    : await brain.think({ ...request, schema: PlayerReplySchema, maxTokens: 160 });
  rows.push(
    result.ok
      ? {
          ok: true,
          latencyMs: result.value.latencyMs,
          attempts: result.value.attempts,
          error: null,
        }
      : { ok: false, latencyMs: null, attempts: null, error: result.error.kind },
  );
  console.log(
    `${i + 1}: ${result.ok ? `${Math.round(result.value.latencyMs)} ms, attempts ${result.value.attempts}` : result.error.kind}`,
  );
}
const repeated = rows
  .slice(1)
  .flatMap((row) => (row.latencyMs === null ? [] : [row.latencyMs]))
  .sort((a, b) => a - b);
const middle = Math.floor(repeated.length / 2);
const median = repeated.length
  ? repeated.length % 2
    ? repeated[middle]!
    : (repeated[middle - 1]! + repeated[middle]!) / 2
  : null;
const result = {
  model: brain.model,
  promptVersion: REPLY_PROMPT_VERSION,
  mode: values.probe ? "latency-only constrained probe" : "NPC reply schema",
  systemStableAcrossPlaceAndEnergy: prompt.system === changed.system,
  sharedSystemChars,
  systemChars: prompt.system.length,
  firstMs: rows[0]?.latencyMs ?? null,
  repeatedMedianMs: median,
  rows,
};
const dir = `${DEFAULT_RUNS_DIR}/${runId}`;
mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}/result.json`, JSON.stringify(result, null, 2));
console.log(JSON.stringify(result));
console.log(
  `Recorded ${dir}/result.json. Total latency does not expose server KV-cache hit counters.`,
);
if (rows.some((row) => !row.ok)) process.exitCode = 1;
