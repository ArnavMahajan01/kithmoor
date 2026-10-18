import { z } from "zod";

// The node names the game reads from a village scene (context/ui-context.md -> Maps, spec 217), parsed with Zod at
// the boundary: `zone:well`, `anchor:well:2`, `spawn:player-start`, … A name without a known kind is scenery.

export const MARKER_KINDS = [
  "zone",
  "spawn",
  "anchor",
  "point",
  "slot",
  "door",
  "nav",
  "block",
] as const;
export type MarkerKind = (typeof MARKER_KINDS)[number];

/** Marker kinds that are never drawn: invisible volumes the game only reads. `nav:` meshes are the ground and paths. */
export const HIDDEN_KINDS: ReadonlySet<MarkerKind> = new Set(["zone", "block"]);

/** An id's name part (src/shared/ids.ts), or a marker's number. */
const Part = z.string().regex(/^[a-z0-9_-]+$/);

const MarkerNameSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("zone"), parts: z.tuple([Part]) }),
  z.object({ kind: z.literal("spawn"), parts: z.tuple([Part]) }),
  z.object({ kind: z.literal("anchor"), parts: z.tuple([Part, z.string().regex(/^[1-9]\d*$/)]) }),
  z.object({ kind: z.literal("point"), parts: z.tuple([Part]) }),
  z.object({ kind: z.literal("slot"), parts: z.tuple([Part, z.string().regex(/^[1-9]\d*$/)]) }),
  z.object({ kind: z.literal("door"), parts: z.tuple([Part]) }),
  z.object({ kind: z.literal("nav"), parts: z.tuple([Part]) }),
  z.object({ kind: z.literal("block"), parts: z.tuple([Part]) }),
]);

export type MarkerName = z.infer<typeof MarkerNameSchema>;

export type ParsedName =
  | { readonly ok: true; readonly marker: MarkerName }
  | { readonly ok: true; readonly marker: null }
  | { readonly ok: false; readonly error: string };

const KINDS: ReadonlySet<string> = new Set(MARKER_KINDS);

/**
 * A node name: a marker, scenery (`marker: null`), or a name that starts like a marker but breaks the rules (a
 * Blender `.001` duplicate, a missing part, capitals), which is an error, never silently scenery.
 */
export function parseSceneName(name: string): ParsedName {
  const [kind = "", ...parts] = name.split(":");
  if (!KINDS.has(kind) || parts.length === 0) return { ok: true, marker: null };
  const parsed = MarkerNameSchema.safeParse({ kind, parts });
  if (!parsed.success) return { ok: false, error: `"${name}" is not a valid ${kind}: name` };
  return { ok: true, marker: parsed.data };
}
