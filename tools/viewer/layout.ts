import type { LocationId } from "@shared/ids";
import { compareStrings } from "@shared/records";

// Where each place is drawn on the viewer's map. Positions belong to the viewer; the sim has no coordinates.

export interface Point {
  readonly x: number;
  readonly y: number;
}

export const MAP_SIZE = { width: 800, height: 520 } as const;

const POSITIONS: Readonly<Record<string, Point>> = {
  "loc:square": { x: 400, y: 230 },
  "loc:tavern": { x: 560, y: 175 },
  "loc:cottage-elda": { x: 690, y: 100 },
  "loc:chapel": { x: 255, y: 150 },
  "loc:cottage-mara": { x: 120, y: 85 },
  "loc:well": { x: 350, y: 345 },
  "loc:river": { x: 440, y: 450 },
  "loc:cottage-tom": { x: 225, y: 430 },
  "loc:farm": { x: 590, y: 330 },
  "loc:forest-edge": { x: 685, y: 445 },
};

/**
 * A position for every location. Places without a fixed spot share a circle around the middle of the map, in
 * id order, so new content still shows up. Time O(L log L), space O(L) for L locations.
 */
export function layoutLocations(ids: readonly LocationId[]): Map<LocationId, Point> {
  const layout = new Map<LocationId, Point>();
  const unplaced: LocationId[] = [];
  for (const id of ids) {
    const fixed = POSITIONS[id];
    if (fixed) layout.set(id, fixed);
    else unplaced.push(id);
  }
  const center = { x: MAP_SIZE.width / 2, y: MAP_SIZE.height / 2 };
  const radius = Math.min(MAP_SIZE.width, MAP_SIZE.height) / 2 - 40;
  unplaced.sort(compareStrings);
  unplaced.forEach((id, index) => {
    const angle = (2 * Math.PI * index) / unplaced.length - Math.PI / 2;
    layout.set(id, {
      x: Math.round(center.x + radius * Math.cos(angle)),
      y: Math.round(center.y + radius * Math.sin(angle)),
    });
  });
  return layout;
}
