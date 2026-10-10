// `npm run embed:ping -- [--a "text"] [--b "text"]`: embeds two sentences with Ollama and prints their cosine
// similarity (spec 091). Reads OLLAMA_URL and EMBED_MODEL from .env. All the work is in tools/brain/ping.ts.
import { parseArgs } from "node:util";
import { z } from "zod";
import { loadEnv } from "@shared/env";
import { DEFAULT_SENTENCE_A, DEFAULT_SENTENCE_B, runEmbedPing } from "./brain/ping";

const USAGE = 'Usage: npm run embed:ping -- [--a "first sentence"] [--b "second sentence"]';
const ArgsSchema = z.object({
  a: z.string().min(1).default(DEFAULT_SENTENCE_A),
  b: z.string().min(1).default(DEFAULT_SENTENCE_B),
});

try {
  const { values } = parseArgs({
    args: process.argv.slice(2),
    options: { a: { type: "string" }, b: { type: "string" } },
    strict: true,
    allowPositionals: false,
  });
  const args = ArgsSchema.safeParse(values);
  if (!args.success) {
    console.error(z.prettifyError(args.error));
    console.error(USAGE);
    process.exitCode = 1;
  } else {
    process.exitCode = await runEmbedPing(loadEnv(), args.data.a, args.data.b, {
      log: (line) => console.log(line),
    });
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  console.error(USAGE);
  process.exitCode = 1;
}
