// Writes the art for the shortlisted frame options that were not chosen (spec 262b) into tools/ui-art/options/,
// for the comparison page tools/ui-art/options.html. Option A is the main enamel set in assets/art/ui/.
import { mkdirSync, writeFileSync } from "node:fs";
import { lanternButton, lanternPanel, lanternSlot } from "./lantern";

const out = (dir: string, name: string, text: string) => {
  mkdirSync(`tools/ui-art/options/${dir}`, { recursive: true });
  writeFileSync(`tools/ui-art/options/${dir}/${name}`, text);
};

out("b-lantern", "panel.svg", lanternPanel());
out("b-lantern", "slot.svg", lanternSlot());
out("b-lantern", "button.svg", lanternButton());

// Option C (Kenney's UI Pack Adventure, CC0, recoloured to the palette by swapping its fills) was made once on
// 2026-10-22 and is kept as it was in tools/ui-art/options/c-kenney/. The pack itself was not kept in the repository
// because that style was not chosen.
