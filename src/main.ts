import { startGame } from "@game/main";
import { createLogger } from "@shared/logger";

const host = document.querySelector<HTMLElement>("#game");
if (!host) throw new Error("index.html has no #game element");
createLogger("main").info("kithmoor boot");
startGame(host);
