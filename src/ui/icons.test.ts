import { describe, expect, it } from "vitest";
import { ICON_NAMES } from "./icon-names";
import { iconUrl } from "./icons";

describe("iconUrl", () => {
  it("has a url for every icon name in both tones", () => {
    expect(ICON_NAMES.length).toBeGreaterThanOrEqual(40);
    for (const name of ICON_NAMES) {
      for (const tone of ["gold", "ink"] as const) {
        expect(iconUrl(name, tone), `${tone}/${name}`).toBeTruthy();
      }
    }
  });

  it("asks for gold by default and tells the two tones apart", () => {
    expect(iconUrl("journal")).toBe(iconUrl("journal", "gold"));
    expect(iconUrl("journal", "ink")).not.toBe(iconUrl("journal", "gold"));
  });

  it("has the icons the overlay layout names: action bar, journal tabs and weather", () => {
    for (const name of ["interact", "talk", "give", "inventory", "journal"] as const) {
      expect(ICON_NAMES).toContain(name);
    }
    for (const name of ["clue", "rumor", "people", "places", "notes", "accuse"] as const) {
      expect(ICON_NAMES).toContain(name);
    }
    for (const name of ["sun", "moon", "rain", "snow", "wind"] as const) {
      expect(ICON_NAMES).toContain(name);
    }
  });
});
