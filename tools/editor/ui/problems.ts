import { checkLayout, type MapProblem } from "@game/map/checks/layout-checks";
import { groundHeightAt } from "@game/map/ground";
import type { EditorApp } from "../app";
import { readText } from "../api";
import { makeMarker, markerSpots } from "../state/markers";
import { blockedBy, heightFor } from "../state/scatter";
import { fill, h } from "./dom";
import type { BottomTabs } from "./bottom-tabs";

/** Debounced shared checks (220o), with select and explicit undoable fixes. */
export function setupProblems(app: EditorApp, tabs: BottomTabs): void {
  const panel = tabs.add("problems", "Problems");
  let timer: ReturnType<typeof setTimeout> | undefined;
  let credits: string | undefined;
  const fix = (p: MapProblem) => {
    const l = app.store.layout;
    if (p.fix === "ground" && l.ground && app.store.ground) {
      const ids = new Set(p.ids),
        g = l.ground,
        data = app.store.ground;
      app.edit("Drop to ground", {
        items: l.items
          .filter((i) => ids.has(i.id))
          .map((i) => ({
            ...i,
            position: [
              i.position[0],
              groundHeightAt(g, data, i.position[0], i.position[2]),
              i.position[2],
            ],
          })),
      });
    } else if (p.fix === "anchor" && p.location) {
      const blocked = blockedBy({ ...l, paths: [] }, app.catalog, 0);
      const point = markerSpots(
        l,
        p.location,
        1,
        heightFor(l, app.store.ground),
        (x, z) => !blocked(x, z),
      )[0];
      if (point)
        app.edit("Add missing anchor", { markers: [makeMarker(l, "anchor", p.location, point)] });
    }
  };
  const draw = () => {
    const problems = checkLayout(app.store.layout, app.catalog, {
      ground: app.store.ground,
      ...(credits === undefined ? {} : { credits }),
    });
    tabs.label("problems", `Problems (${problems.length})`);
    fill(
      panel,
      ...(problems.length
        ? problems.map((p) =>
            h(
              "div",
              { style: "display:flex;gap:6px;padding:4px" },
              h("button", {
                class: "btn",
                text: `${p.severity === "error" ? "✗" : "△"} ${p.message}`,
                on: {
                  click: () => {
                    app.select(p.ids, "replace");
                    app.focusSelection();
                  },
                },
              }),
              p.fix
                ? h("button", { class: "btn", text: "Fix", on: { click: () => fix(p) } })
                : null,
            ),
          )
        : [h("div", { class: "empty", text: "No problems found" })]),
    );
  };
  app.onRefresh((c) => {
    if (c && !c.layoutChanged) return;
    clearTimeout(timer);
    timer = setTimeout(draw, 200);
  });
  app.onCatalogChange(draw);
  void readText("assets/CREDITS.md").then((text) => {
    credits = text ?? "";
    draw();
  });
}
