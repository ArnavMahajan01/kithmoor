// The code graph behind the guide map's "Code graph" tab: every source file in src/ and tools/, the files it imports,
// its functions with their line numbers and first doc sentence, and which function calls which (across files too).
// Built from the code itself with the TypeScript parser (no type checking), so it is never drawn by hand and can't go
// out of date. Node-only: the dev server builds it (vite.config.ts) and hands the page the JSON.

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import ts from "typescript";

export interface CodeFunction {
  readonly name: string;
  /** 1-based line where it starts and ends. */
  readonly line: number;
  readonly endLine: number;
  readonly exported: boolean;
  /** The first sentence of its doc comment, or "". */
  readonly doc: string;
  /** Functions it calls, as "path#name", in the order first called. */
  readonly calls: readonly string[];
}

/** An exported type: an interface, or a type alias (often `z.infer` of a schema). */
export interface CodeType {
  readonly name: string;
  readonly kind: "interface" | "type";
  readonly line: number;
  /** The first sentence of its doc comment, or "". */
  readonly doc: string;
  /** Its definition as written (cut to a few thousand characters). */
  readonly text: string;
}

export interface CodeFile {
  /** Repository-relative, with forward slashes: "src/sim/scheduler.ts". */
  readonly path: string;
  readonly lines: number;
  /** The first sentence of the file's opening comment, or "". */
  readonly summary: string;
  /** Files it imports (values or types), repository-relative. */
  readonly imports: readonly string[];
  readonly functions: readonly CodeFunction[];
  /** Exported interfaces and type aliases, in file order. */
  readonly types: readonly CodeType[];
}

export interface CodeGraph {
  /** Absolute path of the repository, for editor links. */
  readonly root: string;
  readonly files: Readonly<Record<string, CodeFile>>;
}

/** The folders scanned, and the path aliases from tsconfig.json. */
const SCANNED = ["src", "tools"];
const ALIASES: Record<string, string> = {
  "@shared/": "src/shared/",
  "@content/": "src/content/",
  "@sim/": "src/sim/",
  "@brain/": "src/brain/",
  "@minds/": "src/minds/",
  "@safety/": "src/safety/",
  "@persistence/": "src/persistence/",
  "@bridge/": "src/bridge/",
  "@game/": "src/game/",
  "@ui/": "src/ui/",
};

/** Source files, not tests: `*.ts` and `*.tsx` (the Preact overlay) under the scanned folders, skipping tests and `.d.ts`. */
function sourceFiles(root: string): string[] {
  const found: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      if (name === "node_modules" || name.startsWith(".")) continue;
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (/\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) && !name.endsWith(".d.ts"))
        found.push(relative(root, full).split("\\").join("/"));
    }
  };
  for (const dir of SCANNED) if (existsSync(join(root, dir))) walk(join(root, dir));
  return found.sort();
}

function folderOf(path: string): string {
  const cut = path.lastIndexOf("/");
  return cut === -1 ? "" : path.slice(0, cut);
}

function normalize(path: string): string {
  const parts: string[] = [];
  for (const part of path.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") parts.pop();
    else parts.push(part);
  }
  return parts.join("/");
}

/** The repository file an import specifier points at, or null for a package or a file not scanned. */
export function resolveImport(
  from: string,
  specifier: string,
  known: ReadonlySet<string>,
): string | null {
  const bare = specifier.split("?")[0] ?? "";
  let base: string | null = null;
  if (bare.startsWith(".")) base = normalize(`${folderOf(from)}/${bare}`);
  else {
    const alias = Object.keys(ALIASES).find((a) => bare.startsWith(a));
    if (alias) base = `${ALIASES[alias]}${bare.slice(alias.length)}`;
  }
  if (base === null) return null;
  for (const candidate of [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    `${base}/index.ts`,
    `${base}/index.tsx`,
  ]) {
    if (known.has(candidate)) return candidate;
  }
  return null;
}

/** The first sentence of a comment's text. */
function firstSentence(text: string): string {
  const flat = text.replace(/\s+/g, " ").trim();
  // A full stop after a digit is a numbered list ("in this order: 1."), not the end of the sentence.
  const end = flat.search(/(?<!\d)[.!?](\s|$)/);
  const sentence = end === -1 ? flat : flat.slice(0, end + 1);
  return sentence.length > 240 ? `${sentence.slice(0, 239).trimEnd()}…` : sentence;
}

/** The text of the JSDoc (`/** … *\/`) right before a node, if there is one. */
function jsDocOf(node: ts.Node, text: string): string {
  const ranges = ts.getLeadingCommentRanges(text, node.getFullStart()) ?? [];
  const last = ranges.at(-1);
  if (!last) return "";
  const raw = text.slice(last.pos, last.end);
  if (!raw.startsWith("/**")) return "";
  return firstSentence(
    raw
      .replace(/^\/\*\*|\*\/$/g, "")
      .split("\n")
      .map((l) => l.replace(/^\s*\* ?/, ""))
      .join(" "),
  );
}

/**
 * The file's opening comment: the first run of `//` lines before or between its imports and the first statement after
 * them. Doc comments on that statement belong to it, not to the file.
 */
function fileSummary(source: ts.SourceFile): string {
  const text = source.getFullText();
  for (const statement of source.statements) {
    const ranges = ts.getLeadingCommentRanges(text, statement.getFullStart()) ?? [];
    const lines = ranges
      .filter((r) => r.kind === ts.SyntaxKind.SingleLineCommentTrivia)
      .map((r) => text.slice(r.pos + 2, r.end).trim());
    if (lines.length > 0) return firstSentence(lines.join(" "));
    if (!ts.isImportDeclaration(statement)) break;
  }
  return "";
}

interface Parsed {
  readonly path: string;
  readonly source: ts.SourceFile;
  /** Local name → where it was imported from: the file and the name exported there. */
  readonly bindings: Map<string, { file: string; name: string }>;
  /** Names defined in this file as functions. */
  readonly defined: Map<string, ts.Node>;
  /** `export * from` targets, and `export { a as b } from` re-exports. */
  readonly starExports: string[];
  readonly namedReExports: Map<string, { file: string; name: string }>;
  readonly imports: Set<string>;
}

function isFunctionLike(node: ts.Node | undefined): boolean {
  return node !== undefined && (ts.isArrowFunction(node) || ts.isFunctionExpression(node));
}

function hasExport(node: ts.Node): boolean {
  return (
    ts.canHaveModifiers(node) &&
    (ts.getModifiers(node) ?? []).some((m) => m.kind === ts.SyntaxKind.ExportKeyword)
  );
}

function parse(root: string, path: string, known: ReadonlySet<string>): Parsed {
  const text = readFileSync(join(root, path), "utf8");
  const kind = path.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, kind);
  const bindings = new Map<string, { file: string; name: string }>();
  const defined = new Map<string, ts.Node>();
  const starExports: string[] = [];
  const namedReExports = new Map<string, { file: string; name: string }>();
  const imports = new Set<string>();

  for (const statement of source.statements) {
    if (ts.isImportDeclaration(statement) && ts.isStringLiteral(statement.moduleSpecifier)) {
      const file = resolveImport(path, statement.moduleSpecifier.text, known);
      if (!file) continue;
      imports.add(file);
      const named = statement.importClause?.namedBindings;
      if (named && ts.isNamedImports(named)) {
        for (const element of named.elements) {
          bindings.set(element.name.text, {
            file,
            name: (element.propertyName ?? element.name).text,
          });
        }
      }
    } else if (
      ts.isExportDeclaration(statement) &&
      statement.moduleSpecifier &&
      ts.isStringLiteral(statement.moduleSpecifier)
    ) {
      const file = resolveImport(path, statement.moduleSpecifier.text, known);
      if (!file) continue;
      imports.add(file);
      if (!statement.exportClause) starExports.push(file);
      else if (ts.isNamedExports(statement.exportClause)) {
        for (const element of statement.exportClause.elements) {
          namedReExports.set(element.name.text, {
            file,
            name: (element.propertyName ?? element.name).text,
          });
        }
      }
    } else if (ts.isFunctionDeclaration(statement) && statement.name) {
      defined.set(statement.name.text, statement);
    } else if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        if (ts.isIdentifier(declaration.name) && isFunctionLike(declaration.initializer)) {
          defined.set(declaration.name.text, statement);
        }
      }
    }
  }
  return { path, source, bindings, defined, starExports, namedReExports, imports };
}

/** Builds the graph for the repository at `root`. Time O(size of the code). */
export function buildCodeGraph(root: string): CodeGraph {
  const paths = sourceFiles(root);
  const known = new Set(paths);
  const parsed = new Map(paths.map((p) => [p, parse(root, p, known)]));

  // Where an exported name is really defined, following `export *` and `export { } from` chains.
  const definedAt = (file: string, name: string, seen = new Set<string>()): string | null => {
    if (seen.has(file)) return null;
    seen.add(file);
    const p = parsed.get(file);
    if (!p) return null;
    if (p.defined.has(name)) return `${file}#${name}`;
    const named = p.namedReExports.get(name);
    if (named) return definedAt(named.file, named.name, seen);
    for (const star of p.starExports) {
      const hit = definedAt(star, name, seen);
      if (hit) return hit;
    }
    return null;
  };

  const files: Record<string, CodeFile> = {};
  for (const p of parsed.values()) {
    const text = p.source.getFullText();
    const line = (pos: number) => p.source.getLineAndCharacterOfPosition(pos).line + 1;
    const functions: CodeFunction[] = [];
    for (const [name, node] of p.defined) {
      const calls: string[] = [];
      const visit = (n: ts.Node) => {
        if (ts.isCallExpression(n) || ts.isNewExpression(n)) {
          const callee = n.expression;
          if (ts.isIdentifier(callee)) {
            const local = callee.text;
            let target: string | null = null;
            if (p.defined.has(local) && local !== name) target = `${p.path}#${local}`;
            else {
              const bound = p.bindings.get(local);
              if (bound) target = definedAt(bound.file, bound.name);
            }
            if (target && !calls.includes(target)) calls.push(target);
          }
        }
        ts.forEachChild(n, visit);
      };
      visit(node);
      functions.push({
        name,
        line: line(node.getStart(p.source)),
        endLine: line(node.getEnd()),
        exported: hasExport(node),
        doc: jsDocOf(node, text),
        calls,
      });
    }
    functions.sort((a, b) => a.line - b.line);
    const types: CodeType[] = [];
    for (const statement of p.source.statements) {
      const isInterface = ts.isInterfaceDeclaration(statement);
      if ((!isInterface && !ts.isTypeAliasDeclaration(statement)) || !hasExport(statement))
        continue;
      const raw = statement.getText(p.source);
      types.push({
        name: statement.name.text,
        kind: isInterface ? "interface" : "type",
        line: line(statement.getStart(p.source)),
        doc: jsDocOf(statement, text),
        text: raw.length > 3000 ? `${raw.slice(0, 2999)}…` : raw,
      });
    }
    files[p.path] = {
      path: p.path,
      lines: text.split("\n").length,
      summary: fileSummary(p.source),
      imports: [...p.imports].sort(),
      functions,
      types,
    };
  }
  return { root, files };
}
