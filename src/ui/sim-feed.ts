import { signal, type Signal } from "@preact/signals";
import type { NpcId } from "@shared/ids";
import type { RenderSnapshot } from "@bridge/render-snapshot";
import type { SimClient } from "@bridge/sim-client";
import type { WorldEvent } from "@sim/events";

// What the overlay sees of the sim (spec 264): the newest snapshot as a signal, the thinking set, and a way to listen to
// events. One feed per sim client, made when the client starts and disposed when it stops, so every component shares
// one subscription. Components never touch the client's worker; commands go through `send` and nothing else.

export interface SimFeed {
  /** The newest render snapshot (about four a second), or null before the first one. */
  readonly snapshot: Signal<RenderSnapshot | null>;
  /** The villagers waiting on a model call. */
  readonly thinking: Signal<readonly NpcId[]>;
  /** Calls `listener` with each batch of events; returns a function that stops listening. */
  onEvents(listener: (events: readonly WorldEvent[]) => void): () => void;
  /** Sends a player command. */
  send: SimClient["send"];
  /** Stops every subscription to the client. */
  dispose(): void;
}

export function createSimFeed(client: SimClient): SimFeed {
  const snapshot = signal<RenderSnapshot | null>(null);
  const thinking = signal<readonly NpcId[]>([]);
  const stops = [
    client.onSnapshot((next) => {
      snapshot.value = next;
    }),
    client.onThinking((ids) => {
      thinking.value = ids;
    }),
  ];
  // A component that mounts late still gets a picture straight away.
  client.requestSnapshot();
  return {
    snapshot,
    thinking,
    onEvents: (listener) => client.onEvents(listener),
    send: (command) => client.send(command),
    dispose() {
      for (const stop of stops) stop();
    },
  };
}
