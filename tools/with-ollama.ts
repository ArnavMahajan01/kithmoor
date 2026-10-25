// `npm run viewer:ollama`, and the `brain:ping` / `embed:ping` scripts: runs a command with Ollama up, and stops the
// Ollama it started when the command ends. Usage: tsx tools/with-ollama.ts <command> [args...]
// If Ollama is already running it is used and left alone. All the work is in tools/brain/ollama-process.ts.
import { loadEnv } from "@shared/env";
import { runWithOllama } from "./brain/ollama-process";

const [command, ...args] = process.argv.slice(2);

if (command === undefined) {
  console.error("Usage: tsx tools/with-ollama.ts <command> [args...]");
  process.exitCode = 1;
} else {
  const env = loadEnv();
  process.exitCode = await runWithOllama(command, args, {
    url: env.OLLAMA_URL,
    env: { OLLAMA_NUM_PARALLEL: String(env.OLLAMA_NUM_PARALLEL ?? 1) },
    log: (line) => console.log(`[ollama] ${line}`),
  });
}
