// The bottom panel's tabs (specs 220h onward): Library (220i), History, Problems (220o), Output. Each tab draws itself
// into the panel when shown; the choice is remembered.
import { fill, h } from "./dom";
import { prefs } from "./prefs";

interface Tab {
  readonly id: string;
  readonly label: string;
  readonly body: HTMLElement;
  readonly button: HTMLButtonElement;
}

export class BottomTabs {
  private readonly tabs = new Map<string, Tab>();
  private current: string | null = null;
  private readonly head: HTMLElement;
  private readonly host: HTMLElement;
  private readonly strip: HTMLElement;

  constructor(head: HTMLElement, host: HTMLElement) {
    this.head = head;
    this.host = host;
    this.strip = h("div", { class: "tabs" });
    fill(this.head, this.strip);
  }

  /** Adds a tab; returns the element it draws into. */
  add(id: string, label: string): HTMLElement {
    const body = h("div", { style: "display:none;height:100%" });
    const button = h("button", { class: "tab", text: label, on: { click: () => this.show(id) } });
    this.strip.append(button);
    this.host.append(body);
    this.tabs.set(id, { id, label, body, button });
    if (this.current === null || prefs.get("bottom-tab", "") === id) this.show(id);
    return body;
  }

  show(id: string): void {
    for (const tab of this.tabs.values()) {
      const on = tab.id === id;
      tab.body.style.display = on ? "block" : "none";
      tab.button.classList.toggle("on", on);
    }
    this.current = id;
    prefs.set("bottom-tab", id);
  }

  /** Renames a tab's button (to show a count). */
  label(id: string, text: string): void {
    const tab = this.tabs.get(id);
    if (tab) tab.button.textContent = text;
  }
}
