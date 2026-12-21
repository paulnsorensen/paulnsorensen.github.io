// Render a local HTML file to a PNG at an exact size through headless Chrome.
// Usage: node scripts/render-shot.mjs <html> <out.png> <width> <height>
// Set CHROME to the Chrome or Chromium binary when it is not at the macOS default path.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [html, out, w, h] = process.argv.slice(2);
if (!html || !out || !(+w > 0) || !(+h > 0)) {
  console.error("usage: node scripts/render-shot.mjs <html> <out.png> <width> <height>");
  process.exit(2);
}
if (!existsSync(html)) {
  console.error(`no such file: ${html}`);
  process.exit(1);
}

const chrome = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const profile = mkdtempSync(join(tmpdir(), "cdp-"));
// Port 0 lets Chrome pick a free port and write it to DevToolsActivePort in this
// run's profile, so two renders at the same time never share one endpoint.
const proc = spawn(chrome, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--allow-file-access-from-files", "about:blank"], { stdio: "ignore" });
let started = true;
proc.on("error", (e) => { started = false; console.error(`cannot start Chrome at ${chrome}: ${e.message}. Set CHROME to its path.`); });
const exited = new Promise((r) => proc.once("exit", r));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let ws;
try {
  let page;
  for (let i = 0; i < 50 && !page && started && proc.exitCode === null; i++) {
    try {
      const port = readFileSync(join(profile, "DevToolsActivePort"), "utf8").split("\n")[0];
      const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      page = targets.find((t) => t.type === "page");
    } catch {}
    if (!page) await sleep(200);
  }
  if (!page) throw new Error("Chrome did not open a page to render into");

  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r));
  let id = 0; const pending = new Map();
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
  const send = async (method, params = {}) => {
    const m = await new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
    if (m.error) throw new Error(`${method}: ${m.error.message}`);
    return m.result;
  };

  await send("Emulation.setDeviceMetricsOverride", { width: +w, height: +h, deviceScaleFactor: 1, mobile: false });
  const nav = await send("Page.navigate", { url: pathToFileURL(resolve(html)).href });
  if (nav.errorText) throw new Error(`cannot load ${html}: ${nav.errorText}`);
  await sleep(1200);
  const fonts = await send("Runtime.evaluate", { expression: "document.fonts.ready.then(() => [...document.fonts].map(f => f.family + ':' + f.status).join(','))", awaitPromise: true, returnByValue: true });
  const status = fonts.result.value;
  console.log("fonts", status);
  // A face that failed to load renders in a fallback face, which breaks the text limits.
  if (status.split(",").some((f) => f.endsWith(":error"))) throw new Error(`a font failed to load: ${status}`);
  const shot = await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: +w, height: +h, scale: 1 } });
  writeFileSync(out, Buffer.from(shot.data, "base64"));
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  ws?.close();
  if (started && proc.exitCode === null && proc.signalCode === null) {
    proc.kill();
    await exited;
  }
  rmSync(profile, { recursive: true, force: true, maxRetries: 3 });
}