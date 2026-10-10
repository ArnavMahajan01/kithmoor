// `npm run ollama:stop`: stops any Ollama server on this machine. Normally unnecessary, because `with-ollama` stops
// the one it starts. Use it if a crash (or `kill -9`) left one behind, or to quit one started by the Ollama app.
import { stopAllOllama } from "./brain/ollama-process";

const outcome = await stopAllOllama();
console.log(
  outcome === "stopped"
    ? "Ollama stopped."
    : outcome === "none"
      ? "Ollama was not running."
      : "Could not stop Ollama (is `pkill` available?).",
);
process.exitCode = outcome === "failed" ? 1 : 0;
