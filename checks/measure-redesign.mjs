// Independent measurements of the redesign engine's real output, run against
// the deployed site. Each line is one MEASURE record; the script exits 0 only
// when every measurement is inside its bounds.
//  - output geometry: the comparison PNG must be (2w+6)×h for the input's
//    engine-fitted size (MAX_EDGE 1800, 6px divider) — recomputed here from
//    the input's own dimensions, not copied from the site.
//  - output non-blank: luminance stddev of the result (a flat canvas fails).
//  - styled half differs from the original half (the tool's core promise).
//  - the strength control changes the output (10 vs 100, same photo+style).
//  - the real fixture photo, when the platform provides one, must come back
//    with truth-checked geometry too.
import { chromium } from "playwright";
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import path from "node:path";

const BASE = (process.env.SHIPSITE_URL || "http://127.0.0.1:4173").replace(/\/+$/, "");
const MAX_EDGE = 1800;
const DIVIDER = 6;
let failed = false;
const measure = (name, ok, value, unit, detail) => {
  console.log("MEASURE " + JSON.stringify({ name, ok: !!ok, value, unit, detail: String(detail).slice(0, 120) }));
  if (!ok) failed = true;
};
function expectedOut(W, H) {
  const long = Math.max(W, H);
  const scale = long > MAX_EDGE ? Math.round((MAX_EDGE / long) * 100) / 100 : 1;
  const w = Math.max(1, Math.round(W * scale));
  const h = Math.max(1, Math.round(H * scale));
  return { width: 2 * w + DIVIDER, height: h };
}
const pngInfo = (b) => ({
  png: b.length > 24 && b[0] === 0x89 && b.toString("latin1", 1, 4) === "PNG",
  width: b.readUInt32BE(16),
  height: b.readUInt32BE(20),
});

let fix = null;
if (process.env.SHIPSITE_FIXTURES && existsSync(process.env.SHIPSITE_FIXTURES)) {
  try { fix = JSON.parse(readFileSync(process.env.SHIPSITE_FIXTURES, "utf8")); } catch { fix = null; }
}
function fixtureFor(tool) {
  if (!fix) return null;
  const a = (fix.assignments ?? []).find((x) => x.tool === tool);
  const f = a ? fix.fixtures?.[a.fixture] : null;
  if (!f) return null;
  const dir = path.isAbsolute(fix.dir ?? "") ? fix.dir : path.join(process.cwd(), fix.dir ?? ".cache/fixtures");
  return { file: path.join(dir, f.file), truth: f.truth ?? {} };
}

async function setRange(page, selector, value) {
  await page.evaluate(([sel, v]) => {
    const el = document.querySelector(sel);
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
    setter.call(el, String(v));
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }, [selector, value]);
}

// Run one job through the deployed tool UI and return the downloaded PNG bytes.
async function runJob(page, { route, pick, strength, file }) {
  await page.goto(BASE + route, { waitUntil: "load", timeout: 45000 });
  await page.locator("#tool").waitFor({ state: "visible", timeout: 20000 });
  await page.setInputFiles("#photo-input", file, { timeout: 60000 });
  if (pick) await page.selectOption("#style-input", pick);
  if (strength != null) await setRange(page, "#strength-input", strength);
  await page.click("#tool button.primary");
  await page.waitForSelector("#tool figure.compare", { state: "visible", timeout: 180000 });
  const name = JSON.parse((await page.locator("#tool figure.compare").getAttribute("data-tool-output")) ?? "{}").downloadName;
  const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 30000 }), page.click("#tool a.btn-dl")]);
  const saved = path.join(".cache/dl", name ?? "measure-download.png");
  await dl.saveAs(saved);
  return { bytes: readFileSync(saved), name };
}

// Decode a PNG inside the page and measure: luminance stddev, and the mean
// absolute RGB difference between the original left half and styled right
// half (skipping the 6px divider).
async function metrics(page, buf) {
  const b64 = buf.toString("base64");
  return page.evaluate(async ({ b64, skip }) => {
    const img = new Image();
    img.src = "data:image/png;base64," + b64;
    await img.decode();
    const W = img.naturalWidth, H = img.naturalHeight;
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, W, H).data;
    const lum = [];
    const sx = Math.max(1, Math.floor(W / 96)), sy = Math.max(1, Math.floor(H / 96));
    for (let y = 0; y < H; y += sy) for (let x = 0; x < W; x += sx) {
      const i = (y * W + x) * 4;
      lum.push(0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]);
    }
    const mean = lum.reduce((a, b) => a + b, 0) / lum.length;
    const sd = Math.sqrt(lum.reduce((a, b) => a + (b - mean) ** 2, 0) / lum.length);
    const w = Math.floor((W - skip) / 2);
    let diff = 0, n = 0;
    for (let y = 0; y < H; y += sy) for (let x = 0; x < w; x += sx) {
      const a = (y * W + x) * 4, b = (y * W + x + w + skip) * 4;
      diff += (Math.abs(d[a] - d[b]) + Math.abs(d[a + 1] - d[b + 1]) + Math.abs(d[a + 2] - d[b + 2])) / 3;
      n++;
    }
    return { width: W, height: H, sd, halfDiff: n ? diff / n : 0 };
  }, { b64, skip: DIVIDER });
}

// Mean absolute RGB difference between two PNGs' right halves.
async function rightHalfDiff(page, bufA, bufB) {
  const a = bufA.toString("base64"), b = bufB.toString("base64");
  return page.evaluate(async ({ a, b, skip }) => {
    const load = async (s) => { const im = new Image(); im.src = "data:image/png;base64," + s; await im.decode(); return im; };
    const A = await load(a), B = await load(b);
    if (A.naturalWidth !== B.naturalWidth || A.naturalHeight !== B.naturalHeight) return -1;
    const W = A.naturalWidth, H = A.naturalHeight;
    const ca = document.createElement("canvas"), cb = document.createElement("canvas");
    ca.width = cb.width = W; ca.height = cb.height = H;
    const ga = ca.getContext("2d", { willReadFrequently: true });
    const gb = cb.getContext("2d", { willReadFrequently: true });
    ga.drawImage(A, 0, 0); gb.drawImage(B, 0, 0);
    const da = ga.getImageData(0, 0, W, H).data, db = gb.getImageData(0, 0, W, H).data;
    const sx = Math.max(1, Math.floor(W / 96)), sy = Math.max(1, Math.floor(H / 96));
    const w = Math.floor((W - skip) / 2);
    let diff = 0, n = 0;
    for (let y = 0; y < H; y += sy) for (let x = w + skip; x < W; x += sx) {
      const i = (y * W + x) * 4;
      diff += (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2])) / 3;
      n++;
    }
    return n ? diff / n : 0;
  }, { a, b, skip: DIVIDER });
}

// A colourful synthetic "room photo", drawn in the browser so no binary
// fixture is needed to run this measurement.
async function makeSyntheticPhoto(page, file) {
  const data = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 1600; c.height = 1200;
    const g = c.getContext("2d");
    const wall = g.createLinearGradient(0, 0, 0, 720);
    wall.addColorStop(0, "#9FB8CB"); wall.addColorStop(1, "#DCE7EE");
    g.fillStyle = wall; g.fillRect(0, 0, 1600, 720);
    const floor = g.createLinearGradient(0, 720, 0, 1200);
    floor.addColorStop(0, "#B48C5C"); floor.addColorStop(1, "#8D6A42");
    g.fillStyle = floor; g.fillRect(0, 720, 1600, 480);
    g.fillStyle = "#F4F1EA"; g.fillRect(140, 130, 430, 520);
    g.strokeStyle = "#5A4632"; g.lineWidth = 16; g.strokeRect(140, 130, 430, 520);
    g.beginPath(); g.arc(1180, 330, 120, 0, Math.PI * 2); g.fillStyle = "#E9C87B"; g.fill();
    for (let i = 0; i < 60; i++) {
      g.fillStyle = `hsla(${(i * 47) % 360}, 48%, ${38 + (i % 28)}%, 0.92)`;
      g.fillRect(640 + (i % 10) * 90, 770 + Math.floor(i / 10) * 58, 62, 34);
    }
    return c.toDataURL("image/jpeg", 0.92);
  });
  writeFileSync(file, Buffer.from(data.split(",")[1], "base64"));
  return file;
}

mkdirSync(".cache/dl", { recursive: true });
mkdirSync(".cache/fixtures", { recursive: true });

const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const page = await context.newPage();
  const photo = await makeSyntheticPhoto(page, ".cache/fixtures/measure-room.jpg");

  // 1-3. Geometry, non-blank, styled-vs-original on the synthetic room.
  const run1 = await runJob(page, { route: "/redesign-room/", pick: "warm-classic", strength: 100, file: photo });
  const inDims = { width: 1600, height: 1200 };
  const expect = expectedOut(inDims.width, inDims.height);
  const info1 = pngInfo(run1.bytes);
  measure("output geometry 1600x1200", info1.png && Math.abs(info1.width - expect.width) <= 2 && Math.abs(info1.height - expect.height) <= 2,
    `${info1.width}x${info1.height}`, "px", `expect ${expect.width}x${expect.height} (MAX_EDGE ${MAX_EDGE}, divider ${DIVIDER})`);
  const m1 = await metrics(page, run1.bytes);
  measure("output non-blank", m1.sd >= 8, Math.round(m1.sd * 10) / 10, "luma sd", "bounds >= 8; a flat canvas reads ~0");
  measure("styled half differs from original half", m1.halfDiff >= 1.5, Math.round(m1.halfDiff * 100) / 100, "mean abs RGB", "bounds >= 1.5 at strength 100");

  // 4. The strength control changes the result: 10 vs 100, same photo+style.
  const run10 = await runJob(page, { route: "/redesign-room/", pick: "warm-classic", strength: 10, file: photo });
  const sDiff = await rightHalfDiff(page, run10.bytes, run1.bytes);
  measure("strength slider changes output", sDiff >= 0.8, Math.round(sDiff * 100) / 100, "mean abs RGB", "strength 10 vs 100, bounds >= 0.8");

  // 5. The real fixture photo, when present: truth-checked geometry + non-blank.
  const real = fixtureFor("interior-redesign");
  if (real && existsSync(real.file)) {
    const W = real.truth?.width ?? 0, H = real.truth?.height ?? 0;
    const runR = await runJob(page, { route: "/redesign-room/", pick: "scandinavian", strength: 75, file: real.file });
    const infoR = pngInfo(runR.bytes);
    const expR = W && H ? expectedOut(W, H) : null;
    measure("real photo geometry (truth)", !!expR && Math.abs(infoR.width - expR.width) <= 2 && Math.abs(infoR.height - expR.height) <= 2,
      `${infoR.width}x${infoR.height}`, "px", expR ? `input ${W}x${H} -> expect ${expR.width}x${expR.height}` : "no truth in manifest");
    const mR = await metrics(page, runR.bytes);
    measure("real photo output non-blank", mR.sd >= 8, Math.round(mR.sd * 10) / 10, "luma sd", "bounds >= 8");
  } else {
    measure("real photo geometry (truth)", true, "skipped", "-", "no fixture manifest in this environment");
    measure("real photo output non-blank", true, "skipped", "-", "no fixture manifest in this environment");
  }
  await context.close();
} catch (e) {
  failed = true;
  console.log("MEASURE " + JSON.stringify({ name: "script completed", ok: false, value: "", unit: "", detail: String(e).slice(0, 160) }));
}
try { await browser.close(); } catch {}
process.exit(failed ? 1 : 0);
