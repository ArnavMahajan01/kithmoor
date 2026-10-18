// Marker placement, labels and box handles (220n). Commands own edits; meshes are previews only.
import { Matrix, Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { CreateLineSystem } from "@babylonjs/core/Meshes/Builders/linesBuilder";
import { CreateSphere } from "@babylonjs/core/Meshes/Builders/sphereBuilder";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import type { LayoutMarker, LayoutMarkerKind, Vec3 } from "@game/map/layout";
import { starterLocations } from "@content/locations";
import {
  buildingBox,
  makeMarker,
  markerObjects,
  markerRequirements,
  markerSpots,
  namePart,
} from "../state/markers";
import { blockedBy, heightFor } from "../state/scatter";
import { markerBox } from "../viewport/selection";
import type { EditorApp } from "../app";
import { fill, h, toast } from "./dom";
import { choiceInput, field } from "./fields";
import { button, type Toolbar } from "./toolbar";
import type { BottomTabs } from "./bottom-tabs";

const COLOURS: Record<LayoutMarkerKind, string> = {
  zone: "#62c9ff",
  anchor: "#b6de7a",
  slot: "#ffcb68",
  door: "#e5a0ff",
  spawn: "#ffffff",
  point: "#ff987e",
  block: "#ff5a4e",
};

export function setupMarkerTools(app: EditorApp, toolbar: Toolbar, tabs: BottomTabs): void {
  const scene = app.viewport.scene,
    canvas = app.viewport.engine.getRenderingCanvas()!;
  const panel = tabs.add("locations", "Locations");
  let shown = true,
    placing: LayoutMarkerKind | null = null,
    target = "well",
    objectTarget = markerObjects[0]?.value ?? "reliquary";
  let meshes: AbstractMesh[] = [],
    labels: HTMLElement[] = [];
  let drag: {
    marker: LayoutMarker;
    next: LayoutMarker;
    corner: [number, number] | null;
    startY: number;
    pointer: number;
  } | null = null;
  const materials = new Map(
    Object.entries(COLOURS).map(([kind, hex]) => {
      const m = new StandardMaterial(`editor-marker-${kind}`, scene);
      m.disableLighting = true;
      m.emissiveColor = Color3.FromHexString(hex);
      return [kind, m];
    }),
  );
  const height = () => heightFor(app.store.layout, app.store.ground);
  const ground = (x: number, y: number) =>
    scene.pick(x, y, (m) => m.name.startsWith("nav:"))?.pickedPoint ?? null;
  const position = (): Vec3 => {
    const zone = app.store.layout.markers.find((m) => m.kind === "zone" && m.location === target);
    return zone
      ? [...zone.position]
      : [app.viewport.controls.camera.target.x, 0, app.viewport.controls.camera.target.z];
  };
  const add = (kind: LayoutMarkerKind, p: Vec3) => {
    const m = makeMarker(app.store.layout, kind, kind === "point" ? objectTarget : target, p);
    app.edit(`Add ${kind}`, { markers: [m] });
    app.select([m.id], "replace");
  };
  function missing(
    location: string,
    kind: "zone" | "anchor" | "slot" | "door",
    need: number,
  ): void {
    target = location;
    if (kind === "zone") {
      const points = app.store.layout.markers
        .filter((m) => "location" in m && m.location === location)
        .map((m) => m.position);
      if (!points.length) return add(kind, position());
      const x0 = Math.min(...points.map((p) => p[0])) - 1,
        x1 = Math.max(...points.map((p) => p[0])) + 1;
      const z0 = Math.min(...points.map((p) => p[2])) - 1,
        z1 = Math.max(...points.map((p) => p[2])) + 1;
      const marker = makeMarker(app.store.layout, "zone", location, [
        (x0 + x1) / 2,
        height()((x0 + x1) / 2, (z0 + z1) / 2),
        (z0 + z1) / 2,
      ]);
      if (marker.kind === "zone")
        app.edit("Restore zone", { markers: [{ ...marker, size: [x1 - x0, 3, z1 - z0] }] });
      return;
    }
    if (kind === "anchor" || kind === "slot") {
      let layout = app.store.layout;
      const markers: LayoutMarker[] = [];
      const indoors = starterLocations.find((l) => namePart(l.id) === location)?.indoors;
      const room =
        kind === "slot" && indoors
          ? layout.markers.find((m) => m.kind === "block" && m.name === location)
          : undefined;
      const search =
        room && room.kind === "block"
          ? {
              ...layout,
              markers: layout.markers
                .filter((m) => !(m.kind === "zone" && m.location === location) && m.id !== room.id)
                .concat([
                  {
                    id: `${room.id}-slot-area`,
                    kind: "zone",
                    location,
                    position: room.position,
                    size: room.size,
                    yaw: room.yaw,
                  },
                ]),
            }
          : layout;
      const blocked = blockedBy({ ...layout, paths: [] }, app.catalog, 0);
      const points = markerSpots(
        search,
        location,
        need,
        height(),
        (x, z) => !!room || !blocked(x, z),
      );
      for (const p of points) {
        const m = makeMarker(layout, kind, location, p);
        markers.push(m);
        layout = { ...layout, markers: [...layout.markers, m] };
      }
      if (markers.length) app.edit(`Add ${kind} row`, { markers });
      if (points.length < need)
        toast("Not enough clear ground inside the zone; resize it or move blockers first", "warn");
      return;
    }
    const layout = app.store.layout;
    const blocked = blockedBy({ ...layout, paths: [] }, app.catalog, 0);
    const p = markerSpots(layout, location, 1, height(), (x, z) => !blocked(x, z))[0];
    if (!p)
      return toast("No clear doorstep inside the zone; enlarge its doorstep strip first", "warn");
    const marker = makeMarker(layout, "door", location, p);
    const building = layout.markers.find((m) => m.kind === "block" && m.name === location);
    const centre = building?.position;
    const facing = centre
      ? ((Math.atan2(p[0] - centre[0], p[2] - centre[2]) * 180) / Math.PI + 360) % 360
      : 180;
    if (marker.kind === "door") app.edit("Add door", { markers: [{ ...marker, facing }] });
  }

  function drawPanel(): void {
    const rows = markerRequirements(app.store.layout);
    fill(
      panel,
      h("div", { class: "section-title", text: "Game markers" }),
      field(
        "Location",
        choiceInput(
          target,
          starterLocations.map((l) => ({ value: namePart(l.id), label: l.name })),
          (v) => {
            target = v;
            drawPanel();
          },
        ),
      ),
      field(
        "Object",
        choiceInput(objectTarget, markerObjects, (v) => {
          objectTarget = v;
        }),
      ),
      h("div", {
        class: "muted",
        text: "Choose a marker tool, then click ground. Escape cancels. Select a box to resize its corners or height; facing is in the inspector.",
      }),
      ...Object.keys(COLOURS).map((k) =>
        h("button", {
          class: `btn ${placing === k ? "on" : ""}`,
          text: `Place ${k}`,
          on: {
            click: () => {
              placing = k as LayoutMarkerKind;
              shown = true;
              draw();
              app.transform?.setMode("select");
              for (const b of app.brushes) b.setActive(false);
              drawPanel();
            },
          },
        }),
      ),
      h("button", {
        class: "btn",
        text: "Block buildings",
        on: {
          click: () => {
            let layout = app.store.layout;
            const markers: LayoutMarker[] = [];
            for (const item of layout.items) {
              const entry = app.catalog.get(item.model);
              if (entry?.category !== "building") continue;
              if (layout.markers.some((m) => m.kind === "block" && m.name === item.id)) continue;
              const m = buildingBox(layout, item, entry);
              markers.push(m);
              layout = { ...layout, markers: [...layout.markers, m] };
            }
            if (markers.length) app.edit("Block buildings", { markers });
          },
        },
      }),
      h("button", {
        class: "btn",
        text: "Zone from selected building",
        on: {
          click: () => {
            const item = app.store.layout.items.find((i) => app.store.selection.includes(i.id));
            const e = item && app.catalog.get(item.model);
            if (!item || e?.category !== "building")
              return toast("Select a building first", "warn");
            const old = app.store.layout.markers.find(
              (m) => m.kind === "zone" && m.location === target,
            );
            const zone = buildingBox(app.store.layout, item, e, target);
            app.edit("Zone from building", { markers: [{ ...zone, id: old?.id ?? zone.id }] });
          },
        },
      }),
      ...starterLocations.map((loc) =>
        h(
          "div",
          { style: "padding:8px;border-bottom:1px solid var(--ed-line)" },
          h("strong", { text: loc.name }),
          ...rows
            .filter((r) => r.location === namePart(loc.id) && r.need > 0)
            .map((r) =>
              h("button", {
                class: "btn",
                style: r.have < r.need ? "color:#ff6c68" : "",
                text: `${r.kind}: ${r.have}/${r.need}`,
                title: r.have < r.need ? "Create missing markers" : "Select these markers",
                on: {
                  click: () =>
                    r.have < r.need
                      ? missing(r.location, r.kind, r.need - r.have)
                      : app.select(
                          app.store.layout.markers
                            .filter(
                              (m) =>
                                m.kind === r.kind && "location" in m && m.location === r.location,
                            )
                            .map((m) => m.id),
                          "replace",
                        ),
                },
              }),
            ),
        ),
      ),
    );
  }
  function clear(): void {
    for (const m of meshes) m.dispose();
    meshes = [];
    for (const l of labels) l.remove();
    labels = [];
  }
  function draw(): void {
    clear();
    if (!shown) return;
    for (const saved of app.store.layout.markers) {
      const marker = drag?.next.id === saved.id ? drag.next : saved;
      const c = markerBox(marker),
        pairs = [
          [0, 1],
          [2, 3],
          [4, 5],
          [6, 7],
          [0, 2],
          [1, 3],
          [4, 6],
          [5, 7],
          [0, 4],
          [1, 5],
          [2, 6],
          [3, 7],
        ];
      const line = CreateLineSystem(
        `editor-marker:${marker.id}`,
        { lines: pairs.map(([a, b]) => [c[a!]!, c[b!]!]) },
        scene,
      );
      line.color = Color3.FromHexString(COLOURS[marker.kind]);
      line.isPickable = false;
      meshes.push(line);
      const label = h("span", {
        text:
          marker.kind +
          ":" +
          ("location" in marker
            ? marker.location
            : "object" in marker
              ? marker.object
              : marker.name),
        style: `position:absolute;pointer-events:none;font-size:10px;color:${COLOURS[marker.kind]}`,
      });
      canvas.parentElement!.append(label);
      labels.push(label);
      const point = CreateSphere(
        `editor-marker-pick:${marker.id}`,
        { diameter: 0.5, segments: 6 },
        scene,
      );
      point.position.copyFromFloats(...marker.position);
      point.position.y += 0.2;
      point.material = materials.get(marker.kind)!;
      point.metadata = { marker: marker.id };
      meshes.push(point);
      if (
        app.store.selection.includes(marker.id) &&
        (marker.kind === "zone" || marker.kind === "block")
      ) {
        for (const corner of [[-1, -1], [-1, 1], [1, -1], [1, 1], null] as const) {
          const a = (marker.yaw * Math.PI) / 180,
            x = corner ? (corner[0] * marker.size[0]) / 2 : 0,
            z = corner ? (corner[1] * marker.size[2]) / 2 : 0;
          const handle = CreateSphere(
            "editor-marker-handle",
            { diameter: 0.5, segments: 6 },
            scene,
          );
          handle.position.set(
            marker.position[0] + x * Math.cos(a) + z * Math.sin(a),
            marker.position[1] + (corner ? 0.1 : marker.size[1]),
            marker.position[2] - x * Math.sin(a) + z * Math.cos(a),
          );
          handle.material = materials.get(marker.kind)!;
          handle.metadata = {
            marker: marker.id,
            corner: corner ? [...corner] : null,
            handle: true,
          };
          meshes.push(handle);
        }
      }
    }
  }
  scene.onBeforeRenderObservable.add(() => {
    const camera = scene.activeCamera;
    if (!camera) return;
    const engine = app.viewport.engine,
      w = engine.getRenderWidth(),
      hh = engine.getRenderHeight(),
      scale = canvas.clientWidth / w;
    app.store.layout.markers.forEach((m, i) => {
      const label = labels[i];
      if (!label) return;
      const p = Vector3.Project(
        new Vector3(m.position[0], m.position[1] + 2, m.position[2]),
        Matrix.IdentityReadOnly,
        scene.getTransformMatrix(),
        camera.viewport.toGlobal(w, hh),
      );
      label.style.display = p.z < 0 || p.z > 1 ? "none" : "";
      label.style.left = `${p.x * scale}px`;
      label.style.top = `${p.y * scale}px`;
    });
  });
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0 || e.altKey || !shown) return;
      if (placing) {
        const p = ground(e.offsetX, e.offsetY);
        if (p) {
          add(placing, [p.x, p.y, p.z]);
          placing = null;
          drawPanel();
        }
        e.stopImmediatePropagation();
        return;
      }
      const picked = scene.pick(e.offsetX, e.offsetY, (m) => m.name.startsWith("editor-marker-"));
      const meta = picked?.pickedMesh?.metadata as
        { marker: string; corner: [number, number] | null; handle?: boolean } | undefined;
      if (!meta) return;
      const m = app.store.layout.markers.find((m) => m.id === meta.marker);
      if (!m) return;
      e.stopImmediatePropagation();
      if (meta.handle) {
        drag = { marker: m, next: m, corner: meta.corner, startY: e.clientY, pointer: e.pointerId };
        canvas.setPointerCapture(e.pointerId);
      } else app.select([m.id], e.shiftKey ? "toggle" : "replace");
    },
    true,
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (!drag || drag.pointer !== e.pointerId) return;
      e.stopImmediatePropagation();
      const m = drag.marker;
      if (m.kind !== "zone" && m.kind !== "block") return;
      if (!drag.corner)
        drag.next = {
          ...m,
          size: [m.size[0], Math.max(0.1, m.size[1] + (drag.startY - e.clientY) * 0.05), m.size[2]],
        };
      else {
        const p = ground(e.offsetX, e.offsetY);
        if (!p) return;
        const a = (m.yaw * Math.PI) / 180,
          dx = p.x - m.position[0],
          dz = p.z - m.position[2];
        const x = dx * Math.cos(a) - dz * Math.sin(a),
          z = dx * Math.sin(a) + dz * Math.cos(a);
        const [sx, sz] = drag.corner,
          ox = (-sx * m.size[0]) / 2,
          oz = (-sz * m.size[2]) / 2;
        const nx = sx * Math.max(0.1, sx * (x - ox)),
          nz = sz * Math.max(0.1, sz * (z - oz));
        const cx = ox + nx / 2,
          cz = oz + nz / 2;
        drag.next = {
          ...m,
          size: [Math.abs(nx), m.size[1], Math.abs(nz)],
          position: [
            m.position[0] + cx * Math.cos(a) + cz * Math.sin(a),
            m.position[1],
            m.position[2] - cx * Math.sin(a) + cz * Math.cos(a),
          ],
        };
      }
      app.viewport.preview(
        [],
        app.store.layout.markers.map((m) => (m.id === drag!.next.id ? drag!.next : m)),
      );
      draw();
    },
    true,
  );
  const finish = (e: PointerEvent) => {
    if (!drag || drag.pointer !== e.pointerId) return;
    e.stopImmediatePropagation();
    const d = drag;
    drag = null;
    app.edit("Resize marker", { markers: [d.next] });
  };
  canvas.addEventListener("pointerup", finish, true);
  canvas.addEventListener(
    "pointercancel",
    () => {
      drag = null;
      app.viewport.preview([], app.store.layout.markers);
      draw();
    },
    true,
  );
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      placing = null;
      drawPanel();
    }
  });
  toolbar.addGroup(
    button(
      "Markers",
      "Show markers and open Locations",
      () => {
        shown = !shown;
        tabs.show("locations");
        draw();
      },
      { on: () => shown },
    ),
  );
  app.onRefresh((change) => {
    if (!change || change.layoutChanged || change.selectionChanged) {
      drawPanel();
      if (!drag) draw();
    }
  });
  scene.onDisposeObservable.add(() => {
    clear();
    for (const m of materials.values()) m.dispose();
  });
}
