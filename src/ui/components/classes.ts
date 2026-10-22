/** Joins class names, skipping the ones that are false or missing. O(n) in the number of names. */
export function cx(...names: readonly (string | false | null | undefined)[]): string {
  return names.filter(Boolean).join(" ");
}
