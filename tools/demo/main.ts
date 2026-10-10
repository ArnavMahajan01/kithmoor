// `npm run demo`: walks the world model through one scenario and prints what happens (spec 052c).
// The real harness (`npm run sim`, phase 12) replaces this; the demo only wires up and prints.
import { USAGE, parseDemoArgs } from "./args";
import { runDemo } from "./demo";

const args = parseDemoArgs(process.argv.slice(2));
if (!args.ok) {
  console.error(args.error);
  console.error(USAGE);
  process.exitCode = 1;
} else if (args.value.help) {
  console.log(USAGE);
} else {
  console.log(runDemo(args.value.seed).join("\n"));
}
