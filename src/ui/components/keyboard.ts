// The keyboard rules of the overlay's controls, as plain functions so they can be tested and read without a DOM
// (specs 267 and 268). The components do the DOM work (find the focusable elements, move focus); these decide where.

/** Where the focus trap sends a `Tab` press. */
export interface TrapInput<T> {
  /** The focusable elements inside the dialog, in tab order. */
  readonly items: readonly T[];
  /** The element that has focus now. */
  readonly active: T | null;
  /** The dialog itself, which holds focus when it has nothing focusable. */
  readonly root: T;
  /** Whether focus is inside the dialog (the root or one of its elements). */
  readonly inside: boolean;
  readonly shift: boolean;
}

/**
 * The element to focus when `Tab` is pressed inside a modal, or null to let the browser move focus as usual (it stays
 * inside). Focus that left the dialog is pulled back to the first element; `Tab` on the last element wraps to the first
 * and `Shift+Tab` on the first (or the dialog) to the last. O(1) beyond the caller's list.
 */
export function trapTarget<T>(input: TrapInput<T>): T | null {
  const { items, active, root, inside, shift } = input;
  const first = items[0];
  const last = items[items.length - 1];
  if (first === undefined || last === undefined) return root;
  if (!inside) return first;
  if (shift && (active === first || active === root)) return last;
  if (!shift && active === last) return first;
  return null;
}

/**
 * The tab to select for a key press in a tab list of `count` tabs with `current` selected, or null if the key is not
 * one of the tab keys. Arrows wrap round; Home and End go to the ends. O(1).
 */
export function tabTarget(key: string, current: number, count: number): number | null {
  if (count <= 0) return null;
  switch (key) {
    case "ArrowRight":
    case "ArrowDown":
      return (current + 1) % count;
    case "ArrowLeft":
    case "ArrowUp":
      return (current - 1 + count) % count;
    case "Home":
      return 0;
    case "End":
      return count - 1;
    default:
      return null;
  }
}
