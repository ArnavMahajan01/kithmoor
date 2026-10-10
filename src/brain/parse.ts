import type { ZodError, ZodType } from "zod";
import { err, ok, type Result } from "@shared/result";
import { messageOf } from "./errors";
import { clipText } from "./text";

// Never trust the model's JSON. Small models wrap answers in code fences, add a friendly sentence before or after,
// or get a field wrong; this finds the JSON object, parses it, and checks it against the schema.

/** Reasoning models may put their thinking in the text; it can contain braces that are not the answer. */
const THINK_BLOCK = /<think>[\s\S]*?<\/think>/g;

const MAX_ISSUES_SHOWN = 3;
const MAX_ERROR_LENGTH = 240;

/** The text of the first complete `{ … }` starting at `start`, or null if it is never closed. O(L). */
function sliceObject(text: string, start: number): string | null {
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < text.length; i += 1) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
    } else if (ch === '"') {
      inString = true;
    } else if (ch === "{") {
      depth += 1;
    } else if (ch === "}") {
      depth -= 1;
      if (depth === 0) return text.slice(start, i + 1);
    }
  }
  return null;
}

function describeIssues(error: ZodError): string {
  const shown = error.issues.slice(0, MAX_ISSUES_SHOWN).map((issue) => {
    const path = issue.path.map(String).join(".");
    return `${path === "" ? "(root)" : path}: ${issue.message}`;
  });
  const more = error.issues.length - shown.length;
  return clipText(`${shown.join("; ")}${more > 0 ? `; and ${more} more` : ""}`, MAX_ERROR_LENGTH);
}

/**
 * Turns the model's text into a validated value.
 *
 * 1. Drops `<think>…</think>` blocks.
 * 2. Starts at the first `{` (so leading chatter and an opening ```json fence are skipped) and stops at its matching
 *    `}` (so trailing text and a closing fence are skipped). Braces inside JSON strings are handled.
 * 3. `JSON.parse`, then `schema.safeParse`.
 *
 * On failure the error is one short, readable sentence, written so it can be sent back to the model as the retry
 * message. It never repairs the JSON or calls a model.
 *
 * Time O(L) for L characters plus the schema check, space O(L).
 */
export function parseModelOutput<T>(raw: string, schema: ZodType<T>): Result<T, string> {
  const text = raw.replace(THINK_BLOCK, "");
  const start = text.indexOf("{");
  if (start === -1) return err("The reply contains no JSON object.");

  const json = sliceObject(text, start);
  if (json === null) return err("The reply ends before its JSON object is closed.");

  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch (thrown) {
    return err(`The reply is not valid JSON (${clipText(messageOf(thrown), 80)}).`);
  }

  const checked = schema.safeParse(data);
  if (!checked.success) {
    return err(`The JSON does not match the required format: ${describeIssues(checked.error)}.`);
  }
  return ok(checked.data);
}
