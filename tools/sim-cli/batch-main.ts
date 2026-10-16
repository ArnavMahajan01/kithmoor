// `npm run sim:batch -- --seeds 1..10 --days 30`: the same run over several seeds, then one table (spec 195).
import { loadEnv } from "@shared/env";
import { BATCH_USAGE, parseBatchArgs, runBatch } from "./batch";
import { keepAwake } from "./keep-awake";

const args = parseBatchArgs(process.argv.slice(2));
if (!args.ok) {
  console.error(args.error);
  console.error(BATCH_USAGE);
  process.exitCode = 1;
} else if (args.value.help) {
  console.log(BATCH_USAGE);
} else {
  const env = loadEnv();
  if ((args.value.brain ?? env.BRAIN_PROVIDER) === "ollama") keepAwake();
  const stop = new AbortController();
  process.once("SIGINT", () => {
    console.log("\nStopping after this run…");
    stop.abort();
    process.once("SIGINT", () => process.exit(130));
  });
  const result = await runBatch(args.value, {
    print: (text) => console.log(text),
    env,
    color: false,
    signal: stop.signal,
  });
  process.exitCode = result.code;
}
