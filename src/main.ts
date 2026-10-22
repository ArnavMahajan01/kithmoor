import { startGame } from "@game/main";
import { createLogger } from "@shared/logger";
import { mountUi } from "@ui/mount";

const host = document.querySelector<HTMLElement>("#game");
if (!host) throw new Error("index.html has no #game element");
createLogger("main").info("kithmoor boot");
const uiHost = document.querySelector<HTMLElement>("#ui");
if (!uiHost) throw new Error("index.html has no #ui element");
const ui = mountUi(uiHost);
startGame(host, { ui });
