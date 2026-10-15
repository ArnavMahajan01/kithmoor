// A small markdown-to-HTML renderer for the guides: headings, paragraphs, lists, tables, code blocks, quotes, and
// inline code, bold, italics and links. It covers what the guides use and nothing more, so the page needs no
// package. Pure: text in, HTML out. Links are handed to `link`, which decides where they go.

export interface LinkTarget {
  readonly href: string;
  /** Opens in a new tab (for links that leave the page). */
  readonly external?: boolean;
}

/** Turns a link in the markdown into where the page should send it, or null to show the text only. */
export type LinkResolver = (href: string) => LinkTarget | null;

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Inline markdown in one line of text. Code spans are cut out first so nothing inside them is changed. O(length). */
export function renderInline(text: string, link: LinkResolver): string {
  // Code spans are swapped for a private-use character and a number, then put back at the end.
  const codes: string[] = [];
  let out = text.replace(/`([^`]+)`/g, (_, code: string) => {
    codes.push(`<code>${escapeHtml(code)}</code>`);
    return `\uE000${codes.length - 1}\uE000`;
  });
  out = escapeHtml(out);
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label: string, href: string) => {
    const target = link(href.replace(/&amp;/g, "&"));
    if (!target) return `<span class="file" title="${href}">${label}</span>`;
    const extra = target.external ? ' target="_blank" rel="noopener"' : "";
    return `<a href="${escapeHtml(target.href)}"${extra}>${label}</a>`;
  });
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/(^|[^\w*])\*([^*\s][^*]*)\*(?=[^\w*]|$)/g, "$1<em>$2</em>");
  return out.replace(/\uE000(\d+)\uE000/g, (_, i: string) => codes[Number(i)] ?? "");
}

function tableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

const isTableDivider = (line: string) => /^\|?\s*:?-{2,}/.test(line.trim()) && line.includes("-");

/** Renders a whole markdown text. `slug` makes ids for headings so in-page links work. O(length). */
export function renderMarkdown(text: string, link: LinkResolver): string {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const html: string[] = [];
  let i = 0;
  const inline = (s: string) => renderInline(s, link);

  while (i < lines.length) {
    const line = lines[i] ?? "";

    if (line.startsWith("```")) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !(lines[i] ?? "").startsWith("```")) code.push(lines[i++] ?? "");
      i++;
      html.push(`<pre><code>${escapeHtml(code.join("\n"))}</code></pre>`);
      continue;
    }

    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      const level = heading[1]?.length ?? 1;
      const content = heading[2] ?? "";
      html.push(`<h${level} id="${slug(content)}">${inline(content)}</h${level}>`);
      i++;
      continue;
    }

    if (line.trim().startsWith("|") && isTableDivider(lines[i + 1] ?? "")) {
      const head = tableRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && (lines[i] ?? "").trim().startsWith("|"))
        rows.push(tableRow(lines[i++] ?? ""));
      html.push(
        `<table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join("")}</tr></thead><tbody>` +
          rows.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`).join("") +
          "</tbody></table>",
      );
      continue;
    }

    if (/^\s*([-*]|\d+\.)\s+/.test(line)) {
      const ordered = /^\s*\d+\./.test(line);
      const items: string[] = [];
      while (i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i] ?? "")) {
        let item = (lines[i] ?? "").replace(/^\s*([-*]|\d+\.)\s+/, "");
        i++;
        // A wrapped item continues on indented lines.
        while (
          i < lines.length &&
          /^\s{2,}\S/.test(lines[i] ?? "") &&
          !/^\s*([-*]|\d+\.)\s+/.test(lines[i] ?? "")
        ) {
          item += " " + (lines[i] ?? "").trim();
          i++;
        }
        items.push(`<li>${inline(item)}</li>`);
      }
      html.push(ordered ? `<ol>${items.join("")}</ol>` : `<ul>${items.join("")}</ul>`);
      continue;
    }

    if (line.startsWith(">")) {
      const quote: string[] = [];
      while (i < lines.length && (lines[i] ?? "").startsWith(">"))
        quote.push((lines[i++] ?? "").replace(/^>\s?/, ""));
      html.push(`<blockquote>${inline(quote.join(" "))}</blockquote>`);
      continue;
    }

    if (/^-{3,}\s*$/.test(line)) {
      html.push("<hr>");
      i++;
      continue;
    }

    if (line.trim() === "") {
      i++;
      continue;
    }

    const para: string[] = [];
    while (
      i < lines.length &&
      (lines[i] ?? "").trim() !== "" &&
      !/^(#{1,6}\s|```|>|\s*([-*]|\d+\.)\s+|\|)/.test(lines[i] ?? "")
    ) {
      para.push((lines[i++] ?? "").trim());
    }
    if (para.length === 0) {
      // A line that looked like a table but had no divider: show it as text.
      para.push((lines[i++] ?? "").trim());
    }
    html.push(`<p>${inline(para.join(" "))}</p>`);
  }
  return html.join("\n");
}

/** The id GitHub gives a heading: lower case, punctuation dropped, spaces to hyphens. */
export function slug(heading: string): string {
  return heading
    .toLowerCase()
    .replace(/<[^>]+>|`/g, "")
    .replace(/[^\w\- ]/g, "")
    .trim()
    .replace(/ /g, "-");
}
