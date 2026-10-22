import type { ComponentChildren, MouseEventHandler } from "preact";
import type { IconName } from "../icons";
import { cx } from "./classes";
import { Icon } from "./icon";

export interface ChipProps {
  /** `parchment` for chips on the dialogue box, `ink` elsewhere. */
  variant?: "ink" | "parchment";
  icon?: IconName;
  /** A selected chip (a chosen tag or filter) is drawn brighter. */
  selected?: boolean;
  /** With a click handler the chip is a button (quick replies); without one it is a plain label (a tag). */
  onClick?: MouseEventHandler<HTMLButtonElement>;
  disabled?: boolean;
  class?: string;
  children?: ComponentChildren;
}

/** A small pill for quick replies and tags (spec 271), drawn with `frame-chip`. */
export function Chip(props: ChipProps) {
  const { variant = "ink", icon, selected, onClick, disabled, class: className, children } = props;
  const classes = cx(
    "ui-chip",
    "frame-chip",
    variant === "parchment" && "frame-chip-parchment",
    `ui-chip--${variant}`,
    selected && "is-selected",
    onClick && "ui-chip--action",
    className,
  );
  const content = (
    <>
      {icon && <Icon name={icon} size="inline" tone={variant === "parchment" ? "ink" : "gold"} />}
      <span>{children}</span>
    </>
  );
  return onClick ? (
    <button
      type="button"
      class={classes}
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected ?? undefined}
    >
      {content}
    </button>
  ) : (
    <span class={classes}>{content}</span>
  );
}
