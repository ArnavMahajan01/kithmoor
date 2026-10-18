import { describe, expect, it } from "vitest";
import {
  creditName,
  ImportFormSchema,
  licenceFile,
  licenceProblem,
  sizeWarnings,
  sourceMarkdown,
  withCreditRow,
  type ImportForm,
} from "./import-rules";

const FORM: ImportForm = {
  key: "stone-bench",
  name: "Stone bench",
  category: "prop",
  author: "Jane Maker",
  source: "https://example.com/bench",
  licence: "cc0",
  licenceText: "",
  pack: "jane-maker",
  date: "2026-10-18",
  notes: "",
  walkable: false,
};

describe("import rules (spec 220j)", () => {
  it("accepts a CC0 model with its page, and checks the form", () => {
    expect(licenceProblem(FORM)).toBeNull();
    expect(ImportFormSchema.safeParse(FORM).success).toBe(true);
    expect(ImportFormSchema.safeParse({ ...FORM, key: "Stone Bench" }).success).toBe(false);
    expect(ImportFormSchema.safeParse({ ...FORM, licence: "cc-by-nc" }).success).toBe(false);
  });

  it("refuses non-commercial, no-changes and editorial licences, and a missing page or licence text", () => {
    expect(
      licenceProblem({
        ...FORM,
        licence: "other",
        licenceText: "CC BY-NC 4.0: free for non-commercial use, credit the author please.",
      }),
    ).toMatch(/commercial/);
    expect(
      licenceProblem({
        ...FORM,
        licence: "other",
        licenceText: "Attribution-NoDerivatives 4.0 International, see the full text online.",
      }),
    ).toMatch(/changes/);
    expect(licenceProblem({ ...FORM, licenceText: "For editorial use only." })).toMatch(
      /editorial/,
    );
    expect(licenceProblem({ ...FORM, licence: "other", licenceText: "ok" })).toMatch(/Paste/);
    expect(licenceProblem({ ...FORM, source: "" })).toMatch(/page/);
    expect(licenceProblem({ ...FORM, licence: "own", source: "", author: "us" })).toBeNull();
  });

  it("warns about sizes that look like the wrong units", () => {
    expect(sizeWarnings([200, 50, 100])[0]).toMatch(/centimetres/);
    expect(sizeWarnings([0.01, 0.02, 0.01])[0]).toMatch(/too small/);
    expect(sizeWarnings([2, 1, 1])).toEqual([]);
  });

  it("writes SOURCE.md and the licence file", () => {
    const md = sourceMarkdown(FORM, ["bench.fbx", "bench.png"]);
    expect(md).toContain("Downloaded from: https://example.com/bench");
    expect(md).toContain("CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/)");
    expect(md).toContain("`bench.fbx`, `bench.png`");
    expect(licenceFile(FORM)).toContain("CC0 1.0");
    expect(licenceFile({ ...FORM, licence: "other", licenceText: "The licence words." })).toBe(
      "The licence words.\n",
    );
  });

  it("adds a credits row under Imported models, making the table if needed", () => {
    const start =
      "# Credits\n\n## 3D models\n\n| Pack | Author |\n|---|---|\n| Nature Kit | Kenney |\n";
    const once = withCreditRow(start, FORM);
    expect(once).toContain("## Imported models");
    expect(once).toContain(
      `| ${creditName(FORM)} | Jane Maker | CC0 1.0 | https://example.com/bench |`,
    );
    const twice = withCreditRow(once, { ...FORM, key: "well", name: "Well" });
    const rows = twice
      .split("\n")
      .filter((l) => l.startsWith("| Stone bench") || l.startsWith("| Well"));
    expect(rows).toHaveLength(2);
    expect(twice.indexOf("| Stone bench")).toBeLessThan(twice.indexOf("| Well"));
  });
});
