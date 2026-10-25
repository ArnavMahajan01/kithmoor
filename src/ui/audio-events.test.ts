import { eventId, objectId, npcId } from "@shared/ids";
import { expect, it } from "vitest";
import type { AudioCue } from "@bridge/audio-cue";
import type { SimClient } from "@bridge/sim-client";
import type { RenderSnapshot } from "@bridge/render-snapshot";
import type { WorldEvent } from "@sim/events";
import { buildRenderSnapshot } from "@bridge/render-snapshot";
import { startingWorld } from "@bridge/starting-world";
import { createSimFeed } from "./sim-feed";
import { ui } from "./state";

it("chimes only for new clues after a baseline, suppresses redelivered pickups and stays quiet on load", () => {
  let snapshot!: (value: RenderSnapshot) => void,
    loaded!: (value: RenderSnapshot) => void,
    events!: (value: readonly WorldEvent[]) => void;
  const client = {
    onSnapshot: (listener: typeof snapshot) => {
      snapshot = listener;
      return () => {};
    },
    onLoaded: (listener: typeof loaded) => {
      loaded = listener;
      return () => {};
    },
    onEvents: (listener: typeof events) => {
      events = listener;
      return () => {};
    },
    onThinking: () => () => {},
    onError: () => () => {},
    onModelStatus: () => () => {},
    requestSnapshot: () => {},
  } as unknown as SimClient;
  const cues: AudioCue[] = [],
    feed = createSimFeed(client, undefined, (cue) => cues.push(cue));
  const base = buildRenderSnapshot(startingWorld(1, null), { speed: 1, paused: false });
  const counts = (clues: number) => ({ ...base, journalCounts: { clues, rumors: 0 } });
  snapshot(counts(2));
  snapshot(counts(2));
  expect(cues).toEqual([]);
  snapshot(counts(3));
  snapshot(counts(3));
  expect(cues).toEqual(["new-clue"]);
  loaded(counts(8));
  snapshot(counts(8));
  expect(cues).toEqual(["new-clue"]);
  const pickup: WorldEvent = {
    type: "picked_up",
    id: eventId("evt:pickup"),
    time: base.time,
    actorId: "player",
    locationId: base.player.location,
    objectId: objectId("obj:apple"),
    from: { at: base.player.location },
  };
  events([pickup]);
  events([pickup]);
  events([{ ...pickup, id: eventId("evt:npc-pickup"), actorId: npcId("npc:mara") }]);
  expect(cues).toEqual(["new-clue", "pickup"]);
  feed.dispose();
  ui.reset();
});
