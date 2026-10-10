import { appendFileSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { err, type Result } from "@shared/result";
import { formatCallLogLine, parseCallLog, type CallLogEntry, type CallLogger } from "./call-log";
import { messageOf } from "./errors";

// The Node-only half of the call log: JSON lines in `runs/<runId>/calls.jsonl`. It lives in its own file so the
// browser build, which imports the rest of src/brain, never pulls in `node:fs`. Browsers use the memory log.

export const DEFAULT_RUNS_DIR = "runs";

export interface FileCallLog extends CallLogger {
  /** Where the log is written, such as `runs/ping-1/calls.jsonl`. */
  readonly path: string;
}

/**
 * Appends one JSON line per call to `<dir>/<runId>/calls.jsonl`, creating the folder on first use. Writes are
 * synchronous, so lines are in order and none are lost if the process stops. O(size of the entry) per entry.
 */
export function createFileCallLog(runId: string, dir: string = DEFAULT_RUNS_DIR): FileCallLog {
  if (!/^[A-Za-z0-9._-]+$/.test(runId)) {
    throw new Error(`Invalid run id "${runId}": use letters, digits, ".", "_" and "-" only`);
  }
  const folder = join(dir, runId);
  const path = join(folder, "calls.jsonl");
  let folderReady = false;

  return {
    path,
    append(entry: CallLogEntry) {
      if (!folderReady) {
        mkdirSync(folder, { recursive: true });
        folderReady = true;
      }
      appendFileSync(path, `${formatCallLogLine(entry)}\n`);
    },
  };
}

/** Reads a `calls.jsonl` file into entries. A missing file or a damaged line is an error, not an exception. */
export function readCallLogFile(path: string): Result<CallLogEntry[], string> {
  let text: string;
  try {
    text = readFileSync(path, "utf8");
  } catch (thrown) {
    return err(`could not read ${path}: ${messageOf(thrown)}`);
  }
  return parseCallLog(text);
}
