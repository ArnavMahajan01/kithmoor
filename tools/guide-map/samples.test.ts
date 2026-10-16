import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildCodeGraph } from "./code-graph";
import { focusFiles } from "./guide-graph";
import { samples, trimSample } from "./samples";
import { exampleCoverage, renderTypesTab } from "./types-view";

const graph = buildCodeGraph(process.cwd());

describe("type examples", () => {
  it("every example names a type the code really exports", async () => {
    const examples = await samples();
    const missing = Object.keys(examples).filter((key) => {
      const [path = "", name = ""] = key.split("#");
      return !graph.files[path]?.types.some((t) => t.name === name);
    });
    expect(missing).toEqual([]);
  });

  it("examples are plain data, and the key ones exist", async () => {
    const examples = await samples();
    for (const [key, value] of Object.entries(examples)) {
      expect(() => JSON.stringify(value), key).not.toThrow();
    }
    for (const key of [
      "src/sim/world.ts#WorldState",
      "src/sim/npc-state.ts#NpcState",
      "src/sim/memory/types.ts#MemoryRecord",
      "src/sim/events.ts#WorldEvent",
      "src/brain/call-log.ts#CallLogEntry",
      "tools/sim-cli/report.ts#RunReport",
    ])
      expect(examples[key], key).toBeDefined();
  });

  it("shortens long lists and big records but keeps the shape", () => {
    expect(trimSample([1, 2, 3, 4, 5])).toEqual([1, 2, 3, "… 2 more"]);
    const big = Object.fromEntries(Array.from({ length: 15 }, (_, i) => [`k${i}`, i]));
    expect(trimSample(big)).toMatchObject({ k0: 0, k14: 14 });
    expect(trimSample({ inner: big })).toMatchObject({ inner: { k0: 0, k11: 11, "…": "3 more" } });
    expect(trimSample({ a: { b: { c: { d: { e: 1 } } } } })).toEqual({
      a: { b: { c: { d: "{… 1 fields}" } } },
    });
  });

  it("the world-state guide shows WorldState beside a real world", async () => {
    const examples = await samples();
    const path = "guides/02-world-model/06-world-state.md";
    const html = renderTypesTab(
      focusFiles(readFileSync(path, "utf8"), path, graph),
      graph,
      examples,
    );
    expect(html).toContain(">WorldState<");
    expect(html).toContain("&quot;rngState&quot;");
  });

  it("draws the tab for every guide", async () => {
    const examples = await samples();
    let covered = 0;
    let total = 0;
    for (const dir of readdirSync("guides", { withFileTypes: true }).filter((d) =>
      d.isDirectory(),
    )) {
      for (const file of readdirSync(`guides/${dir.name}`).filter((f) => f.endsWith(".md"))) {
        const path = `guides/${dir.name}/${file}`;
        const files = focusFiles(readFileSync(path, "utf8"), path, graph);
        expect(() => renderTypesTab(files, graph, examples), path).not.toThrow();
        const c = exampleCoverage(files, graph, examples);
        covered += c.withExample;
        total += c.total;
      }
    }
    expect(covered).toBeGreaterThan(0);
    expect(total).toBeGreaterThan(covered);
  });
});
