// Draws the "Code graph" tab as HTML and SVG: the guide's files (guide-graph.ts), a legend that says how to read it,
// and, for the file clicked, its functions with what each calls and what calls it. Pure: the page wires up clicks
// and hovers (main.ts). Every function and file links to the editor at its line.

import type { CodeGraph } from "./code-graph";
import {
  callersOf,
  edgePath,
  fileLayout,
  functionIndex,
  type GuideGraph,
  type Layout,
} from "./guide-graph";
import { escapeHtml, renderInline } from "./markdown";

/** Doc text with `code` shown as code (and nothing turned into links). */
const docHtml = (text: string) => renderInline(text, () => null);

/** A link that opens the file in VS Code at a line. */
export function editorHref(root: string, path: string, line = 1): string {
  return `vscode://file${encodeURI(`${root}/${path}`)}:${line}`;
}

export interface GraphUi {
  /** The file opened into its functions, or null. */
  readonly file: string | null;
  /** The folder opened from the folder view, or null. */
  readonly folder: string | null;
  readonly zoom: number;
}

export const EMPTY_GRAPH_UI: GraphUi = { file: null, folder: null, zoom: 1 };

const short = (id: string) => {
  const [path = "", name = ""] = id.split("#");
  return name
    ? `${path.split("/").at(-1)?.replace(/\.ts$/, "")}.${name}`
    : (path.split("/").at(-1) ?? id);
};

/** An SVG drawing of a layout. `lit` boxes glow (the walkthrough's current step). */
export function drawLayout(
  layout: Layout,
  options: {
    zoom?: number;
    lit?: ReadonlySet<string>;
    idAttr?: string;
    tips?: (id: string) => string;
  } = {},
): string {
  const zoom = options.zoom ?? 1;
  const attr = options.idAttr ?? "data-gnode";
  const byId = new Map(layout.nodes.map((n) => [n.id, n]));
  const edges = layout.edges
    .map((e) => {
      const a = byId.get(e.from);
      const b = byId.get(e.to);
      if (!a || !b) return "";
      const lit = options.lit?.has(e.from) && options.lit.has(e.to) ? " lit" : "";
      return `<path class="edge${lit}" data-from="${escapeHtml(e.from)}" data-to="${escapeHtml(e.to)}" d="${edgePath(a, b)}" marker-end="url(#arrow)"/>`;
    })
    .join("");
  const nodes = layout.nodes
    .map((n) => {
      const lit = options.lit?.has(n.id) ? " lit" : "";
      const tip = options.tips?.(n.id) ?? "";
      const label = n.label.length > 26 ? `${n.label.slice(0, 25)}…` : n.label;
      const sub = n.sub.length > 34 ? `…${n.sub.slice(-33)}` : n.sub;
      return `<g class="gnode ${n.role}${lit}" ${attr}="${escapeHtml(n.id)}" transform="translate(${n.x},${n.y})">
        <title>${escapeHtml(tip || n.id)}</title>
        <rect width="${n.w}" height="${n.h}" rx="9"/>
        <text x="12" y="20" class="glabel">${escapeHtml(label)}</text>
        <text x="12" y="37" class="gsub">${escapeHtml(sub)}</text>
      </g>`;
    })
    .join("");
  return `<svg class="graph" viewBox="0 0 ${layout.width} ${layout.height}" width="${Math.round(layout.width * zoom)}" height="${Math.round(layout.height * zoom)}" xmlns="http://www.w3.org/2000/svg">
    <defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z"/></marker></defs>
    ${(layout.headers ?? []).map((h) => `<text class="ghead" x="${h.x}" y="22" text-anchor="middle">${escapeHtml(h.text)}</text>`).join("")}
    <g class="edges">${edges}</g><g class="nodes">${nodes}</g></svg>`;
}

function legend(gg: GuideGraph): string {
  if (gg.level === "folders") {
    return `<p class="graph-help">This guide covers many files, so each box is a <b>folder</b>. An arrow from one folder to another means
      something in the first <b>uses</b> something in the second. <b>Click a folder</b> to see its files.</p>`;
  }
  return `<p class="graph-help">
      <span class="key focus"></span> files this guide explains
      <span class="key usedBy"></span> files that use them (left)
      <span class="key uses"></span> files they use (right).
      An arrow means <b>uses</b> (imports from). <b>Hover</b> a box to light up its arrows; <b>click</b> it to see its functions.
    </p>`;
}

/** The file panel: what the file is for, its functions as a little graph, and each function's calls both ways. */
function filePanel(path: string, graph: CodeGraph): string {
  const file = graph.files[path];
  if (!file) return "";
  const index = functionIndex(graph);
  const callers = callersOf(graph);
  const own = new Set(file.functions.map((f) => `${path}#${f.name}`));
  const chip = (id: string) => {
    const fn = index.get(id);
    const target = fn?.file ?? "";
    return `<button class="fchip" data-gfile="${escapeHtml(target)}" title="${escapeHtml(fn?.doc ?? id)}">${escapeHtml(short(id))}</button>`;
  };
  const rows = file.functions
    .map((fn) => {
      const id = `${path}#${fn.name}`;
      const out = fn.calls.filter((c) => !own.has(c));
      const inside = fn.calls.filter((c) => own.has(c));
      const from = (callers.get(id) ?? []).filter((c) => !own.has(c));
      return `<li id="fn-${escapeHtml(fn.name)}">
        <div class="fhead"><a class="fname" href="${editorHref(graph.root, path, fn.line)}" title="Open in VS Code">${escapeHtml(fn.name)}</a>
          <span class="muted small">line ${fn.line}${fn.exported ? " · exported" : " · only used in this file"}</span></div>
        ${fn.doc ? `<div class="fdoc">${docHtml(fn.doc)}</div>` : ""}
        ${inside.length ? `<div class="frow"><span>calls here →</span> ${inside.map((c) => `<code>${escapeHtml(c.split("#")[1] ?? c)}</code>`).join(" ")}</div>` : ""}
        ${out.length ? `<div class="frow"><span>calls →</span> ${out.map(chip).join(" ")}</div>` : ""}
        ${from.length ? `<div class="frow"><span>← called by</span> ${from.slice(0, 12).map(chip).join(" ")}${from.length > 12 ? ` <span class="muted small">+${from.length - 12} more</span>` : ""}</div>` : ""}
      </li>`;
    })
    .join("");
  const inner =
    file.functions.length > 1 ? drawLayout(fileLayout(file), { idAttr: "data-gfn" }) : "";
  return `<section class="file-panel">
      <div class="fp-head">
        <h3>${escapeHtml(path.split("/").at(-1) ?? path)} <span class="muted small">${escapeHtml(path)} · ${file.lines} lines</span></h3>
        <a class="open" href="${editorHref(graph.root, path)}">Open in VS Code ↗</a>
        <button data-gclose="1">Close ✕</button>
      </div>
      ${file.summary ? `<p class="fsum">${docHtml(file.summary)}</p>` : ""}
      ${inner ? `<p class="graph-help">Inside the file: an arrow means one function <b>calls</b> another. Blue boxes are exported (other files can use them); grey ones are helpers only this file uses. Click one to jump to it below.</p><div class="graph-scroll small">${inner}</div>` : ""}
      ${file.functions.length ? `<ol class="fns">${rows}</ol>` : '<p class="muted">No functions: this file holds data or types.</p>'}
    </section>`;
}

/** The whole Code graph tab for one guide. */
export function renderGraphTab(gg: GuideGraph, graph: CodeGraph, ui: GraphUi): string {
  if (gg.nodes.length === 0) {
    return `<p class="muted">This guide links to no source files in <code>src/</code> or <code>tools/</code>, so there is nothing to draw.</p>`;
  }
  const tips = (id: string) =>
    id.startsWith("dir:") ? id.slice(4) : `${id}\n${graph.files[id]?.summary ?? ""}`;
  const focusCount = gg.nodes.filter((n) => n.role === "focus").length;
  const caption =
    gg.level === "folders"
      ? `${gg.nodes.length} folders`
      : `${focusCount} file${focusCount === 1 ? "" : "s"} explained here${gg.hiddenUsedBy + gg.hiddenUses > 0 ? ` · ${gg.hiddenUsedBy} more files use them and ${gg.hiddenUses} more are used, not drawn` : ""}`;
  return `
    <div class="graph-bar">
      ${ui.folder ? `<button data-gfolder="">← all folders</button> <b>${escapeHtml(ui.folder)}</b>` : ""}
      <span class="muted">${escapeHtml(caption)}</span>
      <span class="zoom"><button data-gzoom="-">−</button><button data-gzoom="1">100%</button><button data-gzoom="+">+</button></span>
    </div>
    ${legend(gg)}
    <div class="graph-scroll">${drawLayout(gg, { zoom: ui.zoom, tips })}</div>
    ${ui.file ? filePanel(ui.file, graph) : `<p class="muted small">${gg.level === "folders" ? "Click a folder to see its files." : "Click a file to open it into its functions."}</p>`}`;
}
