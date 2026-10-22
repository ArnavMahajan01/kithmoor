import panelInk from "../../../assets/art/ui/panel-ink.svg?url";

// The frame art switch (spec 262c): frames.css draws the real art only under `.ui-art`. The overlay root gets the class
// once the art has loaded, so a missing or broken file leaves the plain frames (the border and radius of ui-context.md)
// instead of a transparent border.

export const FRAME_ART_CLASS = "ui-art";

/** Loads one frame and adds `ui-art` to `root` if it arrives. Returns a function that cancels a pending check. */
export function enableFrameArt(root: HTMLElement, probe: string = panelInk): () => void {
  if (typeof Image === "undefined") return () => {};
  const image = new Image();
  image.onload = () => root.classList.add(FRAME_ART_CLASS);
  image.onerror = () => root.classList.remove(FRAME_ART_CLASS);
  image.src = probe;
  return () => {
    image.onload = null;
    image.onerror = null;
  };
}
