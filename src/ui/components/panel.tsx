import type { ComponentChildren, HTMLAttributes } from "preact";
import { cx } from "./classes";

export type PanelVariant = "ink" | "parchment";
/** The colour of the gem set into an ink panel's top edge: gold for the player, violet for the model, teal for the sim. */
export type PanelGem = "none" | "player" | "mind" | "sim" | "verified" | "error";

export interface PanelProps extends Omit<HTMLAttributes<HTMLElement>, "class" | "children"> {
  variant?: PanelVariant;
  /** Ink panels only. */
  gem?: PanelGem;
  /** A soft drop shadow, for a panel that floats over the scene. */
  floating?: boolean;
  class?: string;
  children?: ComponentChildren;
}

const GEM_CLASS: Record<Exclude<PanelGem, "none">, string> = {
  player: "frame-gem",
  mind: "frame-gem frame-gem-mind",
  sim: "frame-gem frame-gem-sim",
  verified: "frame-gem frame-gem-verified",
  error: "frame-gem frame-gem-error",
};

/** The base container for every panel (spec 265): an enamel `ink` or a `parchment` frame; no layout of its own. */
export function Panel(props: PanelProps) {
  const {
    variant = "ink",
    gem = "none",
    floating = false,
    class: className,
    children,
    ...rest
  } = props;
  return (
    <section
      {...rest}
      class={cx(
        "ui-panel",
        variant === "ink" ? "frame-ink" : "frame-parchment",
        variant === "ink" && gem !== "none" && GEM_CLASS[gem],
        floating && "ui-panel--floating",
        className,
      )}
    >
      {children}
    </section>
  );
}
