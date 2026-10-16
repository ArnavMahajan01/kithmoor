// What the "Code graph" tab draws for one guide. The files the guide links to are the focus; around them, the files
// that use them (on the left) and the files they use (on the right), so an arrow always means "uses" and mostly runs
// left to right. Clicking a file opens it into its functions and their calls. Pure: graph and guide text in, boxes and
// lines out (with positions), so it can be tested without a page.

import type { CodeFile, CodeGraph } from "./code-graph";
import { resolveLink } from "./links";

export type NodeRole = "focus" | "usedBy" | "uses";

export interface GraphNode {
  readonly id: string;
  /** What is written in the box: a file name, or a function name. */
  readonly label: string;
  /** The smaller line under it: a folder, or a line number. */
  readonly sub: string;
  readonly role: NodeRole;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface GraphEdge {
  readonly from: string;
  readonly to: string;
}

export interface Layout {
  readonly nodes: readonly GraphNode[];
  readonly edges: readonly GraphEdge[];
  readonly width: number;
  readonly height: number;
  /** Titles above columns, by x position of the column's middle. */
  readonly headers?: readonly { readonly x: number; readonly text: string }[];
}

export interface GuideGraph extends Layout {
  /** `folders` when the guide covers too many files to draw one by one: each box is then a folder. */
  readonly level: "files" | "folders";
  /** The folder this picture is limited to, when one was opened from the folder view. */
  readonly folder: string | null;
  /** Files the guide links to that aren't source files in the graph (tests, folders, data). */
  readonly unlisted: readonly string[];
  /** Neighbouring files left out to keep the picture readable. */
  readonly hiddenUsedBy: number;
  readonly hiddenUses: number;
}

/** How many neighbouring files to show on each side. */
export const NEIGHBOURS_SHOWN = 6;

/** Above this many files, a guide's picture shows folders instead, and a folder opens into its files. */
export const MAX_FILES_DRAWN = 16;

const NODE_W = 210;
const NODE_H = 48;
const GAP_X = 90;
const GAP_Y = 18;
const PAD = 24;
const FOCUS: NodeRole = "focus";
const USES: NodeRole = "uses";
/** Room above the boxes for column titles. */
const HEAD = 30;
/** Room on the right for arrows that loop round within a column. */
const LOOP_ROOM = 70;

/** Every link target in a markdown text, resolved from the file it is in. O(length). */
export function linkedPaths(markdown: string, fromPath: string): string[] {
  const out: string[] = [];
  for (const match of markdown.matchAll(/\]\(([^)\s]+)\)/g)) {
    const link = resolveLink(fromPath, match[1] ?? "");
    if (link.kind === "file" && !out.includes(link.path)) out.push(link.path);
  }
  return out;
}

/**
 * The source files a guide is about: each linked `.ts` file in the graph, and the files directly inside a linked folder
 * (not its subfolders, so a link to `tools/` doesn't pull in every tool). Linked tests count as the file they test.
 * In link order.
 */
export function focusFiles(markdown: string, fromPath: string, graph: CodeGraph): string[] {
  const focus: string[] = [];
  const add = (path: string) => {
    if (graph.files[path] && !focus.includes(path)) focus.push(path);
  };
  for (const path of linkedPaths(markdown, fromPath)) {
    if (path.endsWith(".test.ts")) add(path.replace(/\.test\.ts$/, ".ts"));
    else if (path.endsWith(".ts")) add(path);
    else {
      const folder = path.replace(/\/$/, "");
      for (const file of Object.keys(graph.files).sort())
        if (file.startsWith(`${folder}/`) && !file.slice(folder.length + 1).includes("/"))
          add(file);
    }
  }
  return focus;
}

/** Who imports each file. O(F + I). */
export function importersOf(graph: CodeGraph): Map<string, string[]> {
  const by = new Map<string, string[]>();
  for (const file of Object.values(graph.files)) {
    for (const target of file.imports) by.set(target, [...(by.get(target) ?? []), file.path]);
  }
  return by;
}

/**
 * Columns for a set of nodes and "uses" edges: a node that uses another sits to its left. Cycles are broken by
 * capping the number of passes. Returns each node's column from 0. O(N · E).
 */
export function layers(ids: readonly string[], edges: readonly GraphEdge[]): Map<string, number> {
  const column = new Map(ids.map((id) => [id, 0]));
  for (let pass = 0; pass < ids.length; pass++) {
    let moved = false;
    for (const { from, to } of edges) {
      const need = (column.get(from) ?? 0) + 1;
      if ((column.get(to) ?? 0) < need && need < ids.length) {
        column.set(to, need);
        moved = true;
      }
    }
    if (!moved) break;
  }
  return column;
}

/**
 * Positions boxes column by column. Within a column, nodes are ordered by the average row of what they connect to in
 * the column before (two sweeps), which keeps most lines from crossing. O(N log N · sweeps).
 */
export function place(
  columns: readonly (readonly { id: string; label: string; sub: string; role: NodeRole }[])[],
  edges: readonly GraphEdge[],
  size: { w: number; h: number } = { w: NODE_W, h: NODE_H },
): Layout {
  // Empty columns (a layer nothing landed in) take no room.
  const order = columns.filter((c) => c.length > 0).map((c) => [...c]);
  const rowOf = new Map<string, number>();
  const remember = () => order.forEach((col) => col.forEach((n, i) => rowOf.set(n.id, i)));
  remember();
  const linked = (id: string) =>
    edges.flatMap((e) => (e.from === id ? [e.to] : e.to === id ? [e.from] : []));
  for (let sweep = 0; sweep < 2; sweep++) {
    for (let c = 1; c < order.length; c++) {
      const before = new Set((order[c - 1] ?? []).map((n) => n.id));
      const score = (id: string) => {
        const rows = linked(id)
          .filter((other) => before.has(other))
          .map((other) => rowOf.get(other) ?? 0);
        return rows.length ? rows.reduce((a, b) => a + b, 0) / rows.length : (rowOf.get(id) ?? 0);
      };
      order[c]?.sort((a, b) => score(a.id) - score(b.id));
      remember();
    }
  }
  const tallest = Math.max(1, ...order.map((c) => c.length));
  const height = PAD * 2 + HEAD + tallest * size.h + (tallest - 1) * GAP_Y;
  const nodes: GraphNode[] = [];
  order.forEach((col, c) => {
    const colHeight = col.length * size.h + Math.max(0, col.length - 1) * GAP_Y;
    const top = HEAD + (height - HEAD - colHeight) / 2;
    col.forEach((n, r) =>
      nodes.push({
        ...n,
        x: PAD + c * (size.w + GAP_X),
        y: top + r * (size.h + GAP_Y),
        w: size.w,
        h: size.h,
      }),
    );
  });
  const used = order.length;
  return {
    nodes,
    edges,
    width: PAD * 2 + used * size.w + Math.max(0, used - 1) * GAP_X + LOOP_ROOM,
    height,
  };
}

const fileName = (path: string) => path.split("/").at(-1) ?? path;
const fileBox = (file: CodeFile, role: NodeRole) => ({
  id: file.path,
  label: fileName(file.path),
  sub: `${file.path.split("/").slice(0, -1).join("/")} · ${file.functions.length} fn`,
  role,
});

/**
 * The picture for one guide: its files in the middle, who uses them on the left, what they use on the right. A guide
 * with more than `MAX_FILES_DRAWN` files shows its folders instead (`folderGraph`); `folder` limits it to one of them.
 */
export function guideGraph(
  markdown: string,
  fromPath: string,
  graph: CodeGraph,
  folder: string | null = null,
): GuideGraph {
  const all = focusFiles(markdown, fromPath, graph);
  if (folder === null && all.length > MAX_FILES_DRAWN) return folderGraph(all, graph);
  const focus = folder === null ? all : all.filter((p) => folderOf(p) === folder);
  const focusSet = new Set(focus);
  const importers = importersOf(graph);
  const score = new Map<string, { usedBy: number; uses: number }>();
  for (const path of focus) {
    for (const target of graph.files[path]?.imports ?? []) {
      if (focusSet.has(target)) continue;
      const s = score.get(target) ?? { usedBy: 0, uses: 0 };
      score.set(target, { ...s, uses: s.uses + 1 });
    }
    for (const source of importers.get(path) ?? []) {
      if (focusSet.has(source)) continue;
      const s = score.get(source) ?? { usedBy: 0, uses: 0 };
      score.set(source, { ...s, usedBy: s.usedBy + 1 });
    }
  }
  const pick = (side: "usedBy" | "uses") => {
    const all = [...score.entries()]
      .filter(([, s]) => s[side] > 0 && (side === "uses" || s.uses === 0))
      .sort((a, b) => b[1][side] - a[1][side] || a[0].localeCompare(b[0]))
      .map(([path]) => path);
    return {
      shown: all.slice(0, NEIGHBOURS_SHOWN),
      hidden: Math.max(0, all.length - NEIGHBOURS_SHOWN),
    };
  };
  const usedBy = pick("usedBy");
  const uses = pick("uses");

  const edges: GraphEdge[] = [];
  for (const path of [...focus, ...usedBy.shown]) {
    for (const target of graph.files[path]?.imports ?? []) {
      const fromFocus = focusSet.has(path);
      if (focusSet.has(target) || (fromFocus && uses.shown.includes(target)))
        edges.push({ from: path, to: target });
    }
  }
  const inner = layers(
    focus,
    edges.filter((e) => focusSet.has(e.from) && focusSet.has(e.to)),
  );
  const depth = Math.max(0, ...inner.values());
  const columns: { id: string; label: string; sub: string; role: NodeRole }[][] = [];
  const box = (path: string, role: NodeRole) => {
    const file = graph.files[path];
    return file ? [fileBox(file, role)] : [];
  };
  columns.push(usedBy.shown.flatMap((p) => box(p, "usedBy")));
  for (let c = 0; c <= depth; c++)
    columns.push(focus.filter((p) => inner.get(p) === c).flatMap((p) => box(p, "focus")));
  columns.push(uses.shown.flatMap((p) => box(p, "uses")));

  const kept = columns.filter((c) => c.length > 0);
  const layout = place(kept, edges);
  const middleOf = (c: number) => PAD + c * (NODE_W + GAP_X) + NODE_W / 2;
  const headers: { x: number; text: string }[] = [];
  let firstFocus = -1;
  kept.forEach((col, c) => {
    const role = col[0]?.role;
    if (role === "usedBy") headers.push({ x: middleOf(c), text: "Files that use them" });
    else if (role === "uses") headers.push({ x: middleOf(c), text: "Files they use" });
    else if (firstFocus === -1) firstFocus = c;
  });
  const lastFocus = kept.reduce((last, col, c) => (col[0]?.role === "focus" ? c : last), -1);
  if (firstFocus !== -1)
    headers.push({
      x: (middleOf(firstFocus) + middleOf(lastFocus)) / 2,
      text: "This guide's files",
    });
  const unlisted = linkedPaths(markdown, fromPath).filter(
    (p) => !focusSet.has(p) && !focusSet.has(p.replace(/\.test\.ts$/, ".ts")) && p.endsWith(".ts"),
  );
  return {
    ...layout,
    headers,
    level: "files",
    folder,
    unlisted,
    hiddenUsedBy: usedBy.hidden,
    hiddenUses: uses.hidden,
  };
}

const folderOf = (path: string) => path.split("/").slice(0, -1).join("/");

/** One box per folder of the guide's files, with an arrow where any file in one uses any file in another. */
export function folderGraph(focus: readonly string[], graph: CodeGraph): GuideGraph {
  const folders = [...new Set(focus.map(folderOf))];
  const count = (f: string) => focus.filter((p) => folderOf(p) === f).length;
  const edges: GraphEdge[] = [];
  for (const path of focus) {
    for (const target of graph.files[path]?.imports ?? []) {
      const from = `dir:${folderOf(path)}`;
      const to = `dir:${folderOf(target)}`;
      if (
        from !== to &&
        folders.includes(folderOf(target)) &&
        !edges.some((e) => e.from === from && e.to === to)
      )
        edges.push({ from, to });
    }
  }
  const ids = folders.map((f) => `dir:${f}`);
  const column = layers(ids, edges);
  const depth = Math.max(0, ...column.values());
  const columns = Array.from({ length: depth + 1 }, (_, c) =>
    folders
      .filter((f) => column.get(`dir:${f}`) === c)
      .map((f) => ({
        id: `dir:${f}`,
        label: `${f.split("/").at(-1) ?? f}/`,
        sub: `${f} · ${count(f)} file${count(f) === 1 ? "" : "s"}`,
        role: FOCUS,
      })),
  );
  return {
    ...place(columns, edges),
    level: "folders",
    folder: null,
    unlisted: [],
    hiddenUsedBy: 0,
    hiddenUses: 0,
  };
}

/** Every function in the graph by its "path#name" id. */
export function functionIndex(
  graph: CodeGraph,
): Map<
  string,
  { file: string; name: string; line: number; doc: string; calls: readonly string[] }
> {
  const index = new Map<
    string,
    { file: string; name: string; line: number; doc: string; calls: readonly string[] }
  >();
  for (const file of Object.values(graph.files)) {
    for (const fn of file.functions)
      index.set(`${file.path}#${fn.name}`, { file: file.path, ...fn });
  }
  return index;
}

/** Who calls each function ("path#name" → callers). O(total calls). */
export function callersOf(graph: CodeGraph): Map<string, string[]> {
  const by = new Map<string, string[]>();
  for (const file of Object.values(graph.files)) {
    for (const fn of file.functions) {
      for (const callee of fn.calls)
        by.set(callee, [...(by.get(callee) ?? []), `${file.path}#${fn.name}`]);
    }
  }
  return by;
}

/**
 * The inside of one file: its functions, a caller to the left of what it calls. Calls to other files are not boxes
 * here; the page lists them beside each function. O(F · C).
 */
export function fileLayout(file: CodeFile): Layout {
  const ids = file.functions.map((f) => `${file.path}#${f.name}`);
  const own = new Set(ids);
  const edges: GraphEdge[] = file.functions.flatMap((f) =>
    f.calls.filter((c) => own.has(c)).map((c) => ({ from: `${file.path}#${f.name}`, to: c })),
  );
  const column = layers(ids, edges);
  const depth = Math.max(0, ...column.values());
  const columns = Array.from({ length: depth + 1 }, (_, c) =>
    file.functions
      .filter((f) => column.get(`${file.path}#${f.name}`) === c)
      .map((f) => ({
        id: `${file.path}#${f.name}`,
        label: f.name,
        sub: `line ${f.line}${f.exported ? " · exported" : ""}`,
        role: f.exported ? FOCUS : USES,
      })),
  );
  return place(columns, edges, { w: 190, h: 44 });
}

/**
 * A chain of functions in the order a walkthrough visits them, one column each, with an arrow from each to the next
 * that is different. O(S).
 */
export function chainLayout(
  ids: readonly string[],
  label: (id: string) => { label: string; sub: string },
): Layout {
  const unique = ids.filter((id, i) => ids.indexOf(id) === i);
  const edges: GraphEdge[] = [];
  for (let i = 1; i < ids.length; i++) {
    const from = ids[i - 1];
    const to = ids[i];
    if (from && to && from !== to && !edges.some((e) => e.from === from && e.to === to))
      edges.push({ from, to });
  }
  // One column, top to bottom: it fits beside the step text however many functions there are.
  return place([unique.map((id) => ({ id, ...label(id), role: FOCUS }))], edges, {
    w: 230,
    h: 44,
  });
}

/** An SVG path from the right of one box to the left of another, curving round when it goes backwards. */
export function edgePath(a: GraphNode, b: GraphNode): string {
  if (b.x > a.x + a.w) {
    const x1 = a.x + a.w;
    const y1 = a.y + a.h / 2;
    const x2 = b.x;
    const y2 = b.y + b.h / 2;
    const mid = (x1 + x2) / 2;
    return `M${x1},${y1} C${mid},${y1} ${mid},${y2} ${x2},${y2}`;
  }
  if (Math.abs(a.x - b.x) < 1 && b.y > a.y && b.y - (a.y + a.h) < 40) {
    // Same column, the next box down: straight down.
    const x = a.x + a.w / 2;
    return `M${x},${a.y + a.h} L${x},${b.y}`;
  }
  if (Math.abs(a.x - b.x) < 1) {
    // Same column, further away: a loop out to the right.
    const x = a.x + a.w;
    const y1 = a.y + a.h / 2;
    const y2 = b.y + b.h / 2;
    const bulge = x + 40 + Math.abs(y2 - y1) / 6;
    return `M${x},${y1} C${bulge},${y1} ${bulge},${y2} ${x},${y2}`;
  }
  // Backwards (a cycle): out of the bottom of one and into the bottom of the other.
  const x1 = a.x + a.w / 2;
  const y1 = a.y + a.h;
  const x2 = b.x + b.w / 2;
  const y2 = b.y + b.h;
  const low = Math.max(y1, y2) + 40;
  return `M${x1},${y1} C${x1},${low} ${x2},${low} ${x2},${y2}`;
}
