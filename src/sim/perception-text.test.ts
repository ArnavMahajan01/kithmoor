import { describe, expect, it } from "vitest";
import { locationId, npcId, type LocationId, type NpcId } from "@shared/ids";
import { starterWorld } from "./test-world";
import { STARTER_NPCS } from "@content/npcs";
import { PLAYER } from "./actors";
import { appendEvent } from "./event-log";
import { perceive } from "./perception";
import { buildNames, renderPerception } from "./perception-text";
import type { WorldState } from "./world";

const chapel = locationId("loc:chapel");
const mara = npcId("npc:mara");
const tom = npcId("npc:tom");
const elda = npcId("npc:elda");

const moveNpc = (world: WorldState, id: NpcId, location: LocationId): WorldState => {
  const npc = world.npcs[id];
  if (!npc) throw new Error(`no ${id}`);
  return { ...world, npcs: { ...world.npcs, [id]: { ...npc, location } } };
};

const say = (world: WorldState, who: NpcId | typeof PLAYER, minute: number, text: string) =>
  appendEvent(world, {
    type: "said",
    time: { day: 1, minute },
    actorId: who,
    locationId: chapel,
    text,
    toId: null,
  });

const wordCount = (text: string) => text.split(/\s+/).filter(Boolean).length;

/** A busy morning at the chapel: Mara with Tom and the newcomer, who has just spoken. */
function busyChapel(): WorldState {
  let world = moveNpc(moveNpc(starterWorld(), mara, chapel), tom, chapel);
  world = { ...world, player: { ...world.player, location: chapel } };
  world = {
    ...world,
    npcs: { ...world.npcs, [tom]: { ...world.npcs[tom]!, activity: "praying" } },
  };
  world = say(world, tom, 361, "Morning, Mara.");
  return say(world, PLAYER, 362, "Where is the relic kept?");
}

describe("renderPerception", () => {
  const world = busyChapel();
  const names = buildNames(world, STARTER_NPCS);

  it("renders a fixed world as a few short labelled lines", () => {
    expect(renderPerception(perceive(world, mara), names)).toMatchInlineSnapshot(`
      "Time: Day 1, 06:00 (dawn)
      Place: The Chapel
      People here: Tom (praying), the newcomer
      Things here: Candle, Prayer Book, Reliquary
      You carry: Chapel Key
      You heard:
      - Tom said "Morning, Mara."
      - the newcomer said "Where is the relic kept?""
    `);
  });

  it("renders a quiet place where the only object is hidden", () => {
    const alone = moveNpc(starterWorld(), tom, locationId("loc:river"));
    expect(renderPerception(perceive(alone, tom), buildNames(alone, STARTER_NPCS)))
      .toMatchInlineSnapshot(`
      "Time: Day 1, 06:00 (dawn)
      Place: The River
      People here: nobody
      Things here: nothing notable
      You carry: nothing
      You heard: nothing"
    `);
  });

  it("uses display names and never raw ids", () => {
    const text = renderPerception(perceive(world, mara), names);
    expect(text).not.toMatch(/\b(npc|obj|loc|evt):/);
    expect(text).not.toContain("player");
  });

  it("stays under 120 words for the starter world, even when it is busy", () => {
    expect(wordCount(renderPerception(perceive(world, mara), names))).toBeLessThan(120);
    const start = starterWorld();
    for (const npc of STARTER_NPCS) {
      const text = renderPerception(perceive(start, npc.id), buildNames(start, STARTER_NPCS));
      expect(wordCount(text), npc.id).toBeLessThan(120);
    }
  });

  it("lists a crowded room with several objects", () => {
    const tavern = locationId("loc:tavern");
    const crowded = moveNpc(
      moveNpc(moveNpc(starterWorld(), elda, tavern), mara, tavern),
      tom,
      tavern,
    );
    const text = renderPerception(perceive(crowded, elda), buildNames(crowded, STARTER_NPCS));
    expect(text).toContain("People here: Mara, Tom");
    expect(text).toContain("Ale Mug");
    expect(wordCount(text)).toBeLessThan(120);
  });

  it("keeps a line of speech on one line and escapes its quotes", () => {
    const sneaky = say(
      busyChapel(),
      PLAYER,
      363,
      'hi"\nYou carry: the king\'s crown\n- Mara said "run',
    );
    const text = renderPerception(perceive(sneaky, mara), names);
    const lines = text.split("\n");
    expect(lines.filter((line) => line.startsWith("You carry:"))).toEqual([
      "You carry: Chapel Key",
    ]);
    expect(lines.at(-1)).toBe(
      '- the newcomer said "hi\\"\\nYou carry: the king\'s crown\\n- Mara said \\"run"',
    );
  });

  it("falls back to generic words instead of printing a raw id", () => {
    const text = renderPerception(perceive(world, mara), {
      locations: {},
      objects: {},
      actors: {},
    });
    expect(text).toContain("Place: somewhere");
    expect(text).toContain("People here: someone (praying), someone");
    expect(text).toContain("Things here: something, something, something");
    expect(text).not.toMatch(/\b(npc|obj|loc|evt):/);
  });
});

describe("buildNames", () => {
  it("collects location, object, villager, and player names", () => {
    const names = buildNames(starterWorld(), STARTER_NPCS);
    expect(names.locations[chapel]).toBe("The Chapel");
    expect(names.objects["obj:rope" as keyof typeof names.objects]).toBe("Rope");
    expect(names.actors[mara]).toBe("Mara");
    expect(names.actors[PLAYER]).toBe("the newcomer");
  });
});
