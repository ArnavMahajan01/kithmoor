import type { ComponentChildren } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { cx } from "./classes";

export interface TooltipProps {
  /** What the tooltip says. Plain text in the reading font. */
  text: string;
  placement?: "top" | "bottom" | "right";
  /** Holds the tooltip open (a preview, a tutorial step); without it, hover and focus decide. */
  open?: boolean;
  class?: string;
  children?: ComponentChildren;
}

let nextTooltip = 1;

/**
 * A small `ink` tooltip (spec 271) shown on hover and on keyboard focus of what it wraps, and closed with `Esc`.
 * The wrapped element is described by it (`aria-describedby`). No positioning engine: it sits on one side of the
 * wrapper, so keep it for short labels near the middle of the screen.
 */
export function Tooltip(props: TooltipProps) {
  const { text, placement = "top", class: className, children } = props;
  const [hovered, setOpen] = useState(false);
  const open = props.open ?? hovered;
  const id = useRef(`ui-tooltip-${nextTooltip++}`);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <span
      class={cx("ui-tooltip-host", className)}
      aria-describedby={open ? id.current : undefined}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocusIn={() => setOpen(true)}
      onFocusOut={() => setOpen(false)}
    >
      {children}
      {open && (
        <span
          role="tooltip"
          id={id.current}
          class={cx("ui-tooltip", "frame-ink", `ui-tooltip--${placement}`)}
        >
          {text}
        </span>
      )}
    </span>
  );
}
