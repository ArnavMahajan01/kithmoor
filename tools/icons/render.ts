import { mkdir, writeFile, access } from "node:fs/promises";
import { resolve } from "node:path";
import { createServer } from "vite";
import { openBrowser } from "./browser";

const overwrite = process.argv.includes("--overwrite");
const browserIndex = process.argv.indexOf("--browser");
const server = await createServer({ server: { host: "127.0.0.1", port: 5175 } });
await server.listen();
const url = server.resolvedUrls?.local[0];
if (!url) throw new Error("Vite did not expose a local URL");
let browser: Awaited<ReturnType<typeof openBrowser>> | undefined;
try {
  browser = await openBrowser(
    `${url}tools/icons/`,
    browserIndex < 0 ? undefined : process.argv[browserIndex + 1],
  );
  const result = await browser.call("Runtime.evaluate", {
    expression: `(async()=>{for(let i=0;i<600&&!window.itemIcons;i++)await new Promise(r=>setTimeout(r,100));return await window.itemIcons})()`,
    awaitPromise: true,
    returnByValue: true,
  });
  if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
  const icons = (result.result as { value?: Record<string, string> }).value;
  if (!icons || Object.keys(icons).length !== 15)
    throw new Error("The browser did not render all fifteen icons.");
  const out = resolve("assets/art/icons");
  await mkdir(out, { recursive: true });
  for (const [name, png] of Object.entries(icons)) {
    if (!/^[a-z0-9-]+$/.test(name) || !png.startsWith("data:image/png;base64,"))
      throw new Error("Invalid icon output");
    const file = resolve(out, `${name}.png`);
    if (!overwrite) {
      try {
        await access(file);
        console.log(`Kept ${name}.png (use --overwrite to regenerate)`);
        continue;
      } catch {
        /* new file */
      }
    }
    await writeFile(file, Buffer.from(png.split(",")[1]!, "base64"));
    console.log(`Saved ${name}.png`);
  }
} finally {
  await browser?.close();
  await server.close();
}
