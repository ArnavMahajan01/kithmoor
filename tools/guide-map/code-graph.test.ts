import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildCodeGraph, resolveImport } from "./code-graph";
import {
  callersOf,
  chainLayout,
  fileLayout,
  focusFiles,
  guideGraph,
  layers,
  MAX_FILES_DRAWN,
} from "./guide-graph";
import { editorHref } from "./graph-view";

const graph = buildCodeGraph(process.cwd());

/** Every guide file, as "guides/<folder>/<file>.md". */
function guides(): string[] {
  return readdirSync("guides", { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .flatMap((d) =>
      readdirSync(`guides/${d.name}`)
        .filter((f) => f.endsWith(".md"))
        .map((f) => `guides/${d.name}/${f}`),
    );
}

describe("the code graph", () => {
  it("has every source file, not the tests", () => {
    expect(graph.files["src/sim/scheduler.ts"]).toBeDefined();
    expect(graph.files["tools/sim-cli/runner.ts"]).toBeDefined();
    expect(Object.keys(graph.files).some((p) => /\.test\.tsx?$/.test(p))).toBe(false);
  });

  it("reads Preact components too (.tsx), and follows imports of them", () => {
    const panel = graph.files["src/ui/components/panel.tsx"];
    expect(panel?.functions.map((f) => f.name)).toContain("Panel");
    const known = new Set(Object.keys(graph.files));
    expect(resolveImport("src/ui/app.tsx", "./components/toast", known)).toBe(
      "src/ui/components/toast.tsx",
    );
  });

  it("resolves relative imports and path aliases to files", () => {
    const known = new Set(Object.keys(graph.files));
    expect(resolveImport("src/sim/scheduler.ts", "./clock", known)).toBe("src/sim/clock.ts");
    expect(resolveImport("tools/sim-cli/runner.ts", "@sim/scheduler", known)).toBe(
      "src/sim/scheduler.ts",
    );
    expect(resolveImport("src/minds/index.ts", "zod", known)).toBeNull();
    expect(graph.files["src/sim/scheduler.ts"]?.imports).toContain("src/sim/clock.ts");
  });

  it("finds functions with their lines and first doc sentence", () => {
    const tick = graph.files["src/sim/scheduler.ts"]?.functions.find((f) => f.name === "tick");
    expect(tick?.exported).toBe(true);
    expect(tick?.doc).toMatch(/^Moves the clock forward/);
    const source = readFileSync("src/sim/scheduler.ts", "utf8").split("\n");
    expect(source[(tick?.line ?? 1) - 1]).toContain("export function tick");
  });

  it("follows calls across files, through re-exports", () => {
    const tick = graph.files["src/sim/scheduler.ts"]?.functions.find((f) => f.name === "tick");
    expect(tick?.calls).toContain("src/sim/mystery/timeline.ts#runTimeline");
    expect(tick?.calls).toContain("src/sim/scheduler.ts#finishedActors");
    expect(callersOf(graph).get("src/sim/scheduler.ts#tick")).toContain(
      "tools/sim-cli/runner.ts#runSim",
    );
  });

  it("links a file to the editor at a line", () => {
    expect(editorHref("/a b", "src/x.ts", 12)).toBe("vscode://file/a%20b/src/x.ts:12");
  });
});

describe("a guide's code graph", () => {
  it("draws every guide that links to source, without throwing", () => {
    for (const path of guides()) {
      const text = readFileSync(path, "utf8");
      const gg = guideGraph(text, path, graph);
      if (focusFiles(text, path, graph).length > 0)
        expect(gg.nodes.length, path).toBeGreaterThan(0);
    }
  });

  it("puts the guide's files in the middle, users on the left and what they use on the right", () => {
    const path = "guides/02-world-model/09-time-and-thinking.md";
    const gg = guideGraph(readFileSync(path, "utf8"), path, graph);
    const x = (role: string) => gg.nodes.filter((n) => n.role === role).map((n) => n.x);
    expect(Math.max(...x("usedBy"))).toBeLessThan(Math.min(...x("focus")));
    expect(Math.max(...x("focus"))).toBeLessThan(Math.min(...x("uses")));
    expect(gg.headers?.map((h) => h.text)).toContain("This guide's files");
  });

  it("shows folders for a guide with many files, and a folder opens into its files", () => {
    const path = "guides/04-brain/00-overview.md";
    const text = readFileSync(path, "utf8");
    expect(focusFiles(text, path, graph).length).toBeGreaterThan(MAX_FILES_DRAWN);
    const folders = guideGraph(text, path, graph);
    expect(folders.level).toBe("folders");
    expect(folders.nodes.every((n) => n.id.startsWith("dir:"))).toBe(true);
    // Every box fits inside the picture.
    for (const n of folders.nodes) expect(n.x + n.w, n.id).toBeLessThanOrEqual(folders.width);
    const opened = guideGraph(text, path, graph, "src/brain/adapters");
    expect(opened.level).toBe("files");
    expect(
      opened.nodes
        .filter((n) => n.role === "focus")
        .every((n) => n.id.startsWith("src/brain/adapters/")),
    ).toBe(true);
  });

  it("puts a caller to the left of what it calls, even with a cycle", () => {
    const columns = layers(
      ["a", "b", "c"],
      [
        { from: "a", to: "b" },
        { from: "b", to: "c" },
        { from: "c", to: "a" },
      ],
    );
    expect(columns.get("a")).toBeLessThan(columns.get("c") ?? 0);
    const file = graph.files["src/sim/scheduler.ts"];
    if (!file) throw new Error("no scheduler");
    const inside = fileLayout(file);
    const at = (name: string) => inside.nodes.find((n) => n.id.endsWith(`#${name}`))?.x ?? 0;
    expect(at("tick")).toBeLessThan(at("finishedActors"));
  });

  it("chains a walkthrough's functions in order, with one arrow per step", () => {
    const chain = chainLayout(["a#x", "b#y", "b#y", "c#z"], (id) => ({ label: id, sub: "" }));
    expect(chain.nodes.map((n) => n.id)).toEqual(["a#x", "b#y", "c#z"]);
    expect(chain.edges).toHaveLength(2);
  });
});
