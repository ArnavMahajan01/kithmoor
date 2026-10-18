// What the editor's file API answers on and what it may touch (spec 220e). Shared by the server (file-api.ts, Node)
// and the editor page (api.ts, browser), so it imports nothing.

export const API_PREFIX = "/__editor";

/** What the editor may touch, relative to the repo root: a folder (and everything in it) or one file. */
export const ALLOWED_PATHS = [
  "assets/maps",
  "assets/models",
  "assets/third-party",
  "assets/CREDITS.md",
  "tools/art",
] as const;
