// `npm run sim -- [options]`: the headless harness (phase 12). Runs the village in the terminal, prints a transcript
// and a summary per day, and writes the run's folder under runs/. All the work is in cli.ts; options in args.ts.
import { createInterface } from "node:readline/promises";
import { loadEnv } from "@shared/env";
import { USAGE, parseSimArgs } from "./args";
import { simulate } from "./cli";
import { lineReader } from "./interactive";
import { keepAwake } from "./keep-awake";
import { useColor } from "./transcript";

const args = parseSimArgs(process.argv.slice(2));
if (!args.ok) {
  console.error(args.error);
  console.error(USAGE);
  process.exitCode = 1;
} else if (args.value.help) {
  console.log(USAGE);
} else {
  const env = loadEnv();
  // A real model runs for hours; don't let the machine sleep under it (keep-awake.ts).
  if (args.value.replay === undefined && (args.value.brain ?? env.BRAIN_PROVIDER) === "ollama")
    keepAwake();
  const stop = new AbortController();
  process.once("SIGINT", () => {
    console.log("\nStopping at the next stop (Ctrl-C again to quit at once)…");
    stop.abort();
    process.once("SIGINT", () => process.exit(130));
  });
  const readline = args.value.interactive
    ? createInterface({ input: process.stdin, terminal: false })
    : undefined;
  const result = await simulate(args.value, {
    print: (text) => console.log(text),
    env,
    color: useColor(process.stdout, process.env),
    signal: stop.signal,
    readLine: readline ? lineReader(readline, (text) => process.stdout.write(text)) : undefined,
  });
  readline?.close();
  process.exitCode = result.code;
}
