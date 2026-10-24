import { render } from "preact";
import { Preview } from "./preview";
import "../styles/tokens.css";
import "../styles/fonts.css";
import "../styles/frames.css";
import "../styles/components.css";
import "./preview.css";

// The UI preview page (spec 272), dev only: every component with sample data at two scales, the three font families, the
// icon set, and one composed screen over the village, so the whole look can be judged and not just single parts.
// Open it with `npm run ui:preview`.

const host = document.querySelector<HTMLElement>("#app");
if (!host) throw new Error("ui-preview.html has no #app element");
if (new URLSearchParams(location.search).has("inspector")) {
  void import("../../../tools/ui-art/inspector-preview").then(({ mountInspectorPreview }) =>
    mountInspectorPreview(host),
  );
} else if (new URLSearchParams(location.search).has("dialogue")) {
  void import("../../../tools/ui-art/dialogue-preview").then(({ mountDialoguePreview }) =>
    mountDialoguePreview(host),
  );
} else render(<Preview />, host);
