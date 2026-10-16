import { describe, expect, it } from "vitest";
import { STARTER_NPCS } from "@content/npcs";
import { locationId, npcId } from "@shared/ids";
import { execMoveTo } from "@sim/actions/move-to";
import { buildNames } from "@sim/perception-text";
import { tick } from "@sim/scheduler";
import { EMPTY_WALK_UI } from "./walk-view";
import { flowPicture, mapPicture, partOf, partsOf, renderAnimTab, worldsAround } from "./anim-view";
import { WALKTHROUGHS } from "./walkthroughs";
import { village } from "./walkthroughs/kit";

const names = (w: Parameters<typeof buildNames>[0]) => buildNames(w, STARTER_NPCS);

describe("the Animated tab", () => {
  it("knows which part of the code a function is in", () => {
    expect(partOf("src/sim/scheduler.ts#tick")).toBe("sim");
    expect(partOf("src/minds/decide/decide.ts#decide")).toBe("minds");
    expect(partOf("src/brain/queue.ts#createQueuedBrain")).toBe("brain");
    expect(partOf("src/brain/adapters/mock.ts#createMockBrain")).toBe("model");
    expect(partOf("src/content/locations.ts#x")).toBe("content");
    expect(partOf("tools/sim-cli/runner.ts#runSim")).toBe("tools");
    expect(
      partsOf({
        title: "",
        text: "",
        code: ["src/minds/a.ts#x", "src/sim/b.ts#y", "src/minds/c.ts#z"],
      }),
    ).toEqual(["minds", "sim"]);
  });

  it("walks a villager who moved along their real route", () => {
    const start = village();
    const set = execMoveTo(start, npcId("npc:tom"), locationId("loc:well"));
    if (!set.ok) throw new Error(set.error.message);
    const arrived = tick(set.value.world, 10);
    const svg = mapPicture(arrived, start, names(arrived));
    expect(svg).toContain("animateMotion");
    expect(svg).toContain("Tom arrived at The Well.");
    expect(mapPicture(start, start, names(start))).not.toContain("animateMotion");
  });

  it("sends a packet from the part working before to the part working now", () => {
    const steps = [
      { title: "a", text: "a", code: ["src/minds/decide/decide.ts#decide"] },
      { title: "b", text: "b", code: ["src/brain/queue.ts#createQueuedBrain"] },
    ];
    expect(flowPicture(steps, 0)).not.toContain("animateMotion");
    expect(flowPicture(steps, 1)).toContain("animateMotion");
    expect(flowPicture(steps, 1)).toContain("createQueuedBrain()");
  });

  it("uses the nearest world at or before a step, and the one before that", () => {
    const a = village();
    const b = tick(a, 10);
    const steps = [
      { title: "1", text: "", world: a },
      { title: "2", text: "" },
      { title: "3", text: "", world: b },
    ];
    expect(worldsAround(steps, 1)).toEqual({ now: a, before: null });
    expect(worldsAround(steps, 2)).toEqual({ now: b, before: a });
  });

  it("draws every step of every walkthrough", async () => {
    let withVillage = 0;
    for (const [guide, walk] of Object.entries(WALKTHROUGHS)) {
      const steps = await walk.run();
      if (steps.some((s) => s.world)) withVillage += 1;
      steps.forEach((_, i) => {
        const html = renderAnimTab(walk.intro, steps, { ...EMPTY_WALK_UI, step: i }, names);
        expect(html, `${guide} step ${i + 1}`).toContain('class="flow"');
      });
    }
    expect(withVillage).toBeGreaterThan(30);
  });
});
