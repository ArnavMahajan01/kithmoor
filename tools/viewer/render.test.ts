import { describe, expect, it } from "vitest";
import { locationId, npcId, objectId } from "@shared/ids";
import { STARTER_NPCS } from "@content/npcs";
import { buildNames } from "@sim/perception-text";
import { createStarterWorld } from "../shared/starter-world";
import { MAP_SIZE } from "./layout";
import { escapeHtml, renderApp, renderMap, STEP_MINUTES } from "./render";
import { applyAction, createViewerState, type ViewerState } from "./state";
import { buildMapView } from "./view";

const mara = npcId("npc:mara");
const tom = npcId("npc:tom");
const chapel = locationId("loc:chapel");

function run(state: ViewerState, ...actions: Parameters<typeof applyAction>[1][]): ViewerState {
  return actions.reduce(applyAction, state);
}

describe("escapeHtml", () => {
  it("escapes the characters that can start markup or end an attribute", () => {
    expect(escapeHtml(`<img src=x onerror="a('b')">&`)).toBe(
      "&lt;img src=x onerror=&quot;a(&#39;b&#39;)&quot;&gt;&amp;",
    );
    expect(escapeHtml("plain text")).toBe("plain text");
  });
});

describe("renderMap", () => {
  const world = createStarterWorld(42);
  const view = buildMapView(world, buildNames(world, STARTER_NPCS));
  const svg = renderMap(view, null);

  it("draws every place name, every path with its minutes, and every villager", () => {
    for (const node of view.nodes) expect(svg).toContain(`>${escapeHtml(node.name)}</text>`);
    expect((svg.match(/class="path"/g) ?? []).length).toBe(11);
    expect(svg).toContain(">8m</text>");
    expect(svg).toContain(">15m</text>");
    expect((svg.match(/class="actor/g) ?? []).length).toBe(4);
    expect(svg).toContain('data-npc="npc:mara"');
  });

  it("makes villagers clickable but not the player", () => {
    expect((svg.match(/data-action="select"/g) ?? []).length).toBe(3);
  });

  it("marks the selected villager", () => {
    expect(renderMap(view, mara)).toContain(
      'class="actor selected" data-action="select" data-npc="npc:mara"',
    );
    expect(svg).not.toContain("selected");
  });

  it("keeps every coordinate inside the drawing area", () => {
    const numbers = [...svg.matchAll(/ (?:x|cx|x1|x2)="(-?[\d.]+)"/g)].map((m) => Number(m[1]));
    for (const value of numbers) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(MAP_SIZE.width);
    }
    expect(svg).toContain(`viewBox="0 0 ${MAP_SIZE.width} ${MAP_SIZE.height}"`);
  });

  it("escapes names and tooltips that come from the world", () => {
    const hostile = {
      ...view,
      nodes: view.nodes.map((node, i) =>
        i === 0 ? { ...node, name: "<script>alert(1)</script>", objects: ['"><b>x</b>'] } : node,
      ),
    };
    const html = renderMap(hostile, null);
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<b>");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
  });
});

describe("renderApp", () => {
  it("shows the clock, step buttons, seed box, and the map for a fresh state", () => {
    const html = renderApp(createViewerState(42));
    expect(html).toContain("Day 1, 06:00");
    expect(html).toContain("(dawn)");
    for (const minutes of STEP_MINUTES) {
      expect(html).toContain(`data-action="step" data-minutes="${minutes}"`);
    }
    expect(html).toContain('id="seed-input" value="42"');
    expect(html).toContain('data-action="reset"');
    expect(html).toContain("<svg");
    expect(html).toContain("Select a villager");
    expect(html).not.toContain('class="notice"');
  });

  it("shows who is due, no events yet, and a healthy world at the start", () => {
    const html = renderApp(createViewerState(42));
    expect(html).toMatch(/Due to think[\s\S]*Elda[\s\S]*Mara[\s\S]*Tom/);
    expect(html).toContain("no events yet");
    expect(html).toContain('<li class="good">no problems</li>');
  });

  it("shows the inspector and every control once a villager is selected", () => {
    const html = renderApp(run(createViewerState(42), { type: "select", npc: mara }));
    expect(html).toContain("<h2>Mara</h2>");
    expect(html).toContain("Chapel keeper");
    expect(html).toContain("Would see and hear now");
    expect(html).toContain("Chapel Key");
    for (const action of [
      "look",
      "schedule",
      "say",
      "pickUp",
      "drop",
      "give",
      "wait",
      "walk",
      "teleport",
      "use",
      "clearPlan",
    ]) {
      expect(html).toContain(`data-action="${action}"`);
    }
    expect(html).toContain('class="pick active"');
    expect(html).toContain("Dev edit:");
  });

  it("has the use, say-to, plan, and queue controls", () => {
    const state = run(
      createViewerState(42),
      { type: "select", npc: mara },
      { type: "teleport", to: chapel },
    );
    const html = renderApp(state);
    expect(html).toMatch(/id="use-object">[\s\S]*Chapel Key[\s\S]*Reliquary/);
    expect(html).toMatch(
      /id="use-target"><option value="">\(nothing: the place\)<\/option>[\s\S]*yourself/,
    );
    expect(html).toContain('id="say-to"><option value="">everyone</option>');
    expect(html).toContain('id="queue-step"');
    expect(html).toContain("<th>Plan</th><td>none</td>");
    expect(html).toMatch(/data-action="clearPlan" disabled/);
  });

  it("shows a plan and turns on Clear plan once there is one", () => {
    const state = run(
      createViewerState(42),
      { type: "select", npc: mara },
      { type: "walk", to: chapel, queue: true },
      { type: "wait", minutes: 10, activity: "praying", queue: true },
    );
    const html = renderApp(state);
    expect(html).toContain("1. walk to The Chapel");
    expect(html).toContain("2. wait 10 min (praying)");
    expect(html).not.toMatch(/data-action="clearPlan" disabled/);
  });

  it("shows events as sentences", () => {
    const state = run(
      createViewerState(42),
      { type: "select", npc: tom },
      { type: "pickUp", objectId: objectId("obj:fishing-rod") },
    );
    expect(renderApp(state)).toContain("Tom picked up the fishing rod.");
  });

  it("fills the pickers from the villager's surroundings", () => {
    const state = run(
      createViewerState(42),
      { type: "select", npc: mara },
      { type: "teleport", to: chapel },
    );
    const html = renderApp(state);
    expect(html).toMatch(/id="pick-object">[\s\S]*Candle[\s\S]*Prayer Book[\s\S]*Reliquary/);
    expect(html).toMatch(/id="drop-object">[\s\S]*Chapel Key/);
    expect(html).toMatch(
      /id="drop-into"><option value="">the ground<\/option>[\s\S]*Reliquary \(closed\)/,
    );
    expect(html).toContain('id="give-to"><option value="">nobody here</option>');
    expect(html).toContain('id="wait-minutes" value="30"');
    expect(html).toContain('id="wait-label"');
  });

  it("turns off a button that has nothing to work on", () => {
    const tomHome = renderApp(run(createViewerState(42), { type: "select", npc: tom }));
    expect(tomHome).toMatch(/data-action="drop" disabled/);
    expect(tomHome).toMatch(/data-action="give" disabled/);
    expect(tomHome).not.toMatch(/data-action="pickUp" disabled/);
    const empty = renderApp(
      run(
        createViewerState(42),
        { type: "select", npc: npcId("npc:elda") },
        { type: "teleport", to: locationId("loc:river") },
      ),
    );
    expect(empty).toMatch(/data-action="pickUp" disabled/);
  });

  it("escapes object names shown in the pickers", () => {
    const state = run(createViewerState(42), { type: "select", npc: mara });
    const key = objectId("obj:chapel-key");
    const hostile = {
      ...state,
      world: {
        ...state.world,
        objects: {
          ...state.world.objects,
          [key]: { ...state.world.objects[key]!, name: "<b>Key</b>" },
        },
      },
    };
    const html = renderApp(hostile);
    expect(html).not.toContain("<b>Key</b>");
    expect(html).toContain("&lt;b&gt;Key&lt;/b&gt;");
  });

  it("shows the last look and the notice", () => {
    const state = run(createViewerState(42), { type: "select", npc: mara }, { type: "look" });
    const html = renderApp(state);
    expect(html).toContain("<h3>Last look</h3>");
    expect(html).toContain("Mara looked around");
  });

  it("escapes speech and notices that come from the user", () => {
    const state = run(
      createViewerState(42),
      { type: "select", npc: tom },
      { type: "say", text: "<script>alert('x')</script>" },
    );
    const html = renderApp(state);
    expect(html).not.toContain("<script>alert");
    expect(html).toContain("&lt;script&gt;alert(&#39;x&#39;)&lt;/script&gt;");
  });

  it("lists events and violations when there are some", () => {
    let state = run(
      createViewerState(42),
      { type: "select", npc: tom },
      { type: "say", text: "Hi" },
    );
    expect(renderApp(state)).toContain("Tom said: &quot;Hi&quot;");
    state = {
      ...state,
      world: {
        ...state.world,
        player: { ...state.world.player, location: locationId("loc:atlantis") },
      },
    };
    expect(renderApp(state)).toContain(
      '<li class="bad">player is at unknown location loc:atlantis</li>',
    );
  });

  it("puts a moved villager on the right place", () => {
    const state = run(
      createViewerState(42),
      { type: "select", npc: tom },
      { type: "teleport", to: chapel },
    );
    const html = renderApp(state);
    expect(html).toContain("Dev edit: Tom teleported");
    expect(html).toMatch(/<td>The Chapel<\/td>/);
  });
});
