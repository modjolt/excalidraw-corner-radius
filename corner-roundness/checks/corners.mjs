// Drives the built Excalidraw app in headless Chrome and measures rectangle corners in the
// app's own "Export image... > SVG" output (the real export, downloaded as a file).
//
//   node corners.mjs default  rectangles and diamonds whose roundness was never touched (sharp
//                             and round, several sizes, also small ones where the radius is
//                             capped) export exactly as in stock Excalidraw v0.18.1    (guard)
//   node corners.mjs size     with Round edges, choosing a smaller / larger corner radius in the
//                             properties panel makes that rectangle's corners measurably smaller
//                             / larger, leaves others alone, is saved with the drawing and kept
//                             after a reload; choosing the standard size gives back stock (proof)
//
// Needs the app built into $MODJOLT_BUILD/app (the build command does that) and Google Chrome
// or Chromium (set CHROME to its path if it is somewhere unusual).
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { spawn } from "node:child_process";

const mode = process.argv[2];
if (mode !== "default" && mode !== "size") {
  console.error("usage: node corners.mjs default|size");
  process.exit(2);
}
const ROOT = path.join(process.env.MODJOLT_BUILD || process.env.APEX_BUILD || "", "app");
if (!fs.existsSync(path.join(ROOT, "index.html"))) {
  console.error(`no built app at ${ROOT} (run the build first)`);
  process.exit(2);
}

const findChrome = () => {
  const candidates = [
    process.env.CHROME,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean);
  const found = candidates.find((c) => fs.existsSync(c));
  if (!found) {
    console.error("no Chrome/Chromium found; set CHROME");
    process.exit(2);
  }
  return found;
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let done = false;
const fail = (msg) => {
  console.error(`FAIL: ${msg}`);
  cleanup();
  process.exit(1);
};

// ---- a tiny static server for the build ------------------------------------------------
const TYPES = {
  ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json", ".wasm": "application/wasm",
};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p === "/__blank") {
    res.writeHead(200, { "content-type": "text/html" });
    return res.end("<!doctype html><title>blank</title>");
  }
  if (p.endsWith("/")) p += "index.html";
  const file = path.join(ROOT, path.normalize(p));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404);
    return res.end();
  }
  res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const appUrl = `http://127.0.0.1:${server.address().port}/`;

// ---- headless Chrome over the DevTools protocol ----------------------------------------
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "corners-chrome-"));
const downloads = fs.mkdtempSync(path.join(os.tmpdir(), "corners-dl-"));
const chrome = spawn(
  findChrome(),
  [
    // --no-sandbox: the check already runs inside the operating-system sandbox, and Chrome
    // cannot start its own sandbox nested inside that one
    "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-crash-reporter",
    "--disable-breakpad", "--no-first-run", "--no-default-browser-check",
    "--disable-extensions", "--disable-background-networking", "--disable-sync",
    "--hide-scrollbars", "--force-device-scale-factor=1", "--window-size=1200,800",
    `--user-data-dir=${profile}`, "--remote-debugging-port=0", "about:blank",
  ],
  { stdio: ["ignore", "ignore", "pipe"] },
);
let chromeErr = "";
chrome.stderr.on("data", (d) => (chromeErr += d));
function cleanup() {
  done = true;
  try { chrome.kill("SIGKILL"); } catch {}
  try { server.close(); } catch {}
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
  try { fs.rmSync(downloads, { recursive: true, force: true }); } catch {}
}
process.on("exit", cleanup);
process.on("unhandledRejection", (e) => fail(String(e?.stack || e)));
process.on("uncaughtException", (e) => fail(String(e?.stack || e)));
setTimeout(() => fail("timed out"), 280_000);
chrome.on("exit", (code, sig) => {
  if (!done) fail(`Chrome stopped (${code ?? sig}): ${chromeErr.slice(-800)}`);
});

let port;
for (let i = 0; i < 300 && !port; i++) {
  const f = path.join(profile, "DevToolsActivePort");
  if (fs.existsSync(f)) port = fs.readFileSync(f, "utf8").split("\n")[0].trim() || undefined;
  if (!port) await sleep(100);
}
if (!port) fail(`Chrome did not start: ${chromeErr.slice(-500)}`);
const version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const page = targets.find((t) => t.type === "page");

const connect = async (url) => {
  const ws = new WebSocket(url);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let nextId = 1;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
    }
  };
  return (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`no answer from Chrome to ${method}`));
      }, 20_000);
      pending.set(id, {
        resolve: (v) => { clearTimeout(timer); resolve(v); },
        reject: (e) => { clearTimeout(timer); reject(e); },
      });
      ws.send(JSON.stringify({ id, method, params }));
    });
};
const browser = await connect(version.webSocketDebuggerUrl);
const send = await connect(page.webSocketDebuggerUrl);

const evaluate = async (expr) => {
  const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};
const waitFor = async (expr, what, ms = 60_000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { if (await evaluate(expr)) return; } catch {}
    await sleep(250);
  }
  fail(`waited ${ms / 1000}s for ${what}`);
};
const click = async (x, y) => {
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
  await sleep(300);
};
// click the element the given page expression returns (an Element); false if there is none
const clickEl = async (elExpr) => {
  const box = await evaluate(`(() => { const el = (${elExpr}); if (!el) return null;
    el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  if (!box) return false;
  await click(box.x, box.y);
  return true;
};
const key = async (k, code, keyCode) => {
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: keyCode });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: keyCode });
  await sleep(200);
};


await send("Page.enable");
await send("Runtime.enable");
// the app's offline service worker would answer the blank page with the app itself
await send("Network.enable");
await send("Network.setBypassServiceWorker", { bypass: true });
await send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 800, deviceScaleFactor: 1, mobile: false });
await browser("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: downloads });
// without the File System Access API the app saves exports as a normal download
await send("Page.addScriptToEvaluateOnNewDocument", {
  source: `for (const k of ["showSaveFilePicker", "showOpenFilePicker", "showDirectoryPicker"]) { try { delete window[k]; delete Window.prototype[k]; } catch {} }`,
});

// ---- the drawing ------------------------------------------------------------------------
// Shapes with fixed seeds so the export is the same on every run. Scene coordinates equal
// page coordinates (scroll 0, zoom 1).
const SHARP = null;
const ROUND = { type: 3 }; // what "Round" gives a new rectangle (adaptive radius)
const ROUND_DIAMOND = { type: 2 }; // what "Round" gives a new diamond (proportional radius)
const LEGACY = { type: 1 }; // rectangles from old files
let n = 0;
const shape = (type, x, y, width, height, roundness, extra = {}) => ({
  type, id: `${type}-${++n}`, x, y, width, height, angle: 0,
  strokeColor: "#1e1e1e", backgroundColor: "transparent", fillStyle: "solid",
  strokeWidth: 2, strokeStyle: "solid", roughness: 0, opacity: 100,
  groupIds: [], frameId: null, roundness, seed: 1000 + n, version: 1,
  versionNonce: 2000 + n, isDeleted: false, boundElements: null, updated: 1, link: null,
  locked: false, ...extra,
});
const rect = (...a) => shape("rectangle", ...a);
const diamond = (...a) => shape("diamond", ...a);

const sceneDefault = [
  rect(100, 100, 300, 200, SHARP),
  rect(450, 100, 300, 200, ROUND),
  rect(800, 100, 900, 500, ROUND), // large
  rect(100, 350, 128, 128, ROUND), // exactly where the fixed radius takes over
  rect(250, 350, 120, 80, ROUND), // capped: the radius is a quarter of the shorter side
  rect(400, 350, 40, 24, ROUND), // small
  rect(460, 350, 10, 10, ROUND), // tiny
  rect(100, 520, 200, 100, LEGACY),
  rect(350, 520, 200, 100, ROUND, { roughness: 1, backgroundColor: "#a5d8ff", fillStyle: "hachure" }),
  rect(600, 520, 160, 90, ROUND, { angle: 0.5, strokeWidth: 4, backgroundColor: "#ffc9c9" }),
  rect(100, 680, 60, 300, ROUND, { roughness: 2, strokeStyle: "dashed" }),
  diamond(250, 680, 200, 150, SHARP),
  diamond(500, 680, 200, 150, ROUND_DIAMOND),
  diamond(750, 680, 40, 30, ROUND_DIAMOND, { roughness: 1 }),
];
const filled = { backgroundColor: "#a5d8ff" };
const sceneSize = [
  rect(300, 120, 300, 200, ROUND, filled), // will get the smaller radius
  rect(700, 120, 300, 200, ROUND, filled), // will get the larger radius
  rect(300, 420, 300, 200, ROUND, filled), // left alone
  rect(700, 450, 160, 80, ROUND, filled), // a small box, will get the larger radius
];
const scene = mode === "default" ? sceneDefault : sceneSize;

const appState = {
  scrollX: 0, scrollY: 0, zoom: { value: 1 }, theme: "light", viewBackgroundColor: "#ffffff",
  exportBackground: true, exportWithDarkMode: false, exportEmbedScene: false, exportScale: 1,
  gridModeEnabled: false, name: "corners",
};

const load = async (seed) => {
  if (seed) {
    // a blank page on the same origin, to put the drawing where the app keeps it
    await send("Page.navigate", { url: appUrl + "__blank" });
    await waitFor(`document.title === "blank" && document.readyState === "complete"`, "a blank page", 15_000);
    await sleep(300);
    await evaluate(`localStorage.clear(); localStorage.setItem("excalidraw", ${JSON.stringify(JSON.stringify(scene))});
      localStorage.setItem("excalidraw-state", ${JSON.stringify(JSON.stringify(appState))}); true`);
  }
  await send("Page.navigate", { url: appUrl });
  await waitFor(`!!document.querySelector("canvas.excalidraw__canvas.static") && !document.querySelector(".LoadingMessage")`, "the canvas");
  await sleep(1500);
};

const EMPTY_SPOT = [1150, 650];
// Export image... > SVG, through the app's own menu, and return the downloaded file
const exportSvg = async () => {
  // nothing selected, so the whole drawing is exported: click an empty spot of the canvas
  await key("Escape", "Escape", 27);
  await click(...EMPTY_SPOT);
  for (const f of fs.readdirSync(downloads)) fs.rmSync(path.join(downloads, f), { force: true });
  if (!(await clickEl(`document.querySelector('[data-testid="main-menu-trigger"]')`))) fail("no main menu button");
  await waitFor(`[...document.querySelectorAll(".dropdown-menu-item")].some((el) => el.textContent.trim().startsWith("Export image"))`, "the main menu", 10_000);
  await clickEl(`[...document.querySelectorAll(".dropdown-menu-item")].find((el) => el.textContent.trim().startsWith("Export image"))`);
  await waitFor(`!!document.querySelector('button[aria-label="Export to SVG"]')`, "the export dialog", 10_000);
  await clickEl(`document.querySelector('button[aria-label="Export to SVG"]')`);
  const end = Date.now() + 30_000;
  let svg;
  while (Date.now() < end && !svg) {
    const f = fs.readdirSync(downloads).find((x) => x.endsWith(".svg"));
    if (f) {
      const s = fs.readFileSync(path.join(downloads, f), "utf8");
      if (s.includes("</svg>")) svg = s;
    }
    if (!svg) await sleep(250);
  }
  if (!svg) fail("Export to SVG did not produce a file");
  if (process.env.CORNERS_SAVE_SVG) fs.writeFileSync(process.env.CORNERS_SAVE_SVG, svg);
  await key("Escape", "Escape", 27);
  await sleep(300);
  return svg;
};

// The shapes of an exported SVG, in drawing order: their path data and corner radius.
// Each shape is one <g stroke-linecap="round" transform="translate(x y) ..."> in its own
// coordinates (0,0 is its top-left corner). The outline starts where the top edge leaves the
// top-left corner, so for a rounded rectangle the end points on the top edge (y = 0) begin at
// x = the corner radius; for a sharp one at x = 0.
const shapesOf = (svg) => {
  const groups = svg.split('<g stroke-linecap="round"').slice(1).map((g) => g.split("<mask")[0]);
  return groups.map((g) => {
    const ds = [...g.matchAll(/ d="([^"]*)"/g)].map((m) => m[1]);
    // the outline is the last path (a fill, when there is one, comes first)
    const outline = ds[ds.length - 1] || "";
    const ends = [];
    for (const m of outline.matchAll(/([MLCQ])([^MLCQZz]*)/g)) {
      const nums = (m[2].match(/-?\d+(\.\d+)?(e-?\d+)?/g) || []).map(Number);
      if (nums.length >= 2) ends.push([nums[nums.length - 2], nums[nums.length - 1]]);
    }
    const top = ends.filter(([, y]) => Math.abs(y) < 0.01).map(([x]) => x);
    const radius = top.length ? +Math.min(...top).toFixed(2) : null;
    return { paths: ds.length, d: ds.join("|"), radius };
  });
};
const fingerprint = (shapes) => crypto.createHash("sha256").update(shapes.map((s) => s.d).join("\n")).digest("hex");

// ---- default: untouched shapes are byte-identical to stock v0.18.1 -----------------------
// Recorded from stock Excalidraw v0.18.1 (a2ec2889) with this same drawing and script.
const STOCK = {
  paths: "[1,1,1,1,1,1,1,1,2,2,1,1,1,1]",
  radii: "[0,32,32,32,20,6,2.5,25,25,22.5,15,101,null,null]",
  fingerprint: "e3bde444f5edca9f54802bc11780b6481812dbd3d48df634dd450e1d8c0a4c9e",
};

if (mode === "default") {
  await load(true);
  const svg = await exportSvg();
  const shapes = shapesOf(svg);
  const fp = fingerprint(shapes);
  const paths = JSON.stringify(shapes.map((s) => s.paths));
  const radii = JSON.stringify(shapes.map((s) => s.radius));
  console.log("paths per shape:", paths);
  console.log("top-left radius per shape:", radii);
  console.log("fingerprint:", fp);
  if (shapes.length !== sceneDefault.length) fail(`expected ${sceneDefault.length} shapes in the export, found ${shapes.length}`);
  if (paths !== STOCK.paths) fail(`paths per shape ${paths}, stock has ${STOCK.paths}`);
  if (radii !== STOCK.radii) fail(`corner radii ${radii}, stock has ${STOCK.radii}`);
  if (fp !== STOCK.fingerprint) fail(`the exported shapes differ from stock v0.18.1 (fingerprint ${fp}, stock ${STOCK.fingerprint})`);
  // nothing new is stored for shapes that were not touched
  const stored = JSON.parse((await evaluate(`localStorage.getItem("excalidraw")`)) || "[]");
  for (const el of stored) {
    const orig = sceneDefault.find((s) => s.id === el.id);
    if (!orig) fail(`unexpected element ${el.id} in the saved drawing`);
    if (JSON.stringify(el.roundness) !== JSON.stringify(orig.roundness)) fail(`${el.id}: roundness ${JSON.stringify(el.roundness)} saved, the drawing had ${JSON.stringify(orig.roundness)}`);
    if (el.customData !== undefined) fail(`${el.id}: was given customData`);
  }
  console.log("OK: sharp and round rectangles and diamonds of every size export exactly as in stock v0.18.1, and nothing is stored on them");
  cleanup();
  process.exit(0);
}

// ---- size: a smaller / larger corner radius from the properties panel --------------------
const center = (s) => [s.x + s.width / 2, s.y + s.height / 2];
const savedScene = async () => JSON.parse((await evaluate(`localStorage.getItem("excalidraw")`)) || "[]");

await load(true);
const before = shapesOf(await exportSvg());
console.log("radius before:", JSON.stringify(before.map((s) => s.radius)));
if (before.length !== 4) fail(`expected 4 rectangles in the export, found ${before.length}`);
if (before.some((s) => !(s.radius > 0))) fail("a round rectangle was exported without rounded corners");

// select a rectangle by clicking it, then pick an option of the corner radius control
const LEGEND = "Corner radius";
const choose = async (s, label) => {
  await key("Escape", "Escape", 27);
  await click(...EMPTY_SPOT);
  await click(...center(s));
  await waitFor(`[...document.querySelectorAll("fieldset legend")].some((l) => l.textContent.trim() === "Edges")`, "the rectangle's properties", 10_000);
  const fieldset = `[...document.querySelectorAll("fieldset")].find((f) => f.querySelector("legend")?.textContent.trim() === ${JSON.stringify(LEGEND)})`;
  if (!(await evaluate(`!!(${fieldset})`))) {
    const legends = await evaluate(`[...document.querySelectorAll("fieldset legend")].map((l) => l.textContent.trim())`);
    fail(`no "${LEGEND}" in the properties panel of a selected round rectangle (it has: ${legends.join(", ")})`);
  }
  const ok = await clickEl(`[...(${fieldset}).querySelectorAll("label, button")].find((el) => el.title === ${JSON.stringify(label)} || el.getAttribute("aria-label") === ${JSON.stringify(label)})`);
  if (!ok) fail(`no "${label}" option under "${LEGEND}"`);
  await sleep(500);
};
await choose(sceneSize[0], "Small");
await choose(sceneSize[1], "Large");
await choose(sceneSize[3], "Large");

const after = shapesOf(await exportSvg());
console.log("radius after:", JSON.stringify(after.map((s) => s.radius)));
if (after.length !== 4) fail(`expected 4 rectangles in the export, found ${after.length}`);
if (!(after[0].radius > 0 && after[0].radius <= before[0].radius * 0.6)) fail(`"Small" did not make the corners smaller (radius ${before[0].radius} -> ${after[0].radius})`);
if (!(after[1].radius >= before[1].radius * 1.5)) fail(`"Large" did not make the corners larger (radius ${before[1].radius} -> ${after[1].radius})`);
if (!(after[3].radius >= before[3].radius * 1.3)) fail(`"Large" did not make a small box's corners larger (radius ${before[3].radius} -> ${after[3].radius})`);
if (after[2].d !== before[2].d) fail("a rectangle that was not touched changed");

// the choice is part of the saved drawing (the app saves to this browser's storage)
await waitFor(`(JSON.parse(localStorage.getItem("excalidraw") || "[]")[3]?.roundness || {}).value !== undefined`, "the corner radius to be saved with the drawing", 15_000);
await sleep(800);
const saved = await savedScene();
console.log("saved roundness:", JSON.stringify(saved.map((e) => e.roundness)));
if (!(saved[0].roundness?.value < 32)) fail("the smaller radius was not saved with the drawing");
if (!(saved[1].roundness?.value > 32) || !(saved[3].roundness?.value > 32)) fail("the larger radius was not saved with the drawing");
if (JSON.stringify(saved[2].roundness) !== JSON.stringify(ROUND)) fail("the untouched rectangle was given data");

await load(false);
const reloaded = shapesOf(await exportSvg());
console.log("radius after reload:", JSON.stringify(reloaded.map((s) => s.radius)));
if (reloaded.map((s) => s.d).join("\n") !== after.map((s) => s.d).join("\n")) fail("the corner radii were not kept after reloading the page");

// choosing the standard radius again gives back exactly the stock rectangle, and stores nothing
await choose(sceneSize[0], "Medium");
const back = shapesOf(await exportSvg());
if (back[0].d !== before[0].d) fail(`choosing "Medium" again does not give back the standard corners (radius ${back[0].radius}, standard ${before[0].radius})`);
await sleep(800);
const savedBack = await savedScene();
if (JSON.stringify(savedBack[0].roundness) !== JSON.stringify(ROUND)) fail(`choosing "Medium" left ${JSON.stringify(savedBack[0].roundness)} in the drawing`);

console.log("OK: Small and Large change that rectangle's corner radius only, are saved with the drawing and kept after a reload; Medium is the standard radius");
cleanup();
process.exit(0);
