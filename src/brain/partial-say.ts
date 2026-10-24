/** Reads only a leading JSON `say` string. Incomplete escapes are withheld, never guessed. */
export function partialSay(json: string): string {
  const prefix = /^\s*\{\s*"say"\s*:\s*"/.exec(json);
  if (!prefix) return "";
  let encoded = "";
  for (let i = prefix[0].length; i < json.length; i++) {
    const char = json[i];
    if (char === '"') break;
    if (char === "\\") {
      const escape = json[i + 1];
      if (!escape) break;
      const count = escape === "u" ? 6 : 2;
      if (i + count > json.length) break;
      encoded += json.slice(i, i + count);
      i += count - 1;
    } else encoded += char;
  }
  try {
    const text: unknown = JSON.parse(`"${encoded}"`);
    return typeof text === "string" ? text.replace(/[\uD800-\uDBFF]$/, "").slice(0, 240) : "";
  } catch {
    return "";
  }
}
