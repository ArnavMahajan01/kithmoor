import { starterObjects, LANTERN } from "@content/objects";
import { ObjectSchema } from "@sim/objects";
import { ObjectLooksSchema, parseObjectLooks } from "@sim/object-look";
import type { Walkthroughs } from "./types";

export const OBJECT_RENDERING: Walkthroughs = {
  "18-object-rendering/00-overview.md": {
    intro: "Follow the lantern's model and property metadata through the real content schemas.",
    run() {
      const lantern = ObjectSchema.parse(starterObjects.find((o) => o.id === LANTERN));
      return [
        {
          title: "Choose a model",
          text: "Content names the model, without changing simulation rules.",
          code: ["src/sim/object-look.ts#parseObjectLooks"],
          show: lantern.modelKey!,
        },
        {
          title: "An unlit lantern",
          text: "The starting flag is false; emission starts only when the sim lights it.",
          code: ["src/sim/object-look.ts#parseObjectLooks"],
          show: JSON.stringify(lantern.properties),
        },
        {
          title: "A warm glow",
          text: "The look describes colour, intensity and range.",
          code: ["src/sim/object-look.ts#parseObjectLooks"],
          show: JSON.stringify(ObjectLooksSchema.parse(lantern.looks).lit),
        },
        {
          title: "Reject malformed looks",
          text: "An unknown property cannot become an arbitrary rendering instruction.",
          code: ["src/sim/object-look.ts#parseObjectLooks"],
          show: String(parseObjectLooks({ sharp: true }).success),
        },
      ];
    },
    questions: [
      {
        q: "Who decides whether the lantern is lit?",
        options: ["The simulation", "The renderer", "The asset filename"],
        answer: 0,
        why: "Looks describe how to display a property, not when to change it.",
      },
      {
        q: "What chooses the model?",
        options: ["The object's name", "Its modelKey", "Its current location"],
        answer: 1,
        why: "A stable content key connects the object to its asset.",
      },
    ],
  },
};
