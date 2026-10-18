/** The query can request reduced motion; otherwise the live OS preference wins. */
export function reducedMotion(
  search = globalThis.location?.search ?? "",
  preference = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)"),
): () => boolean {
  const requested = new URLSearchParams(search).get("motion") === "reduced";
  return () => requested || preference?.matches === true;
}
