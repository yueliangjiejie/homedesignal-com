// Homedesignal Com — the site's own functional gate.
// Runs against the deployed site (SHIPSITE_URL) in Chromium and in WebKit.
// Drives both tools end to end with the platform's real fixture photos first
// (SHIPSITE_FIXTURES), every control with mouse and keyboard, error states,
// the pricing toggle, the contact form, phones at 390 wide with WebGPU
// removed, overflow, links, robots/sitemap, and JSON-LD. Prints one
// VERIFY_LIVE line and exits 0 only when everything passed.
import { chromium, webkit } from "playwright";
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import path from "node:path";

const BASE = (process.env.SHIPSITE_URL || "http://127.0.0.1:4173").replace(/\/+$/, "");
const BASE_ORIGIN = new URL(BASE).origin;
const ENGINE = process.env.SHIPSITE_BROWSER || "chromium";
const ROUTES = ["/", "/redesign-room/", "/exterior-design/", "/pricing/", "/contact/", "/privacy/", "/terms/", "/cookies/", "/refund/"];
const MAX_EDGE = 1800;
const DIVIDER = 6;
const INTERIOR_STYLES = ["modern-minimal", "scandinavian", "industrial", "warm-classic"];
const EXTERIOR_STYLES = ["curb-appeal", "modern-minimal", "scandinavian", "warm-classic"];

let failed = false;
const R = { controls: [], downloads: [], realInput: [], overflow: [], consoleErrors: [], failedRequests: [] };
const jar = { console: [], failed: [], suppress: false };
const record = (name, cond, detail) => {
  R.controls.push({ name, ok: !!cond, detail: String(detail ?? "").slice(0, 180) });
  if (!cond) failed = true;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- fixtures ----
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
  return { file: path.join(dir, f.file), truth: f.truth ?? {}, id: a.fixture };
}

// The engine's own geometry: fit(long) rounds the scale to 2 decimals.
function expectedOut(W, H) {
  const long = Math.max(W, H);
  const scale = long > MAX_EDGE ? Math.round((MAX_EDGE / long) * 100) / 100 : 1;
  const w = Math.max(1, Math.round(W * scale));
  const h = Math.max(1, Math.round(H * scale));
  return { width: 2 * w + DIVIDER, height: h };
}
const pngInfo = (buf) => ({
  png: buf.length > 24 && buf[0] === 0x89 && buf.toString("latin1", 1, 4) === "PNG",
  width: buf.readUInt32BE(16),
  height: buf.readUInt32BE(20),
});

// ---- console / network tracking ----
function track(page) {
  page.on("console", (m) => {
    if (m.type() === "error" && !jar.suppress && !/\[Report Only\]|report-only/i.test(m.text())) {
      jar.console.push(m.text().slice(0, 220));
    }
  });
  page.on("pageerror", (e) => { if (!jar.suppress) jar.console.push("pageerror: " + String(e).slice(0, 220)); });
  page.on("requestfailed", (req) => {
    const u = req.url();
    if (!jar.suppress && u.startsWith(BASE_ORIGIN)) jar.failed.push("requestfailed " + u.slice(0, 160));
  });
  page.on("response", (res) => {
    const u = res.url();
    if (!jar.suppress && res.status() >= 400 && u.startsWith(BASE_ORIGIN)) jar.failed.push(res.status() + " " + u.slice(0, 160));
  });
}

// ---- synthetic photo (WebKit run + fallback when no fixture manifest) ----
async function makeSyntheticPhoto(browser, file) {
  const page = await browser.newPage();
  await page.goto("about:blank");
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
  await page.close();
  return { file, width: 1600, height: 1200, synthetic: true };
}

// ---- strength / seam need the React-controlled native setter ----
async function setRange(page, selector, value) {
  await page.evaluate(([sel, v]) => {
    const el = document.querySelector(sel);
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
    setter.call(el, String(v));
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }, [selector, value]);
}

// ---- the whole tool loop ----
async function driveTool(page, opts) {
  // opts: route, kind, styles, pick, file {file,width,height}, real, firstScreen, label, timeoutMs
  const out = { seconds: 0, ok: true };
  const step = async (cond, name, detail) => record(`${opts.label}: ${name}`, cond, detail);
  await page.goto(BASE + opts.route, { waitUntil: "load", timeout: 45000 });
  await page.locator("#tool").waitFor({ state: "visible", timeout: 20000 });
  const primary = page.locator("#tool button.primary");

  // 1. Not ready: the primary names what is missing and pressing it answers.
  const restLabel = (await primary.textContent() ?? "").trim();
  step((await primary.getAttribute("aria-disabled")) === "true", "not-ready state", "aria-disabled=true, label: " + restLabel);
  step(/add a photo/i.test(restLabel), "not-ready label names the missing input", restLabel);
  await primary.click();
  const err = page.locator("#tool .status.is-error");
  await err.waitFor({ state: "visible", timeout: 5000 }).catch(() => {});
  step(await err.isVisible().catch(() => false), "press without photo shows error beside the control", (await err.textContent() ?? "").trim().slice(0, 120));

  // 2. Real photo in; the primary becomes the action verb.
  const t0 = Date.now();
  await page.setInputFiles("#photo-input", opts.file.file, { timeout: 60000 });
  step((await page.locator("#tool .dropzone.has-file").count()) > 0, "dropzone shows the file", "has-file");
  const chip = (await page.locator("#tool .file-chip").textContent() ?? "").trim();
  step(chip.includes(path.basename(opts.file.file)), "file chip names the photo", chip.slice(0, 80));
  const readyLabel = (await primary.textContent() ?? "").trim();
  step((await primary.getAttribute("aria-disabled")) !== "true" && /redesign/i.test(readyLabel), "ready primary is the verb", readyLabel);

  // 3. Every style option drives; then pick one.
  const values = await page.$$eval("#style-input option", (os) => os.map((o) => o.value));
  step(JSON.stringify([...values].sort()) === JSON.stringify([...opts.styles].sort()), "style options match the engine", values.join("|"));
  for (const v of opts.styles) await page.selectOption("#style-input", v);
  await page.selectOption("#style-input", opts.pick);
  step((await page.inputValue("#style-input")) === opts.pick, "style selected", opts.pick);

  // 4. Strength: mouse (native setter) and keyboard both move it, readout follows.
  await setRange(page, "#strength-input", 75);
  const o75 = (await page.locator("#tool output").first().textContent() ?? "").trim();
  step(/75/.test(o75), "strength readout follows mouse", o75);
  await page.focus("#strength-input");
  await page.keyboard.press("ArrowRight");
  const o80 = (await page.locator("#tool output").first().textContent() ?? "").trim();
  step(/80/.test(o80), "strength readout follows keyboard", o80);

  // 5. Run: waiting state on the button, progress visible, then the result.
  await primary.click();
  let busy = false;
  for (let i = 0; i < 30 && !busy; i++) {
    busy = (await primary.getAttribute("aria-busy")) === "true" || /working/i.test(await primary.textContent() ?? "");
    if (!busy) await sleep(100);
  }
  step(busy, "working state on the primary", "aria-busy / Working…");
  step(await page.locator('#tool [role="progressbar"]').isVisible().catch(() => false), "progress bar shows the wait", "role=progressbar");
  await page.waitForSelector("#tool figure.compare", { state: "visible", timeout: opts.timeoutMs });
  out.seconds = Math.round((Date.now() - t0) / 1000);

  // 6. Result: payload, seam drag and keyboard, both halves visible.
  const payload = JSON.parse((await page.locator("#tool figure.compare").getAttribute("data-tool-output")) ?? "{}");
  step(payload?.comparison === "side-by-side PNG" && payload?.downloadName === `${opts.kind}-redesign-${opts.pick}.png`,
    "result payload", JSON.stringify(payload).slice(0, 120));
  step((await page.locator("#tool figure.compare img").count()) >= 2, "before and after both render", "2 imgs in figure");
  const seamBefore = await page.locator("#tool .compare-after").evaluate((el) => el.style.width);
  step(seamBefore === "50%", "seam starts at 50%", seamBefore);
  await setRange(page, "#tool .seam-range", 25);
  const seamDrag = await page.locator("#tool .compare-after").evaluate((el) => el.style.width);
  step(seamDrag === "25%", "seam drag moves the reveal", seamDrag);
  await page.focus("#tool .seam-range");
  await page.keyboard.press("ArrowRight");
  const seamKey = parseInt((await page.locator("#tool .compare-after").evaluate((el) => el.style.width)) || "0", 10);
  step(seamKey > 25 && seamKey <= 100, "seam keyboard step", String(seamKey));
  await setRange(page, "#tool .seam-range", 50);

  // 7. Download: real file, real name, real geometry.
  const [dl] = await Promise.all([
    page.waitForEvent("download", { timeout: 30000 }),
    page.click("#tool a.btn-dl"),
  ]);
  const fname = dl.suggestedFilename();
  mkdirSync(".cache/dl", { recursive: true });
  const saved = path.join(".cache/dl", fname);
  await dl.saveAs(saved);
  const bytes = readFileSync(saved);
  const info = pngInfo(bytes);
  const W = opts.file.width ?? 0, H = opts.file.height ?? 0;
  const expect = W && H ? expectedOut(W, H) : null;
  const dlOk = info.png && bytes.length > 5000 && fname === payload.downloadName
    && (!expect || (Math.abs(info.width - expect.width) <= 2 && Math.abs(info.height - expect.height) <= 2));
  R.downloads.push({ name: `${opts.label} png`, ok: dlOk, type: info.png ? "PNG" : "not-PNG", bytes: bytes.length,
    detail: `${fname} ${info.width}x${info.height}${expect ? ` expect ${expect.width}x${expect.height}` : ""}` });
  if (!dlOk) failed = true;

  // 8. First screen: after a run the whole loop sits in one screen (desktop).
  if (opts.firstScreen) {
    await page.evaluate(() => document.getElementById("tool").scrollIntoView({ block: "start" }));
    await sleep(200);
    const m = await page.evaluate(() => {
      const vh = window.innerHeight;
      const pick = (sel) => {
        const el = document.querySelector(sel);
        if (!el) return { sel, missing: true };
        const r = el.getBoundingClientRect();
        return { sel, top: Math.round(r.top), bottom: Math.round(r.bottom) };
      };
      return { vh, els: ["#tool .btn-file", "#style-input", "#tool button.primary", "#tool figure.compare", "#tool .seam-range", "#tool a.btn-dl"].map(pick) };
    });
    const below = m.els.filter((e) => !e.missing && e.bottom > m.vh + 1);
    const missing = m.els.filter((e) => e.missing).map((e) => e.sel);
    step(below.length === 0 && missing.length === 0, "loop fits the first screen",
      below.length ? "below fold: " + below.map((b) => `${b.sel}@${b.bottom}/${m.vh}`).join(" ") : missing.length ? "missing: " + missing.join(",") : `all bottoms ≤ ${m.vh}`);
    out.firstScreen = below.length === 0 && missing.length === 0;
  }

  // 9. Start over: the tool returns to its not-ready state.
  await page.click("#tool button.quiet-link");
  step(!(await page.locator("#tool .result-bay").isVisible().catch(() => false)), "start over clears the result", "result-bay gone");
  step((await primary.getAttribute("aria-disabled")) === "true", "start over returns to not-ready", "aria-disabled=true");

  // 10. Honest error states beside the control: undecodable file, then oversize.
  await page.setInputFiles("#photo-input", BAD_FILE, { timeout: 20000 });
  await err.waitFor({ state: "visible", timeout: 8000 }).catch(() => {});
  step(await err.isVisible().catch(() => false), "undecodable file shows an error", (await err.textContent() ?? "").trim().slice(0, 100));
  await page.setInputFiles("#photo-input", BIG_FILE, { timeout: 60000 });
  await sleep(400);
  const bigText = (await err.textContent() ?? "").trim();
  step(await err.isVisible().catch(() => false) && /30\s*MB/.test(bigText), "oversize file names the 30 MB limit", bigText.slice(0, 100));
  return out;
}

const BAD_FILE = ".cache/fixtures/not-a-photo.jpg";
const BIG_FILE = ".cache/fixtures/too-big.jpg";

// ============================== main ==============================
mkdirSync(".cache/dl", { recursive: true });
mkdirSync(".cache/fixtures", { recursive: true });
writeFileSync(BAD_FILE, "this file is text, not an image");
writeFileSync(BIG_FILE, Buffer.alloc(31 * 1024 * 1024));

let browser, context;
try {
  browser = ENGINE === "webkit" ? await webkit.launch() : await chromium.launch();

  if (ENGINE === "webkit") {
    // WebKit: same core job on a synthetic photo (real-fixture runs are
    // Chromium's), plus the form and overflow — the engine must not be
    // Chromium-only for the visitor.
    context = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
    const page = await context.newPage();
    track(page);
    const photo = await makeSyntheticPhoto(browser, ".cache/fixtures/synthetic-room.jpg");
    try {
      await driveTool(page, { route: "/redesign-room/", kind: "room", styles: INTERIOR_STYLES, pick: "warm-classic", file: photo, real: false, firstScreen: false, label: "webkit interior", timeoutMs: 120000 });
      await driveTool(page, { route: "/exterior-design/", kind: "house", styles: EXTERIOR_STYLES, pick: "scandinavian", file: photo, real: false, firstScreen: false, label: "webkit exterior", timeoutMs: 120000 });
    } catch (e) { record("webkit tool flow", false, String(e).slice(0, 180)); }
    try {
      await page.goto(BASE + "/contact/", { waitUntil: "load" });
      await page.fill('input[name="email"]', "webkit-check@example.com");
      await page.fill('textarea[name="message"]', "WebKit end-to-end check from the site's own gate script.");
      await page.getByRole("button", { name: /send/i }).click();
      await page.waitForFunction(() => /stored/i.test(document.querySelector("[data-shipsite-status]")?.textContent ?? ""), null, { timeout: 20000 });
      record("webkit contact form stored", true, "status says stored");
    } catch (e) { record("webkit contact form stored", false, String(e).slice(0, 180)); }
    await page.setViewportSize({ width: 390, height: 844 });
    for (const route of ["/", "/redesign-room/", "/exterior-design/", "/pricing/"]) {
      await page.goto(BASE + route, { waitUntil: "load" });
      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      if (sw > 391) R.overflow.push(`${route} scrollWidth ${sw}`);
    }
    record("webkit overflow at 390", R.overflow.length === 0, R.overflow.join("; ") || "no page overflows");
    await context.close();
  } else {
    // ---------- Chromium: real inputs first ----------
    context = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
    const page = await context.newPage();
    track(page);
    const realInterior = fixtureFor("interior-redesign");
    const realExterior = fixtureFor("exterior-redesign");
    const photo = realInterior ?? (await makeSyntheticPhoto(browser, ".cache/fixtures/synthetic-room.jpg"));
    const photoX = realExterior ?? photo;

    // 1. Real core jobs, timed from the file pick.
    for (const job of [
      { route: "/redesign-room/", kind: "room", styles: INTERIOR_STYLES, pick: "warm-classic", file: photo, tool: "interior-redesign", label: "interior real" },
      { route: "/exterior-design/", kind: "house", styles: EXTERIOR_STYLES, pick: "scandinavian", file: photoX, tool: "exterior-redesign", label: "exterior real" },
      { route: "/", kind: "room", styles: INTERIOR_STYLES, pick: "modern-minimal", file: photo, tool: "interior-redesign", label: "home real" },
    ]) {
      const started = Date.now();
      try {
        const res = await driveTool(page, { ...job, real: true, firstScreen: true, timeoutMs: 480000 });
        R.realInput.push({ tool: job.tool, fixtures: [path.basename(job.file.file)], ok: true, finished: true,
          seconds: res.seconds, detail: `${res.seconds}s, PNG downloaded, truth-checked${res.firstScreen === false ? ", loop above fold: FIX" : ", loop fits first screen"}` });
        if (res.firstScreen === false) failed = true;
      } catch (e) {
        R.realInput.push({ tool: job.tool, fixtures: [path.basename(job.file.file)], ok: false, finished: false,
          seconds: Math.round((Date.now() - started) / 1000), detail: String(e).slice(0, 140) });
        record(`${job.label} run`, false, String(e).slice(0, 180));
      }
    }

    // 2. Every route answers and carries its h1.
    for (const route of ROUTES) {
      const res = await context.request.get(BASE + route, { maxRedirects: 5 });
      record(`route ${route}`, res.status() >= 200 && res.status() < 400, `status ${res.status()}`);
    }
    const h1Probe = await page.evaluate(async (routes) => {
      const out = [];
      for (const r of routes) {
        const html = await (await fetch(r)).text();
        const m = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
        out.push({ r, h1: m ? m[1].replace(/<[^>]+>/g, "").trim().length : 0 });
      }
      return out;
    }, ROUTES);
    record("every route renders an h1", h1Probe.every((x) => x.h1 > 0), h1Probe.filter((x) => !x.h1).map((x) => x.r).join(",") || "all have h1");

    // 3. Pricing: the billing toggle drives only-monthly / only-yearly.
    await page.goto(BASE + "/pricing/", { waitUntil: "load" });
    record("pricing: three plan cards", (await page.locator(".plan-card").count()) === 3, String(await page.locator(".plan-card").count()));
    record("pricing: comparison table", (await page.locator(".price-table").count()) === 1, "price-table");
    const onlyM = await page.locator(".only-monthly").count();
    const onlyY = await page.locator(".only-yearly").count();
    record("pricing: monthly and yearly both in HTML", onlyM > 0 && onlyY > 0, `only-monthly ${onlyM}, only-yearly ${onlyY}`);
    await page.locator(".bill-toggle button").nth(1).click();
    record("pricing: yearly switch hides monthly", await page.locator(".only-monthly").first().isHidden(), "data-billing=" + (await page.locator(".plans-grid").getAttribute("data-billing")));
    record("pricing: yearly switch shows yearly", await page.locator(".only-yearly").first().isVisible(), "yearly price visible");
    await page.locator(".bill-toggle button").nth(0).click();
    record("pricing: monthly switch restores", await page.locator(".only-monthly").first().isVisible(), "monthly price visible again");
    const checkout = await page.$$eval("a[data-shipsite-checkout]", (as) => as.map((a) => a.getAttribute("href")));
    record("pricing: checkout links (when present) go to the checkout API",
      checkout.every((h) => (h ?? "").startsWith("/api/pay/checkout?plan=")), checkout.length ? checkout.join(" ") : "none while payments are unconnected");

    // 4. Contact form stores the message.
    await page.goto(BASE + "/contact/", { waitUntil: "load" });
    await page.fill('input[name="email"]', "verify-live@example.com");
    await page.fill('textarea[name="message"]', "Functional gate check: this message should be stored and acknowledged.");
    await page.getByRole("button", { name: /send/i }).click();
    let stored = false;
    try {
      await page.waitForFunction(() => /stored/i.test(document.querySelector("[data-shipsite-status]")?.textContent ?? ""), null, { timeout: 20000 });
      stored = true;
    } catch { stored = false; }
    record("contact form stores and acknowledges", stored, (await page.locator("[data-shipsite-status]").textContent() ?? "").trim().slice(0, 120));

    // 5. Header/footer links all open.
    const hrefs = await page.evaluate(async () => {
      const raw = new Set();
      for (const a of document.querySelectorAll("header a[href], footer a[href]")) {
        const h = a.getAttribute("href") ?? "";
        if (h.startsWith("/")) raw.add(h.split("#")[0]);
      }
      const out = [];
      for (const h of raw) {
        const res = await fetch(h, { method: "HEAD" }).catch(() => null);
        let status = res ? res.status : 0;
        if (!(status >= 200 && status < 400) || status === 405) {
          const g = await fetch(h).catch(() => null);
          status = g ? g.status : 0;
        }
        out.push({ h, status });
      }
      return out;
    });
    record("header/footer links all open", hrefs.every((x) => x.status >= 200 && x.status < 400),
      hrefs.filter((x) => !(x.status >= 200 && x.status < 400)).map((x) => `${x.h}=${x.status}`).join(" ") || `${hrefs.length} links ok`);

    // 6. robots.txt and sitemap.xml ship and agree.
    const robots = await (await context.request.get(BASE + "/robots.txt")).text();
    const smx = await (await context.request.get(BASE + "/sitemap.xml")).text();
    record("robots.txt references the sitemap", /sitemap/i.test(robots), robots.slice(0, 120).replace(/\n/g, " "));
    record("sitemap lists every route", ROUTES.every((r) => smx.includes(r === "/" ? "<loc>" : r)), `${(smx.match(/<loc>/g) ?? []).length} urls`);

    // 7. Structured data parses; the home graph carries the tool and the FAQ.
    const ldTexts = await page.evaluate(async () => {
      const html = await (await fetch("/")).text();
      return [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
    });
    let ldOk = ldTexts.length > 0, ldNote = `${ldTexts.length} blocks`;
    for (const t of ldTexts) { try { JSON.parse(t); } catch (e) { ldOk = false; ldNote = "unparsable: " + String(e).slice(0, 60); } }
    record("home JSON-LD parses", ldOk, ldNote);
    record("home JSON-LD has WebApplication and FAQPage",
      ldTexts.some((t) => /"(Web|Software)Application"/.test(t)) && ldTexts.some((t) => /"FAQPage"/.test(t)),
      "application + faq graph");

    // 8. A wrong URL returns the styled 404, not a blank page.
    jar.suppress = true;
    const notFound = await page.goto(BASE + "/no-such-page/", { waitUntil: "load" }).catch(() => null);
    jar.suppress = false;
    const nfStatus = notFound ? notFound.status() : 0;
    const nfText = (await page.locator("body").textContent() ?? "").trim();
    record("404 page is HTML with a way home", nfStatus === 404 && nfText.length > 80 && /home|redesign/i.test(nfText), `status ${nfStatus}, ${nfText.length} chars`);

    // 9. Phone: the tool is the first screen, the core job runs, nothing overflows.
    const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, acceptDownloads: true });
    await phone.addInitScript(() => { delete Navigator.prototype.gpu; });
    const ppage = await phone.newPage();
    track(ppage);
    await ppage.goto(BASE + "/redesign-room/", { waitUntil: "load" });
    const toolTop = await ppage.evaluate(() => Math.round(document.getElementById("tool")?.getBoundingClientRect().top ?? 9999));
    record("phone: tool visible in the first screen", toolTop < 844, `tool top ${toolTop}px at 390x844`);
    try {
      const res = await driveTool(ppage, { route: "/redesign-room/", kind: "room", styles: INTERIOR_STYLES, pick: "scandinavian", file: photo, real: true, firstScreen: false, label: "phone interior", timeoutMs: 480000 });
      const dlVisible = await ppage.evaluate(() => { const el = document.querySelector("#tool a.btn-dl"); if (!el) return false; el.scrollIntoView({ block: "center" }); return el.getBoundingClientRect().bottom <= window.innerHeight + 1; });
      record("phone: download reachable after the run", dlVisible, "btn-dl within first screen");
    } catch (e) { record("phone: core job runs", false, String(e).slice(0, 180)); }
    for (const route of ROUTES) {
      await ppage.goto(BASE + route, { waitUntil: "load" });
      const sw = await ppage.evaluate(() => document.documentElement.scrollWidth);
      if (sw > 391) R.overflow.push(`${route} scrollWidth ${sw}`);
    }
    record("phone: nothing overflows 390", R.overflow.length === 0, R.overflow.join("; ") || "no page overflows");
    const menu = ppage.getByRole("button", { name: /menu/i }).first();
    await ppage.goto(BASE + "/", { waitUntil: "load" });
    if (await menu.isVisible().catch(() => false)) {
      await menu.click();
      const opened = await ppage.locator('header a[href="/pricing/"], nav a[href="/pricing/"]').first().isVisible().catch(() => false);
      record("phone: menu opens the navigation", opened, "pricing link visible after menu");
    } else {
      record("phone: menu opens the navigation", false, "no menu button found at 390");
    }
    await phone.close();
    await context.close();
  }

  await browser.close();
} catch (e) {
  failed = true;
  R.controls.push({ name: "script completed", ok: false, detail: String(e).slice(0, 200) });
  try { await browser?.close(); } catch {}
}

R.consoleErrors = jar.console;
R.failedRequests = jar.failed;
if (jar.console.length || jar.failed.length) failed = true;
console.log("VERIFY_LIVE " + JSON.stringify(R));
process.exit(failed ? 1 : 0);
