import preact from "@preact/preset-vite";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";
import { editorFileApi } from "./tools/editor/server/file-api.ts";
import { buildCodeGraph } from "./tools/guide-map/code-graph.ts";

const CODE_GRAPH = "virtual:code-graph";
const RESOLVED_CODE_GRAPH = `\0${CODE_GRAPH}`;

/**
 * Dev server only: `import graph from "virtual:code-graph"` gives the guide map the graph of the code, built fresh
 * from the source files (tools/guide-map/code-graph.ts) and rebuilt when one of them changes.
 */
function codeGraph(): Plugin {
  let root = process.cwd();
  return {
    name: "kithmoor-code-graph",
    apply: "serve",
    configResolved(config) {
      root = config.root;
    },
    resolveId(id) {
      return id === CODE_GRAPH ? RESOLVED_CODE_GRAPH : undefined;
    },
    load(id) {
      return id === RESOLVED_CODE_GRAPH
        ? `export default ${JSON.stringify(buildCodeGraph(root))};`
        : undefined;
    },
    handleHotUpdate({ file, server }) {
      if (!/\/(src|tools)\/.*\.ts$/.test(file)) return;
      const module = server.moduleGraph.getModuleById(RESOLVED_CODE_GRAPH);
      if (module) server.moduleGraph.invalidateModule(module);
    },
  };
}

export default defineConfig({
  plugins: [preact(), codeGraph(), editorFileApi()],
  resolve: {
    // Path aliases live in tsconfig.json; Vite and Vitest both read them from there.
    tsconfigPaths: true,
  },
  worker: {
    format: "es",
  },
  build: {
    // Models and the layout/catalog files stay real files, never inlined as data: urls (spec 220d): the loader splits a
    // url into folder and file name, and a few Kenney pieces are under Vite's 4 KB inlining limit.
    assetsInlineLimit: (file) => (/\.(glb|json)$/.test(file) ? false : undefined),
    rolldownOptions: {
      output: {
        // Babylon.js in its own chunk, apart from the game's code (spec 209), so the engine stays cached across
        // game updates and its size is easy to read in the build output.
        codeSplitting: {
          groups: [
            { name: "babylon", test: /node_modules[\\/]@babylonjs[\\/]/, entriesAware: true },
          ],
        },
      },
    },
  },
  test: {
    environment: "node",
  },
});
