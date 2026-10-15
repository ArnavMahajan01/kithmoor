import { describe, expect, it } from "vitest";
import { docHash, joinPath, parseHash, resolveLink } from "./links";
import { renderInline, renderMarkdown, slug, type LinkResolver } from "./markdown";

const keep: LinkResolver = (href) => ({ href });
const none: LinkResolver = () => null;

describe("renderMarkdown", () => {
  it("renders headings with ids, paragraphs, lists and tables", () => {
    const html = renderMarkdown(
      "# The Clock\n\nSome text\non two lines.\n\n- one\n- two\n\n| a | b |\n|---|---|\n| 1 | 2 |",
      keep,
    );
    expect(html).toContain('<h1 id="the-clock">The Clock</h1>');
    expect(html).toContain("<p>Some text on two lines.</p>");
    expect(html).toContain("<ul><li>one</li><li>two</li></ul>");
    expect(html).toContain("<th>a</th>");
    expect(html).toContain("<td>2</td>");
  });

  it("keeps code blocks as they are, escaped", () => {
    const html = renderMarkdown("```ts\nconst a = 1 < 2;\n# not a heading\n```", keep);
    expect(html).toBe("<pre><code>const a = 1 &lt; 2;\n# not a heading</code></pre>");
  });

  it("joins a wrapped list item", () => {
    expect(renderMarkdown("- first part\n  second part", keep)).toBe(
      "<ul><li>first part second part</li></ul>",
    );
  });
});

describe("renderInline", () => {
  it("renders code, bold, italics and links, and escapes HTML", () => {
    expect(renderInline("`a<b>` **bold** *it* [x](y.md) <tag>", keep)).toBe(
      '<code>a&lt;b&gt;</code> <strong>bold</strong> <em>it</em> <a href="y.md">x</a> &lt;tag&gt;',
    );
  });

  it("never changes what is inside a code span", () => {
    expect(renderInline("`**not bold**`", keep)).toBe("<code>**not bold**</code>");
  });

  it("shows a link the page can't open as its text", () => {
    expect(renderInline("[clock.ts](../../src/sim/clock.ts)", none)).toBe(
      '<span class="file" title="../../src/sim/clock.ts">clock.ts</span>',
    );
  });

  it("opens outside links in a new tab", () => {
    expect(
      renderInline("[paper](https://x.org)", () => ({ href: "https://x.org", external: true })),
    ).toBe('<a href="https://x.org" target="_blank" rel="noopener">paper</a>');
  });
});

describe("slug", () => {
  it("matches GitHub's heading ids", () => {
    expect(slug("The Clock")).toBe("the-clock");
    expect(slug("`tick(world, minutes)`: moving on")).toBe("tickworld-minutes-moving-on");
  });
});

describe("links", () => {
  it("joins relative paths", () => {
    expect(joinPath("guides/03-actions", "../02-world-model/02-clock.md")).toBe(
      "guides/02-world-model/02-clock.md",
    );
    expect(joinPath("guides/03-actions", "./02-walking.md")).toBe(
      "guides/03-actions/02-walking.md",
    );
    expect(joinPath("guides/03-actions", "../../../../x.md")).toBe("x.md");
  });

  it("tells documents, anchors, web links and other files apart", () => {
    const from = "guides/03-actions/02-walking.md";
    expect(resolveLink(from, "../02-world-model/02-clock.md#parts-of-the-day")).toEqual({
      kind: "doc",
      path: "guides/02-world-model/02-clock.md",
      anchor: "parts-of-the-day",
    });
    expect(resolveLink(from, "#the-idea")).toEqual({ kind: "anchor", anchor: "the-idea" });
    expect(resolveLink(from, "https://arxiv.org")).toEqual({
      kind: "external",
      href: "https://arxiv.org",
    });
    expect(resolveLink(from, "../../src/sim/clock.ts")).toEqual({
      kind: "file",
      path: "src/sim/clock.ts",
    });
    expect(resolveLink("context/guide-story.md", "../guides/README.md")).toEqual({
      kind: "doc",
      path: "guides/README.md",
      anchor: "",
    });
  });

  it("writes and reads page addresses", () => {
    expect(docHash("guides/a.md")).toBe("#/doc/guides/a.md");
    expect(parseHash(docHash("guides/a.md", "the-idea"))).toEqual({
      path: "guides/a.md",
      anchor: "the-idea",
    });
    expect(parseHash("#/")).toEqual({ path: null, anchor: "" });
  });
});
