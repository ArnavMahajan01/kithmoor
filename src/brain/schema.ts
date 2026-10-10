import { z, type ZodType } from "zod";

// Turns an output schema into JSON Schema so a model server can constrain its decoding to it.
//
// What local model servers (Ollama, llama.cpp grammars) cannot handle, and what we do about it:
// - `$ref` / `$defs` / `definitions`: shared or recursive pieces. We ask Zod to inline everything and to throw on
//   cycles, and throw if a `$ref` still appears. So recursive schemas and `z.lazy` are not allowed in model output.
// - `$schema` and `$id`: metadata some converters reject. Removed.
// - `examples`: ignored by servers and just costs tokens. Removed.
// - Anything with no JSON Schema form (dates, bigints, sets, maps, `z.custom`): Zod throws
//   (`unrepresentable: "throw"`), so the mistake shows up the first time the schema is used.
// - `.transform`, `.refine` and `.pipe` do not throw: the model is told the shape of the input side, and the
//   checks run when the reply is parsed. The model never sees them, so keep model schemas free of them and do
//   extra checks in code after parsing.
// Everything else, including descriptions, enums, `maxLength`, `maxItems`, and `additionalProperties: false`, is kept.

export type JsonSchema = Readonly<Record<string, unknown>>;

/** Keys removed from every schema node (never from a property that happens to have the same name). */
const STRIPPED_KEYWORDS: ReadonlySet<string> = new Set([
  "$schema",
  "$id",
  "$defs",
  "definitions",
  "examples",
]);

/** Keywords whose value is data, not a schema, so it is copied as it is. */
const DATA_KEYWORDS: ReadonlySet<string> = new Set(["enum", "const", "default", "required"]);

/** Keywords whose value maps names to schemas. The names are never stripped. */
const SCHEMA_MAP_KEYWORDS: ReadonlySet<string> = new Set(["properties", "patternProperties"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function cleanNode(node: unknown, path: string): unknown {
  if (Array.isArray(node)) return node.map((item, index) => cleanNode(item, `${path}/${index}`));
  if (!isRecord(node)) return node;

  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(node)) {
    if (key === "$ref") {
      throw new Error(`Output schema has a $ref at ${path || "/"}; model servers need it inlined`);
    }
    if (STRIPPED_KEYWORDS.has(key)) continue;
    if (DATA_KEYWORDS.has(key)) {
      cleaned[key] = value;
    } else if (SCHEMA_MAP_KEYWORDS.has(key) && isRecord(value)) {
      cleaned[key] = Object.fromEntries(
        Object.entries(value).map(([name, schema]) => [
          name,
          cleanNode(schema, `${path}/${key}/${name}`),
        ]),
      );
    } else {
      cleaned[key] = cleanNode(value, `${path}/${key}`);
    }
  }
  return cleaned;
}

const cache = new WeakMap<ZodType, JsonSchema>();

/**
 * The JSON Schema for a model's reply. The schema describes what the model should write, so it is generated from
 * the schema's input side (a field with a default is optional for the model). Results are cached per schema object.
 *
 * Throws if the schema cannot be expressed in the subset above: that is a bug in the schema, found the first time
 * it is used.
 *
 * Time O(S) for S nodes in the schema on the first call, O(1) after; space O(S).
 */
export function toJsonSchema(schema: ZodType): JsonSchema {
  const cached = cache.get(schema);
  if (cached !== undefined) return cached;

  const generated = z.toJSONSchema(schema, {
    target: "draft-07",
    io: "input",
    unrepresentable: "throw",
    cycles: "throw",
    reused: "inline",
  });
  const cleaned = cleanNode(generated, "");
  if (!isRecord(cleaned)) throw new Error("Output schema did not produce a JSON Schema object");

  cache.set(schema, cleaned);
  return cleaned;
}
