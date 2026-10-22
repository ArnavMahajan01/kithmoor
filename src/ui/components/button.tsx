import type { ButtonHTMLAttributes, ComponentChildren } from "preact";
import type { IconName } from "../icons";
import { cx } from "./classes";
import { Icon } from "./icon";

export type ButtonVariant = "primary" | "secondary" | "ghost";

export interface ButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "class" | "children"
> {
  variant?: ButtonVariant;
  icon?: IconName;
  /** A toggle that is on: drawn pressed in, and `aria-pressed` is set. */
  pressed?: boolean;
  class?: string;
  children?: ComponentChildren;
}

/**
 * The enamel button (spec 266). Primary is lantern gold, secondary is night-blue enamel, ghost has no frame until it is
 * hovered. Pressing eases it down about 80 ms (off under reduced motion), `disabled` desaturates it, and keyboard focus
 * draws a gold ring. An icon-only button needs an `aria-label`.
 */
export function Button(props: ButtonProps) {
  const {
    variant = "secondary",
    icon,
    pressed,
    class: className,
    children,
    type = "button",
    ...rest
  } = props;
  return (
    <button
      {...rest}
      type={type}
      aria-pressed={pressed === undefined ? undefined : pressed}
      class={cx(
        "ui-btn",
        `ui-btn--${variant}`,
        variant !== "ghost" && (pressed ? "frame-button-pressed" : "frame-button"),
        icon && !children && "ui-btn--icon-only",
        className,
      )}
    >
      {icon && <Icon name={icon} size="bar" tone={variant === "primary" ? "ink" : "gold"} />}
      {children !== undefined && children !== null && <span class="ui-btn__label">{children}</span>}
    </button>
  );
}
