// Draws the "Types & examples" tab: for each file a guide explains, the types it defines (interfaces and type aliases),
// each shown as written in the code beside a real example value (samples.ts), so a shape like `WorldState` can be
// read next to an actual world. Pure: the page passes in the graph, the guide's files and the examples.

import type { CodeGraph } from "./code-graph";
import { editorHref } from "./graph-view";
import { escapeHtml, renderInline } from "./markdown";
import { trimSample } from "./samples";

/** How many of a guide's types have an example, out of all of them. */
export function exampleCoverage(
  files: readonly string[],
  graph: CodeGraph,
  examples: Readonly<Record<string, unknown>>,
): { withExample: number; total: number } {
  let total = 0;
  let withExample = 0;
  for (const path of files) {
    for (const t of graph.files[path]?.types ?? []) {
      total += 1;
      if (`${path}#${t.name}` in examples) withExample += 1;
    }
  }
  return { withExample, total };
}

/**
 * An example as JSON. A big value (a whole world) shows one line per field with what's inside summarised, so its
 * shape fits on screen; the full value opens below.
 */
function exampleBlock(value: unknown): string {
  const big = JSON.stringify(value).length > 5000;
  const shown = JSON.stringify(trimSample(value, 0, big ? 2 : 4), null, 2);
  const more = big
    ? `<details class="more"><summary>Show more of it</summary><pre class="example"><code>${escapeHtml(JSON.stringify(trimSample(value), null, 2))}</code></pre></details>`
    : "";
  return `<pre class="example"><code>${escapeHtml(shown)}</code></pre>${more}`;
}

export function renderTypesTab(
  files: readonly string[],
  graph: CodeGraph,
  examples: Readonly<Record<string, unknown>> | null,
): string {
  const withTypes = files.filter((p) => (graph.files[p]?.types.length ?? 0) > 0);
  if (withTypes.length === 0) {
    return '<p class="muted">The files this guide explains define no exported types: they hold functions or data.</p>';
  }
  const doc = (text: string) => renderInline(text, () => null);
  const sections = withTypes
    .map((path, i) => {
      const file = graph.files[path];
      if (!file) return "";
      const types = file.types
        .map((t) => {
          const key = `${path}#${t.name}`;
          const example =
            examples === null
              ? '<p class="muted small">Building the examples (running the village for two days)…</p>'
              : key in examples
                ? exampleBlock(examples[key])
                : `<p class="muted small">No example: ${t.kind === "interface" && /Options|Context|Prompt$/.test(t.name) ? "it's a set of options passed to a function, not a value the game keeps" : "it's a helper type (a function, a union of names, or a part of another type), or not worth a sample"}.</p>`;
          return `<article class="type">
              <div class="type-head">
                <a class="tname" href="${editorHref(graph.root, path, t.line)}" title="Open in VS Code">${escapeHtml(t.name)}</a>
                <span class="muted small">${t.kind} · line ${t.line}</span>
              </div>
              ${t.doc ? `<p class="tdoc">${doc(t.doc)}</p>` : ""}
              <div class="type-cols">
                <div><h5>How it's defined</h5><pre class="def"><code>${escapeHtml(t.text)}</code></pre></div>
                <div><h5>A real example</h5>${example}</div>
              </div>
            </article>`;
        })
        .join("");
      return `<details class="type-file"${i < 2 ? " open" : ""}>
          <summary><b>${escapeHtml(path.split("/").at(-1) ?? path)}</b> <span class="muted small">${escapeHtml(path)} · ${file.types.length} type${file.types.length === 1 ? "" : "s"}</span></summary>
          ${types}
        </details>`;
    })
    .join("");
  const cover = examples ? exampleCoverage(withTypes, graph, examples) : null;
  return `<p class="graph-help">The shapes this guide's files define, each beside a <b>real value</b> from the game: the examples come
      from one run of the village (two days, the offline villagers, the scripted player asking about the relic) and a few direct calls.
      Long lists and big records are shortened (“… 12 more”).${cover ? ` ${cover.withExample} of ${cover.total} types here have an example.` : ""}</p>
    ${sections}`;
}
