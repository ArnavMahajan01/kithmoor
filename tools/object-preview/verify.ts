import { createServer } from "vite";
import { writeFile, mkdir } from "node:fs/promises";
import { openBrowser } from "../icons/browser";

const server = await createServer({ server: { host: "127.0.0.1", port: 5175 } });
await server.listen();
const preset = process.argv[2] ?? "medium";
const browser = await openBrowser(
  `${server.resolvedUrls!.local[0]}tools/object-preview/?graphics=${preset}`,
);
async function evaluate(expression: string) {
  const result = await browser.call("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
  return (result.result as { value: unknown }).value;
}
try {
  await browser.call("Emulation.setDeviceMetricsOverride", {
    width: 1280,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await evaluate(
    `(async()=>{for(let i=0;i<600&&!window.objectPreview;i++)await new Promise(r=>setTimeout(r,100));if(!window.objectPreview)throw Error('preview failed to load');return true})()`,
  );
  await evaluate(`new Promise(r=>setTimeout(r,1000))`);
  console.log(
    "Initial",
    await evaluate(
      `({models:objectPreview.objects.models.size,lights:objectPreview.scene.lights.length})`,
    ),
  );
  const p = (await evaluate(
    `(()=>{const m=objectPreview.objects.models.get('obj:lantern');const v=m.root.position.clone();v.y+=.2;return objectPreview.layer.project(v);})()`,
  )) as { x: number; y: number };
  await browser.call("Input.dispatchMouseEvent", { type: "mouseMoved", x: p.x, y: p.y });
  await evaluate(`new Promise(r=>setTimeout(r,200))`);
  console.log("Hover", await evaluate(`objectPreview.hover.hovered`));
  await evaluate(
    `(()=>{if(objectPreview.hover.hovered!=='obj:lantern')throw Error('Lantern hover did not resolve');})()`,
  );
  await mkdir("/tmp/phase18-preview", { recursive: true });
  let shot = await browser.call("Page.captureScreenshot", { format: "png" });
  await writeFile("/tmp/phase18-preview/objects.png", Buffer.from(shot.data as string, "base64"));
  console.log(
    "Effects",
    await evaluate(
      `(()=>{Object.assign(objectPreview.flags,{lit:true,wet:true,open:true,broken:true,held:true});objectPreview.refresh();return {models:objectPreview.objects.models.size,held:objectPreview.held.items.size,lights:objectPreview.scene.lights.length,particles:objectPreview.scene.particleSystems.length,hand:objectPreview.held.items.get('npc:tom').model.root.parent.name,fallback:!!objectPreview.held.items.get('npc:mara').pin};})()`,
    ),
  );
  await evaluate(`new Promise(r=>setTimeout(r,1000))`);
  shot = await browser.call("Page.captureScreenshot", { format: "png" });
  await writeFile("/tmp/phase18-preview/effects.png", Buffer.from(shot.data as string, "base64"));
  console.log(
    "Cycles",
    await evaluate(
      `(()=>{const s=objectPreview;const counts=()=>[s.scene.meshes.length,s.scene.materials.length,s.scene.lights.length,s.scene.particleSystems.length,s.layer.element.childElementCount];for(let i=0;i<3;i++){s.flags.lit=false;s.flags.wet=false;s.refresh();s.flags.lit=true;s.flags.wet=true;s.refresh();}const before=counts();for(let i=0;i<10;i++){s.flags.lit=false;s.flags.wet=false;s.refresh();s.flags.lit=true;s.flags.wet=true;s.refresh();}return {before,after:counts()};})()`,
    ),
  );
  console.log(
    "Assertions",
    await evaluate(
      `(()=>{const s=objectPreview;const expected=${preset == "low" ? 2 : 4};if(s.scene.lights.length!==expected)throw Error('Light budget');if(${preset == "low"}&&s.scene.particleSystems.length)throw Error('Low particles');s.flags.paused=true;s.refresh();s.objects.update();if(s.scene.particleSystems.some(p=>p.updateSpeed!==0))throw Error('Pause');s.objects.snapshot({objects:[],paused:false});s.held.snapshot({heldObjects:[],paused:false});s.hover.update();if(s.hover.hovered!==null||s.objects.models.size||s.held.items.size||s.scene.particleSystems.length||s.scene.lights.length!==2)throw Error('Removal cleanup');return 'light budgets, pause, removal and hover cleanup passed';})()`,
    ),
  );
} finally {
  await browser.close();
  await server.close();
}
