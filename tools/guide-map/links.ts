// Where a link inside a markdown file goes, worked out from the file it is in. Paths are relative to the repository
// root ("guides/02-world-model/02-clock.md"). Pure, so the page and the tests share it.

export type ResolvedLink =
  | { readonly kind: "doc"; readonly path: string; readonly anchor: string }
  | { readonly kind: "anchor"; readonly anchor: string }
  | { readonly kind: "external"; readonly href: string }
  | { readonly kind: "file"; readonly path: string };

/** Joins a folder and a relative path, folding "." and "..". Never climbs above the root. O(parts). */
export function joinPath(folder: string, relative: string): string {
  const parts = folder ? folder.split("/") : [];
  for (const part of relative.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") parts.pop();
    else parts.push(part);
  }
  return parts.join("/");
}

function folderOf(path: string): string {
  const cut = path.lastIndexOf("/");
  return cut === -1 ? "" : path.slice(0, cut);
}

/**
 * A link written in `fromPath`: another markdown file the page can show (`doc`), a heading in this one (`anchor`),
 * a web address (`external`), or any other file in the repository, such as source code (`file`).
 */
export function resolveLink(fromPath: string, href: string): ResolvedLink {
  if (/^[a-z]+:/i.test(href)) return { kind: "external", href };
  if (href.startsWith("#")) return { kind: "anchor", anchor: href.slice(1) };
  const [target = "", anchor = ""] = href.split("#");
  const path = joinPath(folderOf(fromPath), target);
  if (path.endsWith(".md")) return { kind: "doc", path, anchor };
  return { kind: "file", path: path || fromPath };
}

/** The page address for a document and an optional heading. */
export function docHash(path: string, anchor = ""): string {
  return `#/doc/${path}${anchor ? `::${anchor}` : ""}`;
}

/** Reads a page address back: the story (home) or a document with an optional heading. */
export function parseHash(hash: string): { readonly path: string | null; readonly anchor: string } {
  const match = /^#\/doc\/(.+)$/.exec(hash);
  if (!match) return { path: null, anchor: "" };
  const [path = "", anchor = ""] = decodeURIComponent(match[1] ?? "").split("::");
  return { path, anchor };
}
