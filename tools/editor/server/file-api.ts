// The map editor's file API (spec 220e; the `map-editor` skill): a Vite dev-server plugin (`apply: "serve"`, so it
// never exists in a build) that lets the editor page read and write files in the repo, but only inside a few folders,
// and run a fixed list of commands with their output streamed back. Every path is resolved against the repo root and
// must stay inside an allowed folder, also after following symlinks; anything else is refused with 403.
import { spawn } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  statSync,
  writeFileSync,
} from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import type { Plugin } from "vite";
import { ALLOWED_PATHS, API_PREFIX } from "./file-api-paths.ts";

const inside = (rel: string) =>
  ALLOWED_PATHS.some((allowed) => rel === allowed || rel.startsWith(`${allowed}/`));

const posix = (p: string) => p.split(sep).join("/");

/**
 * The absolute path for a repo-relative path the editor asked for, or null if it isn't allowed: empty, absolute, a
 * NUL byte, outside the allowed folders, or (after following symlinks) leading out of them. A path that doesn't exist
 * yet is checked through its nearest existing parent. Time O(D) for D path segments.
 */
export function resolveAllowed(root: string, rel: string): string | null {
  if (!rel || isAbsolute(rel) || rel.includes("\0") || rel.includes("\\")) return null;
  const full = resolve(root, rel);
  const fromRoot = posix(relative(root, full));
  if (fromRoot.startsWith("..") || !inside(fromRoot)) return null;
  // Follow symlinks: the nearest part of the path that exists must really be inside an allowed path (or be one of
  // their parent folders, when the allowed folder itself doesn't exist yet).
  let probe = full;
  while (!existsSync(probe)) probe = dirname(probe);
  const real = posix(relative(realpathSync(root), realpathSync(probe)));
  if (real.startsWith("..")) return null;
  const ok = real === "" || inside(real) || ALLOWED_PATHS.some((a) => a.startsWith(`${real}/`));
  return ok ? full : null;
}

/** The commands the editor may run, by name: npm scripts with checked arguments. */
export function commandFor(name: string, args: readonly string[]): [string, string[]] | null {
  const names = args.every((a) => /^[a-z0-9][a-z0-9-]*$/.test(a));
  if (!names) return null;
  switch (name) {
    case "art:build":
      return ["npm", ["run", "--silent", "art:build", "--", ...args]];
    case "art:check":
      return args.length === 0 ? ["npm", ["run", "--silent", "art:check"]] : null;
    case "map:check":
      return args.length === 0 ? ["npm", ["run", "--silent", "map:check"]] : null;
    // The import (220j): one staging folder name, the request is a file in it.
    case "import:inspect":
    case "import:commit":
      return args.length === 1
        ? ["npm", ["run", "--silent", "import:model", "--", name.slice("import:".length), args[0]!]]
        : null;
    default:
      return null;
  }
}

const TYPES: Readonly<Record<string, string>> = {
  ".json": "application/json",
  ".md": "text/markdown; charset=utf-8",
  ".py": "text/x-python; charset=utf-8",
  ".png": "image/png",
  ".glb": "model/gltf-binary",
  ".bin": "application/octet-stream",
};

function send(
  res: ServerResponse,
  status: number,
  body: string | Buffer,
  type = "text/plain; charset=utf-8",
): void {
  res.statusCode = status;
  res.setHeader("Content-Type", type);
  res.setHeader("Cache-Control", "no-store");
  res.end(body);
}

function readBody(req: IncomingMessage, limit = 64 * 1024 * 1024): Promise<Buffer> {
  return new Promise((done, fail) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > limit) {
        fail(new Error("body too large"));
        req.destroy();
      } else chunks.push(chunk);
    });
    req.on("end", () => done(Buffer.concat(chunks)));
    req.on("error", fail);
  });
}

/** Writes through a temporary file and a rename, so a reader never sees half a file. */
function writeAtomic(path: string, data: Buffer): void {
  mkdirSync(dirname(path), { recursive: true });
  const temp = `${path}.${process.pid}.tmp`;
  writeFileSync(temp, data);
  renameSync(temp, path);
}

export interface FileApiOptions {
  readonly root: string;
  /** Opens a file with the system's default app (Open in Blender); replaceable in tests. */
  readonly open?: (path: string) => void;
}

function openWithSystem(path: string): void {
  const command =
    process.platform === "darwin" ? "open" : process.platform === "win32" ? "explorer" : "xdg-open";
  spawn(command, [path], { detached: true, stdio: "ignore" }).unref();
}

/** The request handler, separate from Vite so it can be tested on a plain Node server. */
export function fileApiHandler(options: FileApiOptions) {
  const { root } = options;
  const open = options.open ?? openWithSystem;
  return async (req: IncomingMessage, res: ServerResponse, next: () => void): Promise<void> => {
    const url = new URL(req.url ?? "/", "http://editor");
    if (!url.pathname.startsWith(API_PREFIX)) return next();
    const route = url.pathname.slice(API_PREFIX.length);
    try {
      if (route === "/file" || route === "/list" || route === "/open") {
        const rel = url.searchParams.get("path") ?? "";
        const full = resolveAllowed(root, rel);
        if (!full) return send(res, 403, `not allowed: ${rel}`);
        if (route === "/file" && req.method === "GET") {
          if (!existsSync(full) || !statSync(full).isFile())
            return send(res, 404, `no such file: ${rel}`);
          return send(
            res,
            200,
            readFileSync(full),
            TYPES[extname(full)] ?? "application/octet-stream",
          );
        }
        if (route === "/file" && req.method === "PUT") {
          writeAtomic(full, await readBody(req));
          return send(res, 200, "saved");
        }
        if (route === "/list" && req.method === "GET") {
          if (!existsSync(full) || !statSync(full).isDirectory())
            return send(res, 200, "[]", TYPES[".json"]);
          const entries = readdirSync(full, { withFileTypes: true })
            .filter((e) => !e.name.startsWith("."))
            .map((e) => {
              const stat = statSync(join(full, e.name));
              return {
                name: e.name,
                dir: e.isDirectory(),
                size: stat.size,
                modified: stat.mtimeMs,
              };
            })
            .sort((a, b) => a.name.localeCompare(b.name));
          return send(res, 200, JSON.stringify(entries), TYPES[".json"]);
        }
        if (route === "/open" && req.method === "POST") {
          if (!existsSync(full)) return send(res, 404, `no such file: ${rel}`);
          open(full);
          return send(res, 200, "opened");
        }
      }
      if (route === "/run" && req.method === "POST") {
        const body = JSON.parse((await readBody(req, 64 * 1024)).toString("utf8")) as {
          command?: unknown;
          args?: unknown;
        };
        const args = Array.isArray(body.args) ? body.args.map(String) : [];
        const command = typeof body.command === "string" ? commandFor(body.command, args) : null;
        if (!command) return send(res, 403, "command not allowed");
        res.statusCode = 200;
        res.setHeader("Content-Type", "text/plain; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");
        const child = spawn(command[0], command[1], { cwd: root, env: process.env });
        child.stdout.on("data", (chunk: Buffer) => res.write(chunk));
        child.stderr.on("data", (chunk: Buffer) => res.write(chunk));
        child.on("close", (code) => res.end(`\n[exit ${code ?? "?"}]\n`));
        child.on("error", (error) => res.end(`\n[failed: ${error.message}]\n`));
        return;
      }
      return send(res, 404, `unknown editor route ${req.method ?? ""} ${route}`);
    } catch (error) {
      return send(res, 500, error instanceof Error ? error.message : String(error));
    }
  };
}

/** The Vite plugin: the file API on the dev server only. */
export function editorFileApi(): Plugin {
  let root = process.cwd();
  return {
    name: "kithmoor-editor-file-api",
    apply: "serve",
    configResolved(config) {
      root = config.root;
    },
    configureServer(server) {
      const handle = fileApiHandler({ root });
      server.middlewares.use((req, res, next) => void handle(req, res, next));
    },
  };
}
