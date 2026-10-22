import type { MouseEventHandler } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { IconName } from "../icons";
import { cx } from "./classes";
import { Icon } from "./icon";

export interface SlotProps {
  /** The picture of what is in the slot: a url (an item icon, `iconFor` in item-icons.ts) or a UI icon name. */
  icon?: string | { name: IconName } | undefined;
  /** A stack size shown in the corner when above 1. */
  count?: number | undefined;
  /** The spoken name of the slot's contents ("Bread"), or "Empty slot". */
  label: string;
  selected?: boolean | undefined;
  onClick?: MouseEventHandler<HTMLButtonElement> | undefined;
  class?: string;
}

/**
 * An inventory cell with an icon and a count (spec 271), drawn with `frame-slot`. The icon is vector or a static
 * picture, sharp at any scale. It lights up on hover and focus, and a filled slot pops in when an item arrives
 * (an empty slot that gets an icon); no pop under reduced motion.
 */
export function Slot(props: SlotProps) {
  const { icon, count, label, selected, onClick, class: className } = props;
  const filled = icon !== undefined;
  const wasFilled = useRef(filled);
  const [pop, setPop] = useState(false);
  useEffect(() => {
    if (filled && !wasFilled.current) setPop(true);
    wasFilled.current = filled;
  }, [filled]);
  return (
    <button
      type="button"
      class={cx(
        "ui-slot",
        "frame-slot",
        filled && "is-filled",
        selected && "is-selected",
        pop && "is-new",
        className,
      )}
      aria-label={count && count > 1 ? `${label}, ${count}` : label}
      aria-pressed={selected ?? undefined}
      onClick={onClick}
      onAnimationEnd={() => setPop(false)}
    >
      {icon !== undefined &&
        (typeof icon === "string" ? (
          <img class="ui-slot__icon" src={icon} alt="" draggable={false} />
        ) : (
          <Icon name={icon.name} size="slot" />
        ))}
      {count !== undefined && count > 1 && <span class="ui-slot__count">{count}</span>}
    </button>
  );
}
