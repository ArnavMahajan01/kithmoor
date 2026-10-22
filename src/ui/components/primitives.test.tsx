// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";
import { Button } from "./button";
import { Chip } from "./chip";
import { Icon } from "./icon";
import { Panel } from "./panel";
import { Slot } from "./slot";
import { Tooltip } from "./tooltip";
import { key, mount, type Mounted } from "../test-utils";

let mounted: Mounted | null = null;
afterEach(() => {
  mounted?.unmount();
  mounted = null;
});

describe("Panel", () => {
  it("draws ink with the ink frame and a gem, and parchment with the parchment frame", async () => {
    mounted = await mount(
      <>
        <Panel gem="mind">ink</Panel>
        <Panel variant="parchment" gem="mind">
          paper
        </Panel>
        <Panel floating>float</Panel>
      </>,
    );
    const [ink, paper, floating] = Array.from(mounted.container.querySelectorAll("section"));
    expect(ink?.className).toContain("frame-ink");
    expect(ink?.className).toContain("frame-gem-mind");
    expect(paper?.className).toContain("frame-parchment");
    // The gem belongs to ink panels only.
    expect(paper?.className).not.toContain("frame-gem");
    expect(floating?.className).toContain("ui-panel--floating");
  });

  it("passes accessibility attributes through", async () => {
    mounted = await mount(<Panel aria-label="Satchel">x</Panel>);
    expect(mounted.container.querySelector("section")?.getAttribute("aria-label")).toBe("Satchel");
  });
});

describe("Button", () => {
  it("is a real button with the frame class for its variant", async () => {
    mounted = await mount(
      <>
        <Button variant="primary">Go</Button>
        <Button variant="ghost">Skip</Button>
      </>,
    );
    const [primary, ghost] = Array.from(mounted.container.querySelectorAll("button"));
    expect(primary?.getAttribute("type")).toBe("button");
    expect(primary?.className).toContain("ui-btn--primary");
    expect(primary?.className).toContain("frame-button");
    expect(ghost?.className).not.toContain("frame-button");
  });

  it("clicks, and does not click when disabled", async () => {
    const onClick = vi.fn();
    mounted = await mount(
      <>
        <Button onClick={onClick}>Yes</Button>
        <Button disabled onClick={onClick}>
          No
        </Button>
      </>,
    );
    const [yes, no] = Array.from(mounted.container.querySelectorAll("button"));
    yes?.click();
    no?.click();
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("draws a toggle that is on as pressed", async () => {
    mounted = await mount(<Button pressed>Mute</Button>);
    const button = mounted.container.querySelector("button");
    expect(button?.getAttribute("aria-pressed")).toBe("true");
    expect(button?.className).toContain("frame-button-pressed");
  });

  it("shows an icon, and an icon alone needs the caller's aria-label", async () => {
    mounted = await mount(<Button icon="close" aria-label="Close" />);
    const button = mounted.container.querySelector("button");
    expect(button?.querySelector("img")).not.toBeNull();
    expect(button?.className).toContain("ui-btn--icon-only");
    expect(button?.getAttribute("aria-label")).toBe("Close");
  });
});

describe("Icon", () => {
  it("renders the icon's file at the size class, empty alt unless labelled", async () => {
    mounted = await mount(
      <>
        <Icon name="journal" size="bar" />
        <Icon name="journal" label="Journal" tone="ink" />
      </>,
    );
    const [plain, labelled] = Array.from(mounted.container.querySelectorAll("img"));
    expect(plain?.className).toContain("ui-icon--bar");
    expect(plain?.getAttribute("alt")).toBe("");
    // Vite inlines small files as data urls and keeps larger ones as hashed files; both are an svg.
    expect(plain?.getAttribute("src")).toMatch(/\.svg|^data:image\/svg\+xml/);
    expect(labelled?.getAttribute("alt")).toBe("Journal");
  });
});

describe("Chip", () => {
  it("is a button with a click handler and a plain label without one", async () => {
    const onClick = vi.fn();
    mounted = await mount(
      <>
        <Chip onClick={onClick}>Where were you?</Chip>
        <Chip variant="parchment">tag</Chip>
      </>,
    );
    const button = mounted.container.querySelector("button");
    button?.click();
    expect(onClick).toHaveBeenCalledOnce();
    const tag = mounted.container.querySelector("span.ui-chip");
    expect(tag?.className).toContain("frame-chip-parchment");
  });
});

describe("Slot", () => {
  it("shows its icon and a count above one", async () => {
    mounted = await mount(<Slot icon="/bread.png" count={3} label="Bread" onClick={() => {}} />);
    const slot = mounted.container.querySelector("button");
    expect(slot?.querySelector("img")?.getAttribute("src")).toBe("/bread.png");
    expect(slot?.querySelector(".ui-slot__count")?.textContent).toBe("3");
    expect(slot?.getAttribute("aria-label")).toBe("Bread, 3");
    expect(slot?.className).toContain("frame-slot");
  });

  it("shows no count for one and nothing for an empty slot", async () => {
    mounted = await mount(
      <>
        <Slot icon="/key.png" count={1} label="Key" />
        <Slot label="Empty slot" />
      </>,
    );
    expect(mounted.container.querySelectorAll(".ui-slot__count")).toHaveLength(0);
    expect(mounted.container.querySelectorAll("img")).toHaveLength(1);
  });

  it("pops in when an item arrives", async () => {
    mounted = await mount(<Slot label="Empty slot" />);
    expect(mounted.container.querySelector(".ui-slot")?.className).not.toContain("is-new");
    await mounted.act(async () => {
      const { render } = await import("preact");
      render(<Slot icon="/bread.png" label="Bread" />, mounted!.container);
    });
    expect(mounted.container.querySelector(".ui-slot")?.className).toContain("is-new");
  });
});

describe("Tooltip", () => {
  it("shows on hover and focus, hides on leave and on Escape", async () => {
    mounted = await mount(
      <Tooltip text="Chapel key">
        <button type="button">k</button>
      </Tooltip>,
    );
    const host = mounted.container.querySelector(".ui-tooltip-host")!;
    expect(host.querySelector("[role=tooltip]")).toBeNull();
    await mounted.act(() => {
      host.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
      host.dispatchEvent(new MouseEvent("mouseenter"));
    });
    const tip = host.querySelector("[role=tooltip]");
    expect(tip?.textContent).toBe("Chapel key");
    expect(tip?.className).toContain("frame-ink");
    expect(host.getAttribute("aria-describedby")).toBe(tip?.id);
    await mounted.act(() => {
      key(document, "Escape");
    });
    expect(host.querySelector("[role=tooltip]")).toBeNull();
    await mounted.act(() => {
      host.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    });
    expect(host.querySelector("[role=tooltip]")).not.toBeNull();
    await mounted.act(() => {
      host.dispatchEvent(new MouseEvent("mouseleave"));
    });
    expect(host.querySelector("[role=tooltip]")).toBeNull();
  });
});
