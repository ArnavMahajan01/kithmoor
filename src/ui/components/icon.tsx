import { iconUrl, type IconName, type IconTone } from "../icons";
import { cx } from "./classes";

export type IconSize = "inline" | "bar" | "slot";

export interface IconProps {
  name: IconName;
  /** `gold` on ink panels, `ink` on parchment. */
  tone?: IconTone;
  /** 16, 24 or 40 design pixels (ui-context.md → Icons), scaled by `--ui-scale`. */
  size?: IconSize;
  /** A spoken name; leave out when the icon sits next to a text label. */
  label?: string;
  class?: string;
}

/** A vector icon from the one icon set. Sharp at any `--ui-scale`. */
export function Icon(props: IconProps) {
  const url = iconUrl(props.name, props.tone ?? "gold");
  return (
    <img
      class={cx("ui-icon", `ui-icon--${props.size ?? "inline"}`, props.class)}
      src={url}
      alt={props.label ?? ""}
      draggable={false}
    />
  );
}
