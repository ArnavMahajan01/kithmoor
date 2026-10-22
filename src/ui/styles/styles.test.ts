import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { ICON_NAMES } from "../icon-names";

// The design tokens, fonts and frame art are files (specs 261, 262, 262b, 262c); these checks keep them in step with
// context/ui-context.md and with each other.

const here = import.meta.dirname;
const read = (file: string) => readFileSync(resolve(here, file), "utf8");
const root = resolve(here, "../../..");

/** Every `url("…")` in a stylesheet, resolved against the stylesheet's folder. */
function urlsIn(file: string): string[] {
  const css = read(file);
  return [...css.matchAll(/url\("([^"]+)"\)/g)].map((m) =>
    resolve(dirname(resolve(here, file)), m[1]!),
  );
}

describe("tokens.css", () => {
  const css = read("tokens.css");
  const context = readFileSync(resolve(root, "context/ui-context.md"), "utf8");

  it("declares every colour token of the table in ui-context.md, with the same value", () => {
    const rows = [...context.matchAll(/^\| [^|]+\| `(--[a-z-]+)`\s+\| `([^`]+)`/gm)];
    expect(rows.length).toBeGreaterThanOrEqual(20);
    for (const [, name, value] of rows) {
      const declared = new RegExp(`${name}:\\s*([^;]+);`).exec(css)?.[1]?.trim();
      expect(declared, `${name} is declared`).toBeDefined();
      expect(declared!.toLowerCase(), name).toBe(value!.toLowerCase());
    }
  });

  it("declares the font, radius, scale and motion tokens the components use", () => {
    for (const name of [
      "--font-display",
      "--font-reading",
      "--font-mono",
      "--ui-scale",
      "--u",
      "--radius-control",
      "--radius-panel",
      "--radius-modal",
      "--border-width",
      "--icon-inline",
      "--icon-bar",
      "--icon-slot",
      "--motion-fast",
      "--motion-panel",
      "--motion-toast",
    ]) {
      expect(css, name).toContain(`${name}:`);
    }
  });

  it("uses the radii and border widths of ui-context.md", () => {
    expect(css).toContain("--radius-control: calc(8 * var(--u))");
    expect(css).toContain("--radius-panel: calc(14 * var(--u))");
    expect(css).toContain("--radius-modal: calc(16 * var(--u))");
    expect(css).toContain("--border-width: calc(1.5 * var(--u))");
    expect(css).toContain("--border-width-modal: calc(2 * var(--u))");
  });

  it("switches motion off under reduced motion, by setting and by the OS preference", () => {
    expect(css).toContain(".ui-reduced-motion");
    expect(css).toContain("prefers-reduced-motion: reduce");
  });
});

describe("component styles", () => {
  it("use tokens only: no hex colours in component styles", () => {
    const css = read("components.css");
    // The drop shadows are the one place a literal colour is used: the cool-blue shadow tint has no token.
    const hex = css.match(/#[0-9a-fA-F]{3,8}\b/g) ?? [];
    expect(new Set(hex)).toEqual(new Set(["#0b1630", "#000"]));
  });
});

describe("fonts.css", () => {
  it("points at woff2 files that exist, and declares the three families", () => {
    const urls = urlsIn("fonts.css");
    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) expect(existsSync(url), url).toBe(true);
    const css = read("fonts.css");
    for (const family of ["Fredoka", "Atkinson Hyperlegible", "JetBrains Mono"]) {
      expect(css).toContain(`font-family: "${family}"`);
    }
  });

  it("keeps each font family's licence beside it", () => {
    for (const folder of ["fredoka", "atkinson-hyperlegible", "jetbrains-mono"]) {
      const text = readFileSync(resolve(root, `assets/fonts/${folder}/OFL.txt`), "utf8");
      expect(text).toContain("SIL Open Font License");
    }
  });
});

describe("frames.css", () => {
  const raw = read("frames.css");
  const css = raw.replace(/\/\*[\s\S]*?\*\//g, "");
  const PLAIN_END = ".ui-art .frame-ink {";

  it("has a class for every frame of spec 262c", () => {
    for (const name of [
      "frame-ink",
      "frame-parchment",
      "frame-button",
      "frame-button-pressed",
      "frame-slot",
      "frame-tab",
      "frame-chip",
      "frame-modal",
    ]) {
      expect(css, name).toContain(`.${name}`);
    }
  });

  it("points at art files that exist", () => {
    const urls = urlsIn("frames.css");
    expect(urls.length).toBeGreaterThan(10);
    for (const url of urls) expect(existsSync(url), url).toBe(true);
  });

  it("draws the art only under .ui-art and keeps a plain border and radius without it", () => {
    const plain = css.slice(0, css.indexOf(PLAIN_END));
    expect(plain).not.toContain("border-image");
    expect(plain).toContain("var(--border-width)");
    expect(plain).toContain("var(--radius-panel)");
    const art = css.slice(css.indexOf(PLAIN_END));
    for (const selector of art.match(/^\.[a-z-]+ [^{]+\{/gm) ?? []) {
      expect(selector.startsWith(".ui-art "), selector).toBe(true);
    }
  });

  it("is sized with --u, so --ui-scale scales it", () => {
    const art = css.slice(css.indexOf(PLAIN_END));
    expect(art).not.toMatch(/[:\s/]\d+(\.\d+)?px/);
  });
});

describe("style imports", () => {
  it("every stylesheet that mount.tsx and the preview page import exists", () => {
    for (const file of ["../mount.tsx", "../preview/main.tsx"]) {
      const source = read(file);
      const imports = [...source.matchAll(/import "(\.[^"]+\.css)"/g)].map((m) => m[1]!);
      expect(imports.length, file).toBeGreaterThan(0);
      for (const path of imports) {
        expect(
          existsSync(resolve(dirname(resolve(here, file)), path)),
          `${file} imports ${path}`,
        ).toBe(true);
      }
    }
  });
});

describe("assets/art/ui", () => {
  it("has an ink and a parchment frame set, the shared pieces and the notes", () => {
    for (const file of [
      "panel-ink.svg",
      "panel-parchment.svg",
      "modal-ink.svg",
      "modal-parchment.svg",
      "button.svg",
      "button-pressed.svg",
      "slot.svg",
      "tab-ink.svg",
      "tab-parchment.svg",
      "chip-ink.svg",
      "chip-parchment.svg",
      "gem-gold.svg",
      "parchment-grain.svg",
      "README.md",
    ]) {
      expect(existsSync(resolve(root, "assets/art/ui", file)), file).toBe(true);
    }
  });

  it("has every named icon in both tones", () => {
    for (const tone of ["gold", "ink"]) {
      const files = new Set(readdirSync(resolve(root, `assets/art/ui/icons/${tone}`)));
      for (const name of ICON_NAMES) expect(files.has(`${name}.svg`), `${tone}/${name}`).toBe(true);
    }
  });

  it("credits every third-party source it uses", () => {
    const credits = readFileSync(resolve(root, "assets/CREDITS.md"), "utf8");
    for (const needle of ["game-icons.net", "Fredoka", "Atkinson Hyperlegible", "JetBrains Mono"]) {
      expect(credits, needle).toContain(needle);
    }
    for (const readme of ["assets/third-party/ui/README.md", "assets/art/ui/README.md"]) {
      expect(existsSync(resolve(root, readme)), readme).toBe(true);
    }
  });
});
