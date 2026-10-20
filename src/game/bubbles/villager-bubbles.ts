import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { ActivityIcon } from "@content/activities";
import { activityIconElement } from "./activity-icons";
import type { BubbleLayer, Pin } from "./bubble-layer";
import type { BubbleView } from "./bubble-queue";

// One villager's pinned HTML (specs 244–249): above the head a row with the activity icon (248) and the thinking (245)
// or speech (246) bubble, and under the feet the name label (249). The DOM changes only when what it shows changes;
// the layer moves it every frame.

export interface VillagerBubbles {
  /** What to show; cheap to call every frame. */
  show(state: {
    readonly bubble: BubbleView | null;
    readonly icon: ActivityIcon | null;
    readonly label: boolean;
    /** False while the villager is hidden (indoors): nothing shows. */
    readonly visible: boolean;
  }): void;
  /** Where the villager's feet and head are on the screen (CSS pixels), for hover; null when off screen. */
  readonly screen: {
    readonly feet: { x: number; y: number };
    readonly head: { x: number; y: number };
  } | null;
  dispose(): void;
}

function thinkingElement(): HTMLElement {
  const bubble = document.createElement("div");
  bubble.className = "bubble bubble--thinking";
  bubble.setAttribute("aria-label", "thinking");
  for (let i = 0; i < 3; i += 1) {
    const dot = document.createElement("span");
    dot.className = "bubble__dot";
    bubble.appendChild(dot);
  }
  return bubble;
}

function speechElement(view: Extract<BubbleView, { kind: "speech" }>): HTMLElement {
  const bubble = document.createElement("div");
  bubble.className = "bubble bubble--speech";
  bubble.textContent = view.lines.join("\n");
  if (view.pages > 1) {
    const page = document.createElement("span");
    page.className = "bubble__page";
    page.textContent = `${view.page}/${view.pages}`;
    bubble.appendChild(page);
  }
  return bubble;
}

export function createVillagerBubbles(options: {
  readonly layer: BubbleLayer;
  readonly name: string;
  readonly feet: () => Vector3;
  readonly headHeight: number;
}): VillagerBubbles {
  const { layer, name, feet, headHeight } = options;
  const headPoint = new Vector3();
  const head = document.createElement("div");
  head.className = "bubble-head";
  const label = document.createElement("div");
  label.className = "name-label";
  label.textContent = name;
  const headPin: Pin = layer.pin(
    head,
    () => headPoint.copyFrom(feet()).addInPlaceFromFloats(0, headHeight, 0),
    { side: "above", shrink: true },
  );
  const feetPin: Pin = layer.pin(label, feet, { side: "below", shrink: false });
  let shownBubble: BubbleView | null = null;
  let bubbleElement: HTMLElement | null = null;
  let shownIcon: ActivityIcon | null = null;
  let iconElement: HTMLElement | null = null;

  return {
    show({ bubble, icon, label: showLabel, visible }) {
      if (icon !== shownIcon) {
        iconElement?.remove();
        iconElement = icon ? activityIconElement(icon) : null;
        if (iconElement) head.prepend(iconElement);
        shownIcon = icon;
      }
      const same =
        bubble === shownBubble ||
        (bubble?.kind === "speech" &&
          shownBubble?.kind === "speech" &&
          bubble.lines === shownBubble.lines &&
          bubble.page === shownBubble.page);
      if (!same) {
        bubbleElement?.remove();
        bubbleElement = bubble
          ? bubble.kind === "thinking"
            ? thinkingElement()
            : speechElement(bubble)
          : null;
        if (bubbleElement) head.appendChild(bubbleElement);
        shownBubble = bubble;
      }
      headPin.setShown(visible && (bubble !== null || icon !== null));
      feetPin.setShown(visible && showLabel);
    },
    get screen() {
      const feetAt = feetPin.screen;
      const headAt = headPin.screen;
      return feetAt && headAt ? { feet: feetAt, head: headAt } : null;
    },
    dispose() {
      headPin.remove();
      feetPin.remove();
    },
  };
}

/**
 * Whether the pointer (CSS pixels in the layer) is over a villager drawn between `feet` and `head` on the screen: within
 * the body's height, and a third of it either side of the middle (at least 12 pixels). O(1).
 */
export function pointerOver(
  screen: VillagerBubbles["screen"],
  pointer: { readonly x: number; readonly y: number } | null,
): boolean {
  if (!screen || !pointer) return false;
  const { feet, head } = screen;
  const tall = feet.y - head.y;
  if (tall <= 0) return false;
  const half = Math.max(12, tall / 3);
  return Math.abs(pointer.x - feet.x) <= half && pointer.y >= head.y && pointer.y <= feet.y;
}
