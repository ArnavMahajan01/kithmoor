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
  process.exitCode = await runWithOllama(command, args, {
    url: loadEnv().OLLAMA_URL,
    log: (line) => console.log(`[ollama] ${line}`),
  });
}
