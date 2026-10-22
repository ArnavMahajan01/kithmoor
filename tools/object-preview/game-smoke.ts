import { createServer } from "vite";
import { writeFile } from "node:fs/promises";
import { openBrowser } from "../icons/browser";

const server = await createServer({ server: { host: "127.0.0.1", port: 5175 } });
await server.listen();
const base = server.resolvedUrls!.local[0]!;
const browser = await openBrowser(`${base}tools/icons/index.html`);
try {
  await browser.call("Page.enable");
  await browser.call("Emulation.setDeviceMetricsOverride", {
    width: 1280,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await browser.call("Page.addScriptToEvaluateOnNewDocument", {
    source: `window.smokeErrors=[];window.addEventListener('error',e=>smokeErrors.push(e.message));window.addEventListener('unhandledrejection',e=>smokeErrors.push(String(e.reason)));`,
  });
  await browser.call("Page.navigate", { url: `${base}?graphics=low` });
  let value: unknown;
  for (let i = 0; i < 120; i++) {
    await new Promise((r) => setTimeout(r, 500));
    try {
      const result = await browser.call("Runtime.evaluate", {
        expression: `({errors:window.smokeErrors,ready:!!document.querySelector('.bubble-layer'),loading:document.querySelector('.loading')?.textContent})`,
        returnByValue: true,
      });
      value = (result.result as { value: unknown }).value;
      if ((value as { ready?: boolean })?.ready) break;
    } catch {
      /* document navigation */
    }
  }
  await browser.call("Runtime.evaluate", {
    expression: "new Promise(resolve => setTimeout(resolve, 3000))",
    awaitPromise: true,
  });
  const final = await browser.call("Runtime.evaluate", {
    expression: "({errors:window.smokeErrors,ready:!!document.querySelector('.bubble-layer')})",
    returnByValue: true,
  });
  value = (final.result as { value: unknown }).value;
  console.log(value);
  if (
    !(value as { ready?: boolean })?.ready ||
    !Array.isArray((value as { errors?: string[] }).errors) ||
    (value as { errors?: string[] })?.errors?.length
  )
    throw new Error("Game did not reach its live world cleanly");
  const shot = await browser.call("Page.captureScreenshot", { format: "png" });
  await writeFile("/tmp/phase18-preview/live-game.png", Buffer.from(shot.data as string, "base64"));
} finally {
  await browser.close();
  await server.close();
}
