// `npm run sim:compare -- <runA> <runB>`: the same numbers for two runs (or two batches) and the change (spec 196).
import { compareLines, rowsIn } from "./compare";

const [a, b, ...extra] = process.argv.slice(2);
if (a === undefined || b === undefined || extra.length > 0) {
  console.error("Usage: npm run sim:compare -- <runA> <runB>   (run folders or batch folders)");
  process.exitCode = 1;
} else {
  const left = rowsIn(a);
  const right = rowsIn(b);
  if (!left.ok || !right.ok) {
    if (!left.ok) console.error(left.error);
    if (!right.ok) console.error(right.error);
    process.exitCode = 1;
  } else {
    console.log(`A: ${a} (${left.value.kind}, ${left.value.rows.length} run(s))`);
    console.log(`B: ${b} (${right.value.kind}, ${right.value.rows.length} run(s))`);
    console.log("");
    for (const line of compareLines(left.value.rows, right.value.rows)) console.log(line);
  }
}
