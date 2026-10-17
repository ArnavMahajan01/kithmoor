import { createSimClient } from "@bridge/sim-client";
import { npcId } from "@shared/ids";

// A dev-only page (specs 200 and 202): starts the real sim worker through the sim client and logs what comes back.
// `ready` and every snapshot go to the browser console; the page shows the latest snapshot, its size, the event count
// and who is thinking. Opened with `npm run worker:page`; never part of the production build.

const status = document.querySelector<HTMLElement>("#status");
const errors = document.querySelector<HTMLElement>("#errors");
const view = document.querySelector<HTMLElement>("#snapshot");
const client = createSimClient();
const seen = { snapshots: 0, events: 0, thinking: [] as readonly string[] };
const encoder = new TextEncoder();

client.onSnapshot((snapshot) => {
  seen.snapshots += 1;
  const json = JSON.stringify(snapshot);
  console.log("snapshot", seen.snapshots, `${encoder.encode(json).length} bytes`, snapshot);
  if (status) {
    status.textContent =
      `Day ${snapshot.time.day} ${String(Math.floor(snapshot.time.minute / 60)).padStart(2, "0")}:` +
      `${String(snapshot.time.minute % 60).padStart(2, "0")} · ${snapshot.speed} min/s` +
      `${snapshot.paused ? " · paused" : ""} · snapshot ${seen.snapshots} (${encoder.encode(json).length} bytes)` +
      ` · ${seen.events} events · thinking: ${seen.thinking.join(", ") || "nobody"}`;
  }
  if (view) view.textContent = JSON.stringify(snapshot, null, 2);
});
client.onEvents((events) => {
  seen.events += events.length;
  console.log("events", events);
});
client.onThinking((npcIds) => {
  seen.thinking = npcIds;
  console.log("thinking", npcIds);
});
client.onError((error) => {
  if (errors)
    errors.textContent = `Error: ${error.message}${error.stopped ? " (loop stopped)" : ""}`;
});

document.querySelector("#pause")?.addEventListener("click", () => client.pause());
document.querySelector("#resume")?.addEventListener("click", () => client.resume());
for (const button of document.querySelectorAll<HTMLButtonElement>("[data-speed]")) {
  button.addEventListener("click", () => client.setSpeed(Number(button.dataset["speed"])));
}
document.querySelector("#inspect")?.addEventListener("click", () => {
  void client.inspectNpc(npcId("npc:mara")).then((mind) => console.log("Mara's mind", mind));
});

const ready = await client.start({ seed: 1, mystery: "stolen-relic" });
console.log("ready", ready);
