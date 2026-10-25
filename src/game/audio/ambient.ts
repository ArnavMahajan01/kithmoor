import { RIVER, TAVERN, starterLocations, starterLocationEdges } from "@content/locations";
import type { LocationId } from "@shared/ids";
import type { RenderSnapshot } from "@bridge/render-snapshot";
import type { AudioManager } from "./audio-manager";
import type { AudioClipId } from "./assets";
import { createLoopLayer } from "./loop-layer";

const outdoors = new Set(
  starterLocations.filter((place) => !place.indoors).map((place) => place.id),
);
const riverNeighbours = new Set(
  starterLocationEdges.flatMap((edge) =>
    edge.from === RIVER ? [edge.to] : edge.to === RIVER ? [edge.from] : [],
  ),
);
export interface AmbientLevels {
  readonly birds: number;
  readonly crickets: number;
  readonly river: number;
  readonly tavern: number;
}
/** Named-zone ambience, without 3D panning or simulation mutation. Unknown zones stay quiet. O(1). */
export function ambientLevels(location: LocationId, minute: number): AmbientLevels {
  const day = minute >= 300 && minute < 1080;
  return {
    birds: outdoors.has(location) && day ? 0.35 : 0,
    crickets: outdoors.has(location) && !day ? 0.28 : 0,
    river: location === RIVER ? 0.85 : riverNeighbours.has(location) ? 0.2 : 0,
    tavern: location === TAVERN ? 0.16 : 0,
  };
}

/** Snapshot time/location selects targets; audio-clock ramps continue smoothly between updates. */
export function createAmbientAudio(
  audio: AudioManager,
  load: (id: AudioClipId) => Promise<AudioBuffer | null>,
) {
  const nature = createLoopLayer(audio, "ambient", load),
    water = createLoopLayer(audio, "ambient", load),
    room = createLoopLayer(audio, "ambient", load);
  return {
    snapshot(snapshot: RenderSnapshot): void {
      const levels = ambientLevels(snapshot.player.location, snapshot.time.minute);
      nature.set(
        levels.birds > 0 ? "birds" : levels.crickets > 0 ? "crickets" : null,
        levels.birds || levels.crickets,
      );
      water.set(levels.river > 0 ? "river" : null, levels.river);
      room.set(levels.tavern > 0 ? "tavern" : null, levels.tavern);
    },
    dispose() {
      nature.dispose();
      water.dispose();
      room.dispose();
    },
  };
}
