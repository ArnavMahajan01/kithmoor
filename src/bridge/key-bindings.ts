import { z } from "zod";
import { err, ok, type Result } from "@shared/result";
export const DEFAULT_KEY_BINDINGS = {
  moveUp: "KeyW",
  moveDown: "KeyS",
  moveLeft: "KeyA",
  moveRight: "KeyD",
  interact: "KeyE",
  talk: "KeyT",
  give: "KeyG",
  inventory: "KeyI",
  journal: "KeyJ",
  inspector: "KeyM",
} as const;
export type Control = keyof typeof DEFAULT_KEY_BINDINGS;
export const CONTROL_LABELS: Readonly<Record<Control, string>> = {
  moveUp: "Move up",
  moveDown: "Move down",
  moveLeft: "Move left",
  moveRight: "Move right",
  interact: "Interact",
  talk: "Talk",
  give: "Give",
  inventory: "Inventory",
  journal: "Journal",
  inspector: "Mind Inspector",
};
const CodeSchema = z
  .string()
  .regex(
    /^(?:Key[A-Z]|Digit[0-9]|ArrowUp|ArrowDown|ArrowLeft|ArrowRight|Space|F(?:[1-9]|1[0-2]))$/,
    "Choose a letter, number, arrow, Space or function key.",
  );
const ALIASES: Readonly<Record<string, Control>> = {
  ArrowUp: "moveUp",
  ArrowDown: "moveDown",
  ArrowLeft: "moveLeft",
  ArrowRight: "moveRight",
  Space: "interact",
};
const RESERVED = new Set(["F3", "F8", "F11", "F12"]);
export const KeyBindingsSchema = z
  .strictObject({
    moveUp: CodeSchema,
    moveDown: CodeSchema,
    moveLeft: CodeSchema,
    moveRight: CodeSchema,
    interact: CodeSchema,
    talk: CodeSchema,
    give: CodeSchema,
    inventory: CodeSchema,
    journal: CodeSchema,
    inspector: CodeSchema,
  })
  .superRefine((bindings, ctx) => {
    const used = new Map<string, Control>();
    for (const action of Object.keys(DEFAULT_KEY_BINDINGS) as Control[]) {
      const code = bindings[action],
        prior = used.get(code),
        alias = ALIASES[code];
      if (prior)
        ctx.addIssue({
          code: "custom",
          path: [action],
          message: `${CONTROL_LABELS[prior]} already uses ${keyLabel(code)}.`,
        });
      if (alias && alias !== action)
        ctx.addIssue({
          code: "custom",
          path: [action],
          message: `${keyLabel(code)} remains an alternate ${CONTROL_LABELS[alias].toLowerCase()} key.`,
        });
      if (RESERVED.has(code))
        ctx.addIssue({
          code: "custom",
          path: [action],
          message: `${code} is reserved for developer or browser controls.`,
        });
      used.set(code, action);
    }
  });
export type KeyBindings = z.infer<typeof KeyBindingsSchema>;
export function remapKey(
  bindings: KeyBindings,
  action: Control,
  code: string,
): Result<KeyBindings, string> {
  const parsed = KeyBindingsSchema.safeParse({ ...bindings, [action]: code });
  return parsed.success
    ? ok(parsed.data)
    : err(parsed.error.issues[0]?.message ?? "Invalid key binding.");
}
export function keyLabel(code: string): string {
  return code.replace(/^Key|^Digit/, "");
}
/** Physical codes in game; key-only events remain supported for accessibility tools and existing UI tests. */
export function eventCode(event: Pick<KeyboardEvent, "code" | "key">): string {
  if (event.code) return event.code;
  if (/^[a-z]$/i.test(event.key)) return `Key${event.key.toUpperCase()}`;
  if (/^[0-9]$/.test(event.key)) return `Digit${event.key}`;
  return event.key === " " ? "Space" : event.key;
}
