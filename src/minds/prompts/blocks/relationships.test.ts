import { describe, expect, it } from "vitest";
import { PLAYER } from "@sim/actors";
import { buildNames } from "@sim/perception-text";
import { castList } from "../../cast";
import { cast, elda, mara, tom, world } from "../../test-support";
import { feelingWords, relationshipBlock } from "./relationships";

const names = buildNames(world(), castList(cast));

describe("feelingWords", () => {
  it("puts trust and affection into words, with nothing for the middle ground", () => {
    expect(feelingWords({ trust: 0, affection: 1 })).toBeNull();
    expect(feelingWords({ trust: 2, affection: 0 })).toBe("you trust them");
    expect(feelingWords({ trust: 6, affection: 6 })).toBe(
      "you trust them completely and you are very fond of them",
    );
    expect(feelingWords({ trust: -2, affection: -2 })).toBe(
      "you do not trust them and you dislike them",
    );
    expect(feelingWords({ trust: -9, affection: -6 })).toBe(
      "you do not trust them at all and you can't stand them",
    );
  });
});

describe("relationshipBlock", () => {
  const relationships = {
    [tom]: { trust: 4, affection: 3, note: "Pours a fair drink" },
    [elda]: { trust: 0, affection: 0, note: "" },
    [PLAYER]: { trust: -3, affection: 0, note: "An odd one, asking about the keys." },
  };

  it("describes only the people present, in words, with no numbers (snapshot)", () => {
    const block = relationshipBlock(relationships, [tom, PLAYER], names);
    expect(block).toMatchInlineSnapshot(`
      "## How you feel about the people here
      - Tom: You trust them and you like them. Pours a fair drink.
      - The newcomer: You do not trust them. An odd one, asking about the keys."
    `);
    expect(block).not.toMatch(/\d/);
  });

  it("leaves out someone with no strong feeling and no note, and anyone not present", () => {
    expect(relationshipBlock(relationships, [elda], names)).toBe("");
    expect(relationshipBlock(relationships, [], names)).toBe("");
    expect(relationshipBlock(undefined, [tom], names)).toBe("");
  });

  it("uses the starting relationships from content: Tom is a stranger's equal at first, the newcomer a stranger", () => {
    const start = world().relationships[mara];
    expect(relationshipBlock(start, [PLAYER, tom], names)).toBe(
      [
        "## How you feel about the people here",
        "- The newcomer: A stranger who has just arrived in the village.",
        "- Tom: Means well, but tells everyone everything he sees.",
      ].join("\n"),
    );
  });
});
