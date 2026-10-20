// How a line of speech fits a bubble (spec 246, rules in context/ui-context.md): wrapped at 28 characters a line, at
// most 3 lines shown at once, longer lines paged through, each page shown for a time that grows with its length.

export const CHARS_PER_LINE = 28;
export const LINES_PER_PAGE = 3;
/** Reading pace and limits for a page, in real seconds. */
export const READING = { base: 3, charsPerSecond: 10, min: 5, max: 12 } as const;

/** The words of `text` wrapped into lines of at most `width` characters; a longer word is cut. Time O(T), space O(T). */
export function wrapLines(text: string, width = CHARS_PER_LINE): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.trim().split(/\s+/)) {
    if (!word) continue;
    let rest = word;
    while (rest.length > width) {
      if (line) {
        lines.push(line);
        line = "";
      }
      lines.push(rest.slice(0, width));
      rest = rest.slice(width);
    }
    if (!rest) continue;
    if (!line) line = rest;
    else if (line.length + 1 + rest.length <= width) line += ` ${rest}`;
    else {
      lines.push(line);
      line = rest;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** `text` as pages of at most `LINES_PER_PAGE` wrapped lines. At least one page. Time O(T), space O(T). */
export function paginate(text: string): string[][] {
  const lines = wrapLines(text);
  const pages: string[][] = [];
  for (let i = 0; i < lines.length; i += LINES_PER_PAGE)
    pages.push(lines.slice(i, i + LINES_PER_PAGE));
  return pages.length > 0 ? pages : [[""]];
}

/** How long a page stays up, in real seconds: longer pages longer, within limits. O(L). */
export function pageSeconds(page: readonly string[]): number {
  const chars = page.reduce((sum, line) => sum + line.length, 0);
  return Math.min(
    READING.max,
    Math.max(READING.min, READING.base + chars / READING.charsPerSecond),
  );
}
