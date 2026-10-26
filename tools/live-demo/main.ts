import { createSaveStore } from "@persistence/idb-store";
import type { SaveSlot } from "@persistence/save-slot";
import type { RenderSnapshot } from "@bridge/render-snapshot";
import { EngineStore } from "@babylonjs/core/Engines/engineStore";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { startGame } from "@game/main";
import { createSimClient, type SimClient } from "@bridge/sim-client";
import { mountUi } from "@ui/mount";
import { ui } from "@ui/state";
import { ALL_NPCS } from "@content/npcs";
import { npcId } from "@shared/ids";

/** Dev-only full 3D game with real workers and navmesh, using labelled scripted brains for repeatable captures. */
const gameHost = document.querySelector<HTMLElement>("#game"),
  uiHost = document.querySelector<HTMLElement>("#ui");
if (!gameHost || !uiHost) throw new Error("Missing demo hosts");
const overlay = mountUi(uiHost),
  events: string[] = [];
let client: SimClient | null = null,
  latest: RenderSnapshot | null = null,
  follow = true,
  focused = "npc:tom",
  ready = false;
const parameters = new URLSearchParams(location.search);
const demoSpeed = parameters.has("relaxed") ? 1 : 2;
function makeClient(): SimClient {
  ready = false;
  latest = null;
  events.length = 0;
  const next = createSimClient({
    saveStore: createSaveStore(
      parameters.get("storage") ??
        (parameters.has("title") ? "kithmoor-saves" : "kithmoor-live-demo-saves"),
    ),
    createWorker: () => {
      const url = new URL("./worker.ts", import.meta.url);
      if (new URLSearchParams(location.search).has("journal")) url.searchParams.set("journal", "1");
      if (parameters.has("relaxed")) url.searchParams.set("relaxed", "1");
      if (parameters.has("sleep")) url.searchParams.set("sleep", "1");
      if (parameters.has("night")) url.searchParams.set("night", "1");
      if (parameters.has("slow")) url.searchParams.set("slow", "1");
      if (parameters.has("arrival")) url.searchParams.set("arrival", "1");
      if (parameters.has("full")) url.searchParams.set("full", "1");
      if (parameters.has("daycard")) url.searchParams.set("daycard", "1");
      if (parameters.has("dawn")) url.searchParams.set("dawn", "1");
      return new Worker(url, { type: "module" });
    },
  });
  next.onSnapshot((snapshot) => {
    if (client === next) latest = snapshot;
  });
  next.onEvents((batch) => {
    if (client !== next) return;
    for (const event of batch)
      if (["said", "arrived", "conversation_started", "conversation_ended"].includes(event.type))
        events.push(JSON.stringify(event));
  });
  return next;
}
const game = startGame(gameHost, {
  startAtTitle: parameters.has("title"),
  ui: overlay,
  createSimClient: () => {
    client = makeClient();
    return client;
  },
});
const badge = document.createElement("div");
badge.textContent = parameters.has("slow")
  ? "Live 3D village · scripted decisions with a 9 s test delay"
  : "Live 3D village · scripted decisions · real worker and simulation";
badge.style.cssText =
  "position:fixed;bottom:4px;left:12px;pointer-events:none;color:var(--text-primary);background:var(--bg-panel);font:14px sans-serif;z-index:50;padding:4px";
document.body.append(badge);
const check = setInterval(() => {
  const scene = EngineStore.LastCreatedScene,
    player = scene?.getTransformNodeByName("player");
  if (!client || !scene?.activeCamera || !player || !scene.getTransformNodeByName("npc:tom"))
    return;
  if (!ready) {
    ready = true;
    client.setSpeed(demoSpeed);
    if (!new URLSearchParams(location.search).has("manual"))
      setTimeout(() => client?.resume(), 1000);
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
  graphics: () => { hardwareScale: number | null; meshes: number };
  start: () => void;
  title: () => void;
  save: (slot: SaveSlot) => Promise<string>;
  load: (slot: SaveSlot) => Promise<void>;
  ready: () => boolean;
  events: () => readonly string[];
  follow: (id: string | null) => void;
  hideBadge: () => void;
  /** Dev capture control: relocate the render player to an authored anchor; ordinary zone sync reports it. */
  visit: (place: string) => boolean;
  visitBed: () => boolean;
}
declare global {
  interface Window {
    liveVillageDemo?: DemoControls;
  }
}
window.liveVillageDemo = {
  snapshot: () => (ui.titleVisible.peek() ? null : latest),
  graphics: () => ({
    hardwareScale: EngineStore.LastCreatedEngine?.getHardwareScalingLevel() ?? null,
    meshes: EngineStore.LastCreatedScene?.meshes.length ?? 0,
  }),
  positions: () =>
    Object.fromEntries(
      [
        ...(parameters.has("full")
          ? ALL_NPCS.map((npc) => npc.id)
          : ["npc:mara", "npc:tom", "npc:elda"]),
        "player",
      ].map((id) => {
        const p = EngineStore.LastCreatedScene?.getTransformNodeByName(id)?.position;
        return [id, p ? [p.x, p.y, p.z] : []];
      }),
    ),
  start: () => {
    client?.setSpeed(demoSpeed);
    client?.resume();
  },
  save: (slot) => (client ? client.save(slot) : Promise.reject(new Error("Demo not ready"))),
  load: (slot) => (client ? client.load(slot) : Promise.reject(new Error("Demo not ready"))),
  ready: () => ready && !ui.titleVisible.peek(),
  title: () => ui.gameActions.peek()?.title(),
  events: () => events,
  follow: (id) => {
    follow = id !== null;
    if (id) focused = id;
  },
  hideBadge: () => badge.remove(),
  visitBed: () => {
    const player = EngineStore.LastCreatedScene?.getTransformNodeByName("player");
    if (!player) return false;
    follow = false;
    player.setEnabled(true);
    player.position.set(11.5, 0, 1.35);
    player.rotation.y = 0;
    return true;
  },
  visit: (place) => {
    const scene = EngineStore.LastCreatedScene;
    const player = scene?.getTransformNodeByName("player");
    const anchor = scene?.getTransformNodeByName(`anchor:${place.replace(/^loc:/, "")}:1`);
    if (!player || !anchor) return false;
    follow = false;
    player.position.copyFrom(anchor.getAbsolutePosition());
    if (parameters.has("full") && place === "loc:well")
      player.position.addInPlace(new Vector3(-0.5, 0, -2));
    if (parameters.has("full") && place === "loc:market-stall")
      player.position.addInPlace(new Vector3(0.8, 0, -0.3));
    return true;
  },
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
