import { ALL_OBJECTS, ALL_PLACEMENTS } from "@content/objects";
// Layout checks shared by the editor and map:check (220o). Warnings never prohibit saving.
import { ALL_LOCATIONS, ALL_LOCATION_EDGES } from "@content/locations";
import { triangleBudget, type CatalogEntry } from "../catalog";
import { groundHeightAt, type GroundData } from "../ground";
import { markerNodeName, SCATTER_STRIDE, type MapLayout, type LayoutMarker } from "../layout";
import { waterBlocks } from "../terrain-features";
import { villageContent } from "./content";
import { checkScene, type SceneNode } from "./scene-rules";

export interface MapProblem {
  readonly rule: string;
  readonly severity: "error" | "warning";
  readonly message: string;
  readonly ids: readonly string[];
  readonly fix?: "ground" | "anchor";
  readonly location?: string;
}
export interface CheckOptions {
  readonly ground?: GroundData | null;
  readonly credits?: string;
}
const part = (id: string) => id.slice(id.indexOf(":") + 1);

/** Markers in the checker's coordinate system: x east, y north (not height). Time/space O(M). */
export function layoutNodes(layout: MapLayout): SceneNode[] {
  const markers: LayoutMarker[] = [...layout.markers, ...waterBlocks(layout.water)];
  const nodes: SceneNode[] = markers.map((m) => {
    const name = markerNodeName(m),
      [x, , z] = m.position;
    return {
      name,
      kind: m.kind,
      parts: name.split(":").slice(1),
      at: { x, y: z },
      area:
        m.kind === "zone" || m.kind === "block"
          ? {
              x0: x - m.size[0] / 2,
              x1: x + m.size[0] / 2,
              y0: z - m.size[2] / 2,
              y1: z + m.size[2] / 2,
              yaw: m.yaw,
            }
          : null,
      extras: "facing" in m && m.facing !== undefined ? { facing: m.facing } : {},
    };
  });
  if (layout.ground)
    nodes.push({
      name: "nav:ground",
      kind: "nav",
      parts: ["ground"],
      at: { x: 0, y: 0 },
      area: null,
      extras: {},
    });
  return nodes;
}

/** The same convention, content, asset and geometry rules on every caller. Time O(N log N + M² + B²), space O(N+M).
 * M is the small marker set; B whole buildings. Building pairs use an x-axis sweep to reject disjoint footprints.
 */
export function checkLayout(
  layout: MapLayout,
  catalog: ReadonlyMap<string, CatalogEntry>,
  options: CheckOptions = {},
): MapProblem[] {
  const problems: MapProblem[] = [];
  const push = (
    rule: string,
    severity: MapProblem["severity"],
    message: string,
    ids: readonly string[] = [],
    extra: Partial<MapProblem> = {},
  ) => problems.push({ rule, severity, message, ids, ...extra });
  const nodes = layoutNodes(layout),
    byName = new Map(layout.markers.map((m) => [markerNodeName(m), m.id]));
  for (const message of checkScene(
    nodes,
    villageContent(ALL_LOCATIONS, ALL_OBJECTS, ALL_PLACEMENTS),
  )) {
    const names =
      message.match(/(?:zone|spawn|anchor|point|slot|door|block):[a-z0-9_-]+(?::\d+)?/g) ?? [];
    const ids = names.flatMap((n) => (byName.has(n) ? [byName.get(n)!] : []));
    const missingAnchor = /^([a-z0-9_-]+): \d+ anchors, needs/.exec(message);
    push(
      "conventions",
      "error",
      message,
      ids,
      missingAnchor ? { fix: "anchor", location: missingAnchor[1]! } : {},
    );
  }
  const assemblies = new Set(layout.groups.filter((g) => g.together).map((g) => g.id));
  const used = new Set<string>();
  const modelIds = new Map<string, string[]>();
  let triangles = 0;
  for (const item of layout.items) {
    const entry = catalog.get(item.model);
    used.add(item.model);
    const ids = modelIds.get(item.model) ?? [];
    ids.push(item.id);
    modelIds.set(item.model, ids);
    if (!entry) {
      push("model", "error", `${item.id}: unknown model ${item.model}`, [item.id]);
      continue;
    }
    if (!item.hidden) triangles += entry.triangles;
    if (
      layout.ground &&
      options.ground &&
      item.followGround &&
      !(item.group && assemblies.has(item.group))
    ) {
      const y = groundHeightAt(layout.ground, options.ground, item.position[0], item.position[2]);
      if (Math.abs(item.position[1] - y) > 0.15)
        push(
          "ground",
          "warning",
          `${item.id}: origin is ${(item.position[1] - y).toFixed(2)} m above/below ground`,
          [item.id],
          { fix: "ground" },
        );
    }
  }
  for (const layer of layout.scatter) {
    layer.models.forEach((key) => used.add(key));
    for (let i = 0; i < layer.instances.length; i += SCATTER_STRIDE) {
      const model = layer.models[layer.instances[i]!];
      if (!model || !catalog.has(model)) {
        push("scatter-model", "error", `${layer.id}: invalid scatter model index or catalog key`, [
          layer.id,
        ]);
        break;
      }
      if (layer.instances[i + 5]! <= 0) {
        push("scatter-scale", "error", `${layer.id}: scatter scale must be positive`, [layer.id]);
        break;
      }
      triangles += catalog.get(model)!.triangles;
    }
  }
  for (const key of used) {
    const e = catalog.get(key);
    if (!e) continue;
    const ids = modelIds.get(key) ?? [];
    if (e.triangles > triangleBudget(e))
      push(
        "model-budget",
        "warning",
        `${key}: ${e.triangles} triangles exceeds category budget ${triangleBudget(e)}`,
        ids,
      );
    if (!e.credit.trim() || (options.credits !== undefined && !options.credits.includes(e.credit)))
      push("credit", "error", `${key}: missing credit in assets/CREDITS.md`, ids);
  }
  // There is no numerical whole-scene budget in ui-context yet. Report cost without inventing a budget.
  const buildings = layout.items
    .flatMap((i) => {
      const e = catalog.get(i.model);
      if (e?.category !== "building" || i.hidden) return [];
      const angle = (i.yaw * Math.PI) / 180,
        cos = Math.abs(Math.cos(angle)),
        sin = Math.abs(Math.sin(angle));
      const w = (e.bounds.max[0] - e.bounds.min[0]) * Math.abs(i.scale[0]),
        d = (e.bounds.max[2] - e.bounds.min[2]) * Math.abs(i.scale[2]);
      const mx = ((e.bounds.min[0] + e.bounds.max[0]) / 2) * i.scale[0],
        mz = ((e.bounds.min[2] + e.bounds.max[2]) / 2) * i.scale[2];
      const x = i.position[0] + mx * Math.cos(angle) + mz * Math.sin(angle),
        z = i.position[2] - mx * Math.sin(angle) + mz * Math.cos(angle);
      return [
        {
          id: i.id,
          x0: x - (w * cos + d * sin) / 2,
          x1: x + (w * cos + d * sin) / 2,
          z0: z - (w * sin + d * cos) / 2,
          z1: z + (w * sin + d * cos) / 2,
        },
      ];
    })
    .sort((a, b) => a.x0 - b.x0);
  for (let i = 0; i < buildings.length; i++)
    for (let j = i + 1; j < buildings.length; j++) {
      const a = buildings[i]!,
        b = buildings[j]!;
      if (b.x0 >= a.x1) break;
      if (a.z0 < b.z1 && b.z0 < a.z1)
        push(
          "building-overlap",
          "warning",
          `${a.id} and ${b.id}: building footprints may overlap`,
          [a.id, b.id],
        );
    }
  const edges = new Map(
    ALL_LOCATION_EDGES.map((e) => [[part(e.from), part(e.to)].sort().join("|"), e.minutes]),
  );
  const represented = new Set<string>();
  for (const p of layout.paths) {
    if (!p.from || !p.to) {
      push("path-link", "warning", `${p.id}: path has no content endpoints`, [p.id]);
      continue;
    }
    const key = [p.from, p.to].sort().join("|"),
      minutes = edges.get(key);
    represented.add(key);
    if (minutes === undefined)
      push("path-edge", "error", `${p.id}: no content edge from ${p.from} to ${p.to}`, [p.id]);
    else {
      let length = 0;
      for (let i = 1; i < p.points.length; i++)
        length += Math.hypot(
          p.points[i]![0] - p.points[i - 1]![0],
          p.points[i]![1] - p.points[i - 1]![1],
        );
      if (length <= 0)
        push("path-length", "error", `${p.id}: path has zero walking distance`, [p.id]);
      // Walking speed is unspecified until movement; expose distance and content time without inventing a conversion.
      if (length > 0)
        push(
          "walking-time",
          "warning",
          `${p.id}: ${length.toFixed(1)} m for ${minutes} sim minutes (${(length / minutes).toFixed(1)} m per sim minute); review travel scale`,
          [p.id],
        );
    }
  }
  for (const key of edges.keys())
    if (!represented.has(key))
      push(
        "missing-path",
        "warning",
        `${key.replace("|", " → ")}: content edge has no linked path`,
      );
  if (!Number.isFinite(triangles))
    push("scene-budget", "error", "Scene triangle count is not finite");
  return problems;
}
