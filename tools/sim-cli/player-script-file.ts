import { readFileSync } from "node:fs";
import { err, type Result } from "@shared/result";
import { parsePlayerScript, type PlayerScript } from "./player-script";

// Reading a player script from a file (Node only; player-script.ts itself has no file access, so the guide map can
// use it in the browser).

/** Reads and parses a script file. */
export function readPlayerScript(path: string): Result<PlayerScript, string> {
  let text: string;
  try {
    text = readFileSync(path, "utf8");
  } catch (thrown) {
    return err(
      `could not read ${path}: ${thrown instanceof Error ? thrown.message : String(thrown)}`,
    );
  }
  const parsed = parsePlayerScript(text);
  return parsed.ok ? parsed : err(`${path}: ${parsed.error}`);
}
