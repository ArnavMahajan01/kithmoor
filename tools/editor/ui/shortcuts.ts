// Every keyboard shortcut in the editor, in one list (specs 220e–220r): the toolbar tooltips and the help overlay
// (220r) read it, and one listener runs them. Keys are written like "Mod+S" (Mod is Cmd on a Mac, Ctrl elsewhere),
// "Shift+D", "Delete", "F".
import { typingInField } from "../viewport/camera-controls";

export interface Shortcut {
  readonly id: string;
  /** Every key combination that runs it; the first is the one shown. */
  readonly keys: readonly string[];
  readonly label: string;
  /** Where the help overlay lists it. */
  readonly group: string;
  /** Runs even while typing in a field (save does). */
  readonly whileTyping?: boolean;
  readonly run: () => void;
}

export const IS_MAC = /Mac|iPhone|iPad/.test(navigator.platform);

/** The combination an event is, in the shortcut spelling. */
export function comboOf(e: KeyboardEvent): string {
  const parts: string[] = [];
  if (IS_MAC ? e.metaKey : e.ctrlKey) parts.push("Mod");
  if (IS_MAC && e.ctrlKey) parts.push("Ctrl");
  if (e.altKey) parts.push("Alt");
  if (e.shiftKey) parts.push("Shift");
  const key = e.key === " " ? "Space" : e.key.length === 1 ? e.key.toUpperCase() : e.key;
  if (!["Meta", "Control", "Alt", "Shift"].includes(key)) parts.push(key);
  return parts.join("+");
}

/** How a combination is shown: ⌘ ⇧ ⌥ on a Mac. */
export function showKeys(combo: string): string {
  if (!IS_MAC) return combo.replace("Mod", "Ctrl");
  return combo
    .replace("Mod+", "⌘")
    .replace("Shift+", "⇧")
    .replace("Alt+", "⌥")
    .replace("Ctrl+", "⌃");
}

export class Shortcuts {
  private readonly list: Shortcut[] = [];
  private readonly byCombo = new Map<string, Shortcut>();

  constructor() {
    window.addEventListener("keydown", (e) => {
      const shortcut = this.byCombo.get(comboOf(e));
      if (!shortcut || (typingInField() && !shortcut.whileTyping)) return;
      e.preventDefault();
      shortcut.run();
    });
  }

  add(shortcut: Shortcut): void {
    this.list.push(shortcut);
    for (const combo of shortcut.keys) this.byCombo.set(combo, shortcut);
  }

  get all(): readonly Shortcut[] {
    return this.list;
  }

  /** "Save (⌘S)" for a tooltip. */
  title(id: string): string {
    const s = this.list.find((x) => x.id === id);
    return s ? `${s.label} (${showKeys(s.keys[0]!)})` : id;
  }
}
