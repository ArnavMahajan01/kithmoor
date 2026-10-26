import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import type { Scene } from "@babylonjs/core/scene";
import { ALL_LOCATIONS, starterLocations } from "@content/locations";
import { ALL_OBJECTS, starterObjects } from "@content/objects";
import type { Logger } from "@shared/logger";
import type { VillageScene } from "./load-village";
import { createNavmesh, type Navmesh } from "./navmesh";
import { readObjectPoints, type ObjectPoints } from "./object-points";
import { readSpawnPoints, type SpawnPoints } from "./spawn-points";
import { readZones, type Zone } from "./zones";

// What the village's markers mean for the game, read once the village is in the scene (specs 221–225): the navmesh,
// the location zones, the player's start and the anchors (put on the navmesh), and the object points and slots. A
// zone or spawn that doesn't match the content stops the load with an error naming it; a navmesh that can't be built
// or an object without a point is a warning, and the game goes on without it.

export interface VillagePlaces {
  /** Null if it couldn't be built (a warning says why). */
  readonly navmesh: Navmesh | null;
  readonly zones: readonly Zone[];
  readonly spawns: SpawnPoints;
  readonly objects: ObjectPoints;
  dispose(): void;
}

/** Whether the dev page asked to see the navmesh (`?navmesh`). */
function showNavmesh(): boolean {
  return (
    import.meta.env.DEV && new URLSearchParams(globalThis.location?.search ?? "").has("navmesh")
  );
}

export async function readVillagePlaces(
  context: { readonly scene: Scene; readonly logger: Logger },
  village: VillageScene,
): Promise<VillagePlaces> {
  const { scene, logger } = context;
  // Only the exact preserved legacy zone set selects starter content. A damaged full layout still fails validation.
  const names = new Set(village.markers.zone.map((marker) => `loc:${marker.parts[0]}`));
  const legacy =
    names.size === starterLocations.length &&
    starterLocations.every((place) => names.has(place.id));
  const locationIds = (legacy ? starterLocations : ALL_LOCATIONS).map((l) => l.id);
  let navmesh: Navmesh | null = null;
  try {
    navmesh = await createNavmesh(scene, village);
  } catch (error) {
    logger.warn(`navmesh: ${error instanceof Error ? error.message : String(error)}`);
  }
  const zones = readZones(village, locationIds);
  const spawns = readSpawnPoints(village, navmesh, locationIds);
  for (const warning of spawns.warnings) logger.warn(`spawn points: ${warning}`);
  const objects = readObjectPoints(village, legacy ? starterObjects : ALL_OBJECTS, locationIds);
  for (const problem of objects.problems) logger.warn(`object points: ${problem}`);

  if (navmesh && showNavmesh()) {
    const debug = navmesh.debugMesh(scene);
    const material = new StandardMaterial("navmesh-debug", scene);
    material.diffuseColor = Color3.FromHexString("#3fd0ff");
    material.emissiveColor = Color3.FromHexString("#1a6f8a");
    material.alpha = 0.55;
    debug.material = material;
    // Just above the ground, so it shows over the grass.
    debug.position.y += 0.06;
    debug.isPickable = false;
  }

  return {
    navmesh,
    zones,
    spawns,
    objects,
    dispose() {
      navmesh?.dispose();
      scene.getMaterialByName("navmesh-debug")?.dispose();
    },
  };
}
