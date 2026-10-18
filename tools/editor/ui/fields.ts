// Inspector fields (spec 220f): a labelled number, text, choice or tick box, three numbers in a row, and a compass
// dial. Each commits when you press Enter, leave the field or pick a choice; a value shared by several selected things
// shows as is, one they differ in shows empty with "mixed".
import { h, type Child } from "./dom";

const fmt = (n: number) => String(Math.round(n * 1000) / 1000);

export function field(label: string, ...control: Child[]): HTMLElement {
  return h("div", { class: "field" }, h("label", { text: label }), ...control);
}

export function numberInput(
  value: number | undefined,
  commit: (value: number) => void,
  options: { step?: number; min?: number; title?: string } = {},
): HTMLInputElement {
  const input = h("input", {
    attrs: {
      type: "number",
      step: String(options.step ?? 0.1),
      ...(options.min !== undefined ? { min: String(options.min) } : {}),
      ...(value === undefined ? { placeholder: "mixed" } : {}),
    },
    ...(options.title ? { title: options.title } : {}),
  });
  if (value !== undefined) input.value = fmt(value);
  input.addEventListener("change", () => {
    const n = Number(input.value);
    if (input.value !== "" && Number.isFinite(n)) commit(n);
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") input.blur();
    e.stopPropagation();
  });
  return input;
}

/** Three numbers in a row; `commit` gets which one changed. */
export function tripleInput(
  values: readonly (number | undefined)[],
  commit: (axis: 0 | 1 | 2, value: number) => void,
  options: { step?: number; titles?: readonly [string, string, string] } = {},
): HTMLElement {
  return h(
    "div",
    { class: "triple" },
    ...([0, 1, 2] as const).map((axis) =>
      numberInput(values[axis], (v) => commit(axis, v), {
        ...(options.step !== undefined ? { step: options.step } : {}),
        ...(options.titles ? { title: options.titles[axis] } : {}),
      }),
    ),
  );
}

export function textInput(
  value: string | undefined,
  commit: (value: string) => void,
  placeholder = "",
): HTMLInputElement {
  const input = h("input", { attrs: { type: "text", placeholder } });
  input.value = value ?? "";
  input.addEventListener("change", () => commit(input.value.trim()));
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") input.blur();
    e.stopPropagation();
  });
  return input;
}

export interface Choice {
  readonly value: string;
  readonly label: string;
  /** Choices with the same group are listed together. */
  readonly group?: string;
}

export function choiceInput(
  value: string | undefined,
  choices: readonly Choice[],
  commit: (value: string) => void,
): HTMLSelectElement {
  const select = h("select");
  if (value === undefined) select.append(h("option", { text: "(mixed)", attrs: { value: "" } }));
  const groups = new Map<string, HTMLOptGroupElement>();
  for (const c of choices) {
    const option = h("option", { text: c.label, attrs: { value: c.value } });
    if (!c.group) {
      select.append(option);
      continue;
    }
    let group = groups.get(c.group);
    if (!group) {
      group = h("optgroup", { attrs: { label: c.group } });
      groups.set(c.group, group);
      select.append(group);
    }
    group.append(option);
  }
  select.value = value ?? "";
  select.addEventListener("change", () => {
    if (select.value !== "") commit(select.value);
  });
  return select;
}

export function checkInput(
  value: boolean | undefined,
  commit: (value: boolean) => void,
): HTMLInputElement {
  const box = h("input", { attrs: { type: "checkbox" } });
  box.checked = value ?? false;
  box.indeterminate = value === undefined;
  box.addEventListener("change", () => commit(box.checked));
  return box;
}

/**
 * A compass dial: drag the needle to set a bearing (0 = north, up the screen). Steps of 15° unless Shift is held.
 * Comes with a number box for typing it.
 */
export function compassInput(
  value: number | undefined,
  commit: (value: number) => void,
): HTMLElement {
  const needle = h("div", {
    style:
      "position:absolute;left:50%;top:6px;width:2px;height:15px;margin-left:-1px;background:#f2b840;transform-origin:50% 15px",
  });
  const dial = h(
    "div",
    {
      title: "Drag to turn (Shift: no snapping)",
      style:
        "position:relative;width:42px;height:42px;border-radius:50%;border:1px solid #313c4c;background:#14181f;cursor:pointer;flex:none",
    },
    h("span", {
      text: "N",
      style:
        "position:absolute;top:-2px;left:50%;transform:translateX(-50%);font-size:9px;color:#ff5a4e",
    }),
    needle,
  );
  const show = (deg: number | undefined) => (needle.style.transform = `rotate(${deg ?? 0}deg)`);
  show(value);
  let live = value;
  const at = (e: PointerEvent) => {
    const r = dial.getBoundingClientRect();
    const deg =
      ((Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))) *
        180) /
        Math.PI +
        360) %
      360;
    live = e.shiftKey ? Math.round(deg) : (Math.round(deg / 15) * 15) % 360;
    show(live);
  };
  dial.addEventListener("pointerdown", (e) => {
    dial.setPointerCapture(e.pointerId);
    at(e);
    const move = (m: PointerEvent) => at(m);
    const up = () => {
      dial.removeEventListener("pointermove", move);
      dial.removeEventListener("pointerup", up);
      if (live !== undefined) commit(live);
    };
    dial.addEventListener("pointermove", move);
    dial.addEventListener("pointerup", up);
  });
  const box = numberInput(value, (v) => commit(((v % 360) + 360) % 360), { step: 15 });
  return h("div", { style: "display:flex;gap:6px;align-items:center" }, dial, box);
}

/** A labelled range slider showing its value; `set` is called as it moves. */
export function slider(
  label: string,
  value: number,
  min: number,
  max: number,
  step: number,
  set: (v: number) => void,
): HTMLElement {
  const input = h("input", {
    attrs: { type: "range", min: String(min), max: String(max), step: String(step) },
    style: "width:100%",
  });
  input.value = String(value);
  const digits = step < 0.1 ? 2 : step < 1 ? 1 : 0;
  const out = h("span", { class: "muted", text: value.toFixed(digits) });
  input.addEventListener("input", () => {
    set(Number(input.value));
    out.textContent = Number(input.value).toFixed(digits);
  });
  return h(
    "div",
    {},
    h(
      "div",
      { style: "display:flex;justify-content:space-between" },
      h("span", { text: label }),
      out,
    ),
    input,
  );
}
