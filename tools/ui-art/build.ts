// `npm run ui:art`: draws the UI frames and recolours the icons into assets/art/ui/ (spec 262b).
//   npm run ui:art                      the frames
//   npm run ui:art -- --icons <folder>  also the icons, from a game-icons.net checkout (github.com/game-icons/icons)
//   npm run ui:art -- --options         also the comparison art in tools/ui-art/options/
import { mkdirSync, writeFileSync } from "node:fs";
import { enamelSet } from "./enamel";
import { buildIcons, iconNamesModule } from "./icons";

const args = process.argv.slice(2);
mkdirSync("assets/art/ui", { recursive: true });
for (const [name, text] of Object.entries(enamelSet()))
  writeFileSync(`assets/art/ui/${name}`, text);
console.log("frames written to assets/art/ui/");

const icons = args.indexOf("--icons");
if (icons >= 0) {
  const folder = args[icons + 1];
  if (!folder) throw new Error("--icons needs the folder of the game-icons.net checkout");
  buildIcons(folder);
  writeFileSync("src/ui/icon-names.ts", iconNamesModule());
  console.log("icons written to assets/art/ui/icons/");
}
if (args.includes("--options")) await import("./build-options");
