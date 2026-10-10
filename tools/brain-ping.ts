// `npm run brain:ping`: checks that the configured Ollama model gives a valid JSON reply (spec 078).
// Reads BRAIN_PROVIDER, OLLAMA_URL, and OLLAMA_MODEL from .env. All the work is in tools/brain/ping.ts.
import { loadEnv } from "@shared/env";
import { runBrainPing } from "./brain/ping";

process.exitCode = await runBrainPing(loadEnv(), { log: (line) => console.log(line) });
