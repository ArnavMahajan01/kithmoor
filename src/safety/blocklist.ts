import type { ContentFilter, FilterVerdict } from "./types";
/** A focused first pass, not a comprehensive moderation policy. Keep ordinary village words out of this list. */
export const BLOCKLIST = [
  { term: "nigger", category: "hate" },
  { term: "faggot", category: "hate" },
  { term: "porn", category: "explicit" },
  { term: "pornography", category: "explicit" },
  { term: "blowjob", category: "explicit" },
  { term: "fuck", category: "explicit" },
  { term: "motherfucker", category: "explicit" },
  { term: "cunt", category: "explicit" },
] as const;
const LEET: Readonly<Record<string, string>> = {
  "0": "o",
  "1": "i",
  "3": "e",
  "4": "a",
  "5": "s",
  "7": "t",
  "@": "a",
  $: "s",
  "!": "i",
};
/** O(text length). Compatibility/diacritic folding, zero-width removal and basic leetspeak. */
export function normalizeFilterText(text: string): string {
  return text
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[\p{M}\p{Cf}]/gu, "")
    .replace(/[013457@$]/g, (char) => LEET[char] ?? char)
    .replace(/(?<=[a-z])!(?=[a-z])/g, "i");
}
const patterns = BLOCKLIST.map(({ term, category }) => ({
  category,
  expression: new RegExp(
    `(?:^|[^a-z0-9])${[...term].map((char) => `${char}+`).join("[^a-z0-9]*")}(?:s|ing|ed|ers?)?(?=$|[^a-z0-9])`,
    "u",
  ),
}));
/** O(T × B) for text length T and the deliberately short B-entry list. No network or model calls. */
export function checkBlocklist(text: string): FilterVerdict {
  const normalized = normalizeFilterText(text);
  const hit = patterns.find((pattern) => pattern.expression.test(normalized));
  return hit ? { allowed: false, category: hit.category } : { allowed: true };
}
export function createBlocklistFilter(): ContentFilter {
  return { check: (text) => Promise.resolve(checkBlocklist(text)) };
}
