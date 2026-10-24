import type { RenderSnapshot } from "@bridge/render-snapshot";
import { EngineStore } from "@babylonjs/core/Engines/engineStore";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { startGame } from "@game/main";
import { createSimClient } from "@bridge/sim-client";
import { mountUi } from "@ui/mount";
import { ui } from "@ui/state";
import { npcId } from "@shared/ids";

/** Dev-only full 3D game, real worker and navmesh, with explicitly scripted brains for repeatable captures. */
const gameHost = document.querySelector<HTMLElement>("#game"),
  uiHost = document.querySelector<HTMLElement>("#ui");
if (!gameHost || !uiHost) throw new Error("Missing demo hosts");
const overlay = mountUi(uiHost);
const client = createSimClient({
  createWorker: () => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }),
});
const events: string[] = [];
let latest: RenderSnapshot | null = null;
client.onSnapshot((snapshot) => {
  latest = snapshot;
});
client.onEvents((batch) => {
  for (const event of batch)
    if (["said", "arrived", "conversation_started", "conversation_ended"].includes(event.type))
      events.push(JSON.stringify(event));
});
const game = startGame(gameHost, { ui: overlay, createSimClient: () => client });
let follow = true,
  focused = "npc:tom",
  ready = false;
const badge = document.createElement("div");
badge.textContent = "Live 3D village · scripted decisions · real worker and simulation";
badge.style.cssText =
  "position:fixed;bottom:4px;left:12px;pointer-events:none;color:var(--text-primary);background:var(--bg-panel);font:14px sans-serif;z-index:50;padding:4px";
document.body.append(badge);
const check = setInterval(() => {
  const scene = EngineStore.LastCreatedScene,
    player = scene?.getTransformNodeByName("player");
  if (!scene?.activeCamera || !player || !scene.getTransformNodeByName("npc:tom")) return;
  if (!ready) {
    ready = true;
    client.setSpeed(2);
    if (!new URLSearchParams(location.search).has("manual"))
      setTimeout(() => client.resume(), 1000);
    ui.selectNpc(npcId("npc:tom"));
    if (new URLSearchParams(location.search).get("panel") !== "none") ui.open("inspector");
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "+" }));
  }
  const target = scene.getTransformNodeByName(focused);
  if (follow && target?.isEnabled()) {
    player.position.copyFrom(target.position.add(new Vector3(-0.6, 0, -0.6)));
    player.rotation.y = Math.PI / 4;
    player.setEnabled(ui.openPanel.peek() !== "inspector");
  }
}, 50);
export interface DemoControls {
  snapshot: () => RenderSnapshot | null;
  positions: () => Record<string, number[]>;
  start: () => void;
  ready: () => boolean;
  events: () => readonly string[];
  follow: (id: string | null) => void;
  hideBadge: () => void;
}
declare global {
  interface Window {
    liveVillageDemo?: DemoControls;
  }
}
window.liveVillageDemo = {
  snapshot: () => latest,
  positions: () =>
    Object.fromEntries(
      ["npc:mara", "npc:tom", "npc:elda"].map((id) => {
        const p = EngineStore.LastCreatedScene?.getTransformNodeByName(id)?.position;
        return [id, p ? [p.x, p.y, p.z] : []];
      }),
    ),
  start: () => {
    client.setSpeed(2);
    client.resume();
  },
  ready: () => ready,
  events: () => events,
  follow: (id) => {
    follow = id !== null;
    if (id) focused = id;
  },
  hideBadge: () => badge.remove(),
};
window.addEventListener(
  "pagehide",
  () => {
    clearInterval(check);
    game.stop();
    overlay.dispose();
    badge.remove();
    delete window.liveVillageDemo;
  },
  { once: true },
);
