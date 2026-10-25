import type { NpcProfile } from "@sim/npc-profile";
import { createLogger, type Logger } from "@shared/logger";
import { checkBlocklist } from "./blocklist";
import type { FilterObserver, FilterVerdict } from "./types";
const DEFAULT_FALLBACK = "Hmm. Never mind.";
export function npcFallback(profile: Pick<NpcProfile, "fallbackLine">): string {
  const line = profile.fallbackLine ?? DEFAULT_FALLBACK;
  return checkBlocklist(line).allowed ? line : DEFAULT_FALLBACK;
}
/** Check every string in a schema-validated output, including planned speech and narration. O(output size × list). */
export function inspectNpcOutput(
  value: unknown,
  profile: Pick<NpcProfile, "id" | "fallbackLine">,
  options: { logger?: Logger | undefined; onFilterHit?: FilterObserver | undefined } = {},
): FilterVerdict {
  function inspect(value: unknown, kind: "speech" | "thought"): FilterVerdict {
    if (typeof value === "string") {
      const verdict = checkBlocklist(value);
      if (!verdict.allowed) {
        const hit = {
          direction: "output" as const,
          kind,
          npcId: profile.id,
          category: verdict.category ?? "content",
        };
        (options.logger ?? createLogger("safety")).info(
          `npc output blocked (${hit.npcId}, ${hit.category})`,
        );
        options.onFilterHit?.(hit);
      }
      return verdict;
    }
    if (Array.isArray(value)) {
      for (const item of value) {
        const result = inspect(item, kind);
        if (!result.allowed) return result;
      }
    } else if (value !== null && typeof value === "object") {
      for (const [key, item] of Object.entries(value)) {
        const result = inspect(
          item,
          ["thought", "intent", "activity"].includes(key) ? "thought" : kind,
        );
        if (!result.allowed) return result;
      }
    }
    return { allowed: true };
  }
  const verdict = inspect(value, "speech");
  return verdict.allowed ? verdict : { ...verdict, replacement: npcFallback(profile) };
}
