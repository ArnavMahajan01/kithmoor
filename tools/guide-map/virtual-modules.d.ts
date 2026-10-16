// The code graph the dev server builds for the guide map (vite.config.ts → tools/guide-map/code-graph.ts).
declare module "virtual:code-graph" {
  const graph: import("./code-graph").CodeGraph;
  export default graph;
}
