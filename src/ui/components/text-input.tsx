import type { TargetedEvent, TargetedKeyboardEvent } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";
import { ui } from "../state";
import { cx } from "./classes";

export interface TextInputProps {
  value: string;
  onInput: (value: string) => void;
  /** Called on `Enter` (single-line). */
  onSubmit?: (value: string) => void;
  /** The spoken name; required, because the field has no visible label of its own. */
  label: string;
  placeholder?: string;
  maxLength?: number;
  multiline?: boolean;
  disabled?: boolean;
  class?: string;
}

/**
 * A text field that pauses the game's controls (spec 270): `ui.focusInText` is true while it has focus, so typing "w"
 * does not walk the player. `Esc` hands focus back to the game. No validation: the host decides what a value means.
 */
export function TextInput(props: TextInputProps) {
  const {
    value,
    onInput,
    onSubmit,
    label,
    placeholder,
    maxLength,
    multiline,
    disabled,
    class: className,
  } = props;
  const field = useRef<HTMLInputElement & HTMLTextAreaElement>(null);

  // A field that disappears while it has focus must not leave the game's keys switched off (a layout effect, so the
  // cleanup runs as it goes: Preact 11 delays a passive cleanup until after the next paint).
  useLayoutEffect(
    () => () => {
      if (document.activeElement === field.current) ui.setFocusInText(false);
    },
    [],
  );

  const shared = {
    ref: field,
    value,
    placeholder,
    maxLength,
    disabled,
    "aria-label": label,
    class: cx("ui-input", multiline && "ui-input--multiline", className),
    onFocus: () => ui.setFocusInText(true),
    onBlur: () => ui.setFocusInText(false),
    onInput: (event: TargetedEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      onInput(event.currentTarget.value),
    onKeyDown: (event: TargetedKeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      if (event.key === "Escape") {
        event.currentTarget.blur();
      } else if (event.key === "Enter" && !multiline && onSubmit) {
        event.preventDefault();
        onSubmit(event.currentTarget.value);
      }
    },
  };
  return multiline ? (
    <textarea {...shared} rows={3} />
  ) : (
    <input {...shared} type="text" autoComplete="off" />
  );
}
