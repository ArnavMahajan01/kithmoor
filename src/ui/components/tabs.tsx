import type { ComponentChildren } from "preact";
import { useRef } from "preact/hooks";
import type { IconName } from "../icons";
import { cx } from "./classes";
import { Icon } from "./icon";
import { tabTarget } from "./keyboard";

export interface TabSpec {
  id: string;
  label: string;
  icon?: IconName;
}

export interface TabsProps {
  tabs: readonly TabSpec[];
  /** The id of the selected tab. */
  value: string;
  onChange: (id: string) => void;
  /** `parchment` for the journal, `ink` for settings and menus. */
  variant?: "ink" | "parchment";
  /** The spoken name of the tab list. */
  label: string;
  /** The selected tab's content. */
  children?: ComponentChildren;
  class?: string;
}

let nextTabs = 1;

/**
 * Tabs for the journal and settings (spec 268), with the ARIA tab pattern: `Left`/`Right` move between tabs (wrapping),
 * `Home`/`End` jump to the ends, and only the selected tab is in the tab order. The active tab joins the panel below it.
 * There is no routing: the host keeps `value` and renders the selected content as `children`.
 */
export function Tabs(props: TabsProps) {
  const { tabs, value, onChange, variant = "ink", label, children, class: className } = props;
  const base = useRef(`ui-tabs-${nextTabs++}`);
  const list = useRef<HTMLDivElement>(null);

  const select = (index: number) => {
    const wrapped = (index + tabs.length) % tabs.length;
    const next = tabs[wrapped];
    if (!next) return;
    onChange(next.id);
    const buttons = list.current?.querySelectorAll<HTMLElement>('[role="tab"]');
    buttons?.[wrapped]?.focus();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const current = Math.max(
      0,
      tabs.findIndex((tab) => tab.id === value),
    );
    const target = tabTarget(event.key, current, tabs.length);
    if (target === null) return;
    event.preventDefault();
    select(target);
  };

  return (
    <div class={cx("ui-tabs", `ui-tabs--${variant}`, className)}>
      <div ref={list} role="tablist" aria-label={label} class="ui-tabs__list" onKeyDown={onKeyDown}>
        {tabs.map((tab) => {
          const selected = tab.id === value;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`${base.current}-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`${base.current}-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              class={cx(
                "ui-tab",
                "frame-tab",
                variant === "parchment" && "frame-tab-parchment",
                selected && "is-active",
              )}
              onClick={() => onChange(tab.id)}
            >
              {tab.icon && (
                <Icon
                  name={tab.icon}
                  size="inline"
                  tone={variant === "parchment" ? "ink" : "gold"}
                />
              )}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
      <div
        role="tabpanel"
        id={`${base.current}-panel-${value}`}
        aria-labelledby={`${base.current}-tab-${value}`}
        class={cx("ui-tabs__panel", variant === "parchment" ? "frame-parchment" : "frame-ink")}
      >
        {children}
      </div>
    </div>
  );
}
