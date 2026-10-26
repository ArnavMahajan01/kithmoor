import { readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { CREDITS } from "./credits";
it("credits every retained third-party pack, including nested audio/UI sources, and every shipped font", () => {
  const root = new URL("../../assets/third-party/", import.meta.url);
  const packs = readdirSync(root, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .flatMap((d) =>
      ["audio", "ui"].includes(d.name)
        ? readdirSync(new URL(d.name + "/", root), { withFileTypes: true })
            .filter((c) => c.isDirectory())
            .map((c) => d.name + "/" + c.name)
        : [d.name],
    );
  for (const pack of packs)
    expect(
      CREDITS.some((c) => c.pack === "assets/third-party/" + pack),
      pack,
    ).toBe(true);
  const fonts = readdirSync(new URL("../../assets/fonts/", import.meta.url), {
    withFileTypes: true,
  }).filter((d) => d.isDirectory());
  for (const font of fonts)
    expect(
      CREDITS.some(
        (c) => "font" in c && c.font === "assets/fonts/" + font.name && c.license === "SIL OFL 1.1",
      ),
      font.name,
    ).toBe(true);
  expect(new Set(CREDITS.map((c) => c.name)).size).toBe(CREDITS.length);
  const ledger = readFileSync(new URL("../../assets/CREDITS.md", import.meta.url), "utf8");
  for (const credit of CREDITS) {
    expect(ledger).toContain(credit.name);
    expect(ledger.replaceAll("`", "")).toContain(credit.author);
  }
  const icons = CREDITS.find((c) => c.name.startsWith("game-icons.net"))!;
  expect(icons.author).toContain("Lorc, Delapouite, Skoll, Guard13007 and SeregaCthtuf");
  expect(icons.usage).toContain("recoloured");
});
