import { z } from "zod";
import {
  createBrain,
  createBrainQueue,
  createCachedEmbedder,
  createOllamaEmbedder,
  cosineSimilarity,
  describeBrainError,
  describeHealth,
  warmUpBrain,
  type BrainError,
} from "@brain/index";
import { createFileCallLog, DEFAULT_RUNS_DIR } from "@brain/call-log-file";
import type { Env } from "@shared/env";
import { createLogger } from "@shared/logger";

// The logic behind the two manual check scripts (`npm run brain:ping`, `npm run embed:ping`). They are in functions
// so they can be tested against a fake server; the files in tools/ only read the environment and print.

export interface PingIo {
  log(line: string): void;
}

export interface PingOptions {
  /** Where the call log is written. Default `runs`. */
  readonly runsDir?: string | undefined;
  /** Replaces the global `fetch`. For tests. */
  readonly fetch?: typeof fetch | undefined;
  /** Names the run folder. Default: a time-stamped name. */
  readonly runId?: string | undefined;
}

const PingReplySchema = z.strictObject({
  greeting: z.string().max(120).describe("One short sentence greeting a customer"),
  mood: z.enum(["cheerful", "calm", "tired", "worried"]).describe("How the baker feels"),
});

function hintFor(error: BrainError): string {
  switch (error.kind) {
    case "network":
      return "Is Ollama running? Start the app, or run `ollama serve`, and check OLLAMA_URL.";
    case "http":
      return error.status === 404
        ? "Ollama does not have that model. Run `ollama pull <model>` and check OLLAMA_MODEL."
        : "The server answered with an error; its log (the Ollama app or `ollama serve`) says more.";
    case "timeout":
      return "The model took too long. The first call loads it from disk; try again, or pick a smaller model.";
    case "invalid_output":
      return "The model's reply did not fit the format, even after one retry. Try a different or non-'thinking' model.";
    default:
      return "";
  }
}

function newRunId(): string {
  return `ping-${new Date().toISOString().replace(/[:.]/g, "-")}`;
}

/** Asks the configured Ollama for one structured reply and prints the result. Returns the exit code (0 = it worked). */
export async function runBrainPing(
  env: Env,
  io: PingIo,
  options: PingOptions = {},
): Promise<number> {
  if (env.BRAIN_PROVIDER !== "ollama") {
    io.log(
      `BRAIN_PROVIDER is "${env.BRAIN_PROVIDER}". Set BRAIN_PROVIDER=ollama and OLLAMA_MODEL in .env (see .env.example).`,
    );
    return 1;
  }
  if (env.OLLAMA_MODEL === undefined) {
    io.log(
      "OLLAMA_MODEL is not set. Pull a model (`ollama pull <model>`) and put its name in .env.",
    );
    return 1;
  }

  const runId = options.runId ?? newRunId();
  const callLog = createFileCallLog(runId, options.runsDir ?? DEFAULT_RUNS_DIR);
  const brain = createBrain(env, {
    runId,
    callLog,
    logger: createLogger("brain"),
    fetch: options.fetch,
  });

  io.log(
    `Model ${brain.model} at ${env.OLLAMA_URL}. Warming up (the first call can take a while)…`,
  );
  const health = await warmUpBrain(brain);
  io.log(`Health check ${describeHealth(health)}`);
  if (!health.ok) {
    const hint = hintFor(health.error);
    if (hint !== "") io.log(hint);
    return 1;
  }

  const reply = await brain.think({
    purpose: "ping",
    promptVersion: "ping@1",
    system: "You are Mara, a friendly baker in a small village. Answer as Mara.",
    messages: [{ role: "user", content: "A customer walks into your shop. Greet them." }],
    schema: PingReplySchema,
    priority: "player",
    temperature: 0.3,
    maxTokens: 120,
  });
  if (!reply.ok) {
    io.log(`The reply failed: ${describeBrainError(reply.error)}`);
    const hint = hintFor(reply.error);
    if (hint !== "") io.log(hint);
    if (reply.error.raw !== undefined) io.log(`The model said: ${reply.error.raw}`);
    return 1;
  }

  const { value, latencyMs, tokens, attempts } = reply.value;
  io.log(
    `Reply (valid JSON, ${attempts === 1 ? "first try" : "after one retry"}): ${JSON.stringify(value)}`,
  );
  io.log(
    `Took ${Math.round(latencyMs)} ms, ${tokens.prompt} prompt + ${tokens.completion} reply tokens.`,
  );
  io.log(`Every call is logged to ${callLog.path}`);
  return 0;
}

export const DEFAULT_SENTENCE_A = "Mara baked fresh bread in the square this morning.";
export const DEFAULT_SENTENCE_B = "Who made the loaves that people are buying?";

/** Embeds two sentences with Ollama and prints how similar they are. Returns the exit code (0 = it worked). */
export async function runEmbedPing(
  env: Env,
  a: string,
  b: string,
  io: PingIo,
  options: Pick<PingOptions, "fetch"> = {},
): Promise<number> {
  if (env.EMBED_MODEL === undefined) {
    io.log("EMBED_MODEL is not set. Run `ollama pull nomic-embed-text` and put its name in .env.");
    return 1;
  }

  // The same queue the brain uses, so embeddings wait their turn at background priority.
  const queue = createBrainQueue();
  const embedder = createCachedEmbedder(
    createOllamaEmbedder({
      url: env.OLLAMA_URL,
      model: env.EMBED_MODEL,
      schedule: queue.run,
      fetch: options.fetch,
    }),
  );

  io.log(`Embedding two sentences with ${embedder.model} at ${env.OLLAMA_URL}…`);
  const result = await embedder.embed([a, b]);
  if (!result.ok) {
    io.log(`Embedding failed: ${describeBrainError(result.error)}`);
    if (result.error.kind === "network") io.log("Is Ollama running? Check OLLAMA_URL.");
    if (result.error.kind === "http" && result.error.status === 404) {
      io.log("Ollama does not have that model. Run `ollama pull <model>` and check EMBED_MODEL.");
    }
    return 1;
  }

  const [first, second] = result.value;
  if (first === undefined || second === undefined) return 1;
  io.log(`A: ${a}`);
  io.log(`B: ${b}`);
  io.log(`Vectors have ${first.length} numbers each.`);
  io.log(
    `Cosine similarity: ${cosineSimilarity(first, second).toFixed(4)}  (1 = same meaning, 0 = unrelated)`,
  );
  return 0;
}
