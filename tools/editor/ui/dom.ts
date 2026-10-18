// Small DOM helpers for the editor's panels (spec 220e): build elements in code, show toasts and dialogs.

export type Child = Node | string | number | null | undefined | false;

export interface Props {
  readonly class?: string;
  readonly title?: string;
  readonly text?: string;
  readonly attrs?: Readonly<Record<string, string>>;
  readonly dataset?: Readonly<Record<string, string>>;
  readonly style?: string;
  readonly on?: {
    readonly [K in keyof HTMLElementEventMap]?: (event: HTMLElementEventMap[K]) => void;
  };
}

/** An element with props and children; strings become text. */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Props = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (props.class) el.className = props.class;
  if (props.title) el.title = props.title;
  if (props.style) el.setAttribute("style", props.style);
  if (props.text !== undefined) el.textContent = props.text;
  for (const [name, value] of Object.entries(props.attrs ?? {})) el.setAttribute(name, value);
  for (const [name, value] of Object.entries(props.dataset ?? {})) el.dataset[name] = value;
  for (const [event, handler] of Object.entries(props.on ?? {}))
    el.addEventListener(event, handler as EventListener);
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    el.append(typeof child === "number" ? String(child) : child);
  }
  return el;
}

/** Puts these children in place of the element's old ones. */
export function fill(el: Element, ...children: Child[]): void {
  el.replaceChildren(
    ...children.flatMap((c) =>
      c === null || c === undefined || c === false ? [] : [typeof c === "number" ? String(c) : c],
    ),
  );
}

export type ToastKind = "info" | "warn" | "bad";

/** A short message over the viewport that fades on its own. */
export function toast(message: string, kind: ToastKind = "info", ms = 3500): void {
  const box = document.getElementById("toasts");
  if (!box) return;
  const note = h("div", { class: `toast ${kind === "info" ? "" : kind}`, text: message });
  box.append(note);
  setTimeout(() => note.remove(), ms);
}

export interface DialogAction {
  readonly label: string;
  readonly primary?: boolean;
}

/** A modal box; resolves with the label of the button pressed (Escape gives "Cancel"). */
export function dialog(
  title: string,
  body: Child,
  actions: readonly DialogAction[],
): Promise<string> {
  const host = document.getElementById("dialog")!;
  return new Promise((done) => {
    const close = (label: string) => {
      host.hidden = true;
      fill(host);
      window.removeEventListener("keydown", onKey, true);
      done(label);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        close("Cancel");
      }
    };
    window.addEventListener("keydown", onKey, true);
    fill(
      host,
      h(
        "div",
        { class: "box" },
        h("h2", { text: title }),
        body,
        h(
          "div",
          { class: "actions" },
          ...actions.map((a) =>
            h("button", {
              class: `btn ${a.primary ? "primary" : ""}`,
              text: a.label,
              on: { click: () => close(a.label) },
            }),
          ),
        ),
      ),
    );
    host.hidden = false;
  });
}
