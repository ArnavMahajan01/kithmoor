import { deserializeSave, serializeSave } from "@persistence/serialize";
import { hashWorld } from "@sim/hash";
import { startingWorld } from "@bridge/starting-world";
import { SaveSchema } from "@persistence/save-schema";
import type { Walkthroughs } from "./types";
export const SAVES: Walkthroughs = {
  "25-save-load/00-overview.md": {
    intro: "Validate the complete save before allowing it to replace a running world.",
    run() {
      const world = startingWorld(42, "stolen-relic");
      const save = {
        version: 1,
        savedAt: "2026-10-24T00:00:00.000Z",
        world,
        rngState: world.rngState,
        meta: {
          day: world.time.day,
          location: world.player.location,
          mysteryId: world.mystery?.seedId ?? null,
        },
      };
      const serialized = serializeSave(world, { savedAt: save.savedAt });
      if (!serialized.ok) throw new Error(serialized.error);
      const restored = deserializeSave(serialized.value);
      if (!restored.ok) throw new Error(restored.error);
      return [
        {
          title: "A complete world",
          code: [
            "src/bridge/starting-world.ts#startingWorld",
            "src/sim/invariants.ts#checkInvariants",
          ],
          text: "The created world and its mystery pass the shared schemas and invariants.",

          show: JSON.stringify(SaveSchema.safeParse(save)),
          world,
        },
        {
          title: "A malformed actor",
          text: "The player cannot be replaced with an NPC identity.",

          show: JSON.stringify(
            SaveSchema.safeParse({
              ...save,
              world: { ...world, player: { ...world.player, id: "npc:tom" } },
            }),
          ),
        },
        {
          title: "RNG words must agree",
          text: "A conflicting random snapshot is rejected rather than silently changing the next draw.",

          show: JSON.stringify(SaveSchema.safeParse({ ...save, rngState: [0, 0, 0, 0] })),
        },
        {
          title: "Metadata describes the world",
          text: "A wrong display day is rejected too. Validation changes no running world.",

          show: JSON.stringify(SaveSchema.safeParse({ ...save, meta: { ...save.meta, day: 9 } })),
          world,
        },
        {
          title: "Encode the complete save",
          text: "Serialization validates the envelope and returns JSON in a Result.",
          code: ["src/persistence/serialize.ts#serializeSave"],
          show: serialized.value.slice(0, 500),
        },
        {
          title: "The same world returns",
          text: "Deserialization validates before returning a fresh world value. Its hash matches exactly.",
          code: ["src/persistence/serialize.ts#deserializeSave", "src/sim/hash.ts#hashWorld"],
          show: JSON.stringify({
            before: hashWorld(world),
            after: hashWorld(restored.value.world),
          }),
          world: restored.value.world,
        },
      ];
    },
    questions: [
      {
        q: "Where may a real saved-at timestamp live?",
        options: [
          "In the persistence envelope",
          "In the deterministic sim clock",
          "Inside an NPC prompt",
        ],
        answer: 0,
        why: "Persistence can use wall time without making simulation rules depend on it.",
      },
      {
        q: "How is the random sequence continued?",
        options: ["Reseed every load", "Restore the four saved words", "Use Math.random"],
        answer: 1,
        why: "The internal RNG words continue the exact sequence instead of restarting it.",
      },
    ],
  },
};
