// Checks the two behaviours a visitor meets first, in a browser:
//  - every link in the header, the footer and the logos of each page, clicked in a preview opened on its own, opens
//    the workbench at that page (the links are workbench addresses, /<id>/);
//  - the overlay's button hides the overlay.
// Also clicks one navigation link inside the workbench's Stage and reports where the frame and the address bar go.
// Usage: node compare/check-links-overlay.mjs <base-url>
import { chromium } from "playwright";
const base = process.argv[2];
const pages = ["00-homepage", "01-login", "02-dashboard", "03-blog-index", "04-blog-detail", "05-about", "06-contact"];
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", e => errors.push(`${page.url()}: ${e.message}`));
let ok = 0, bad = 0, hash = 0;
const seen = new Set();
// The component the workbench's Stage shows (the preview frame's body carries its id).
async function stageId(pg) {
  for (let t = 0; t < 20; t++) {
    for (const f of pg.frames()) {
      if (f === pg.mainFrame()) continue;
      const id = await f.$eval("body", b => b.dataset.componentId).catch(() => null);
      if (id) return id;
    }
    await pg.waitForTimeout(250);
  }
  return null;
}
for (const p of pages) {
  const from = `${base}/preview/04-pages/${p}/`;
  await page.goto(from, { waitUntil: "networkidle" });
  const links = await page.$$eval(".c-logo-link, .c-logo-footer-link, .c-primary-nav a, .c-footer-nav a",
    as => [...new Set(as.map(a => `${a.getAttribute("href")}\t${a.textContent.trim() || a.querySelector("img")?.alt || ""}`))]);
  for (const l of links) {
    const [href, text] = l.split("\t");
    if (href === "#") { hash++; continue; }
    await page.goto(from, { waitUntil: "networkidle" });
    // A primary-nav link is hidden behind the menu button on narrow screens; this viewport shows it.
    await Promise.all([page.waitForNavigation({ waitUntil: "networkidle" }), page.click(`a[href="${href}"] >> nth=0`)]);
    const id = await stageId(page);
    const want = href.replace(/^\/|\/$/g, "");
    const good = id === want;
    good ? ok++ : bad++;
    const key = `${href} ${text}`;
    if (!good || !seen.has(key)) console.log(`${good ? "ok " : "BAD"} ${p}: "${text}" → ${new URL(page.url()).pathname} (${id})`);
    seen.add(key);
  }
}
console.log(`links: ${ok} opened their page, ${bad} didn't; ${hash} are "#" in the kit's own data`);

// The overlay, on its own and on the page that shows it.
for (const p of ["01-molecules/messaging/overlay", "04-pages/02-dashboard~new-user"]) {
  await page.goto(`${base}/preview/${p}/`, { waitUntil: "networkidle" });
  const before = await page.$eval(".c-overlay", o => getComputedStyle(o).display + " " + o.className);
  await page.click(".c-btn--overlay");
  await page.waitForTimeout(500);
  const after = await page.$eval(".c-overlay", o => ({ cls: o.className, shown: o.getBoundingClientRect().height > 0 && getComputedStyle(o).display !== "none" && getComputedStyle(o).visibility !== "hidden" }));
  console.log(`${after.cls.includes("c-overlay--is-hidden") && !after.shown ? "ok " : "BAD"} overlay on ${p}: before "${before}", after "${after.cls}", visible: ${after.shown}`);
}

// One link inside the workbench's Stage.
await page.goto(`${base}/04-pages/00-homepage/`, { waitUntil: "networkidle" });
await page.waitForTimeout(1500);
let frame = null;
for (const f of page.frames()) if (await f.$eval("body", b => b.dataset.componentId).catch(() => null) === "04-pages/00-homepage") frame = f;
if (frame) {
  // The Stage is narrower than the window, so the primary nav may sit behind the menu button (nav.js opens it).
  const about = frame.locator(".c-primary-nav a >> text=About");
  if (!(await about.isVisible())) { await frame.click(".nav-toggle-menu"); console.log(`workbench: menu button opened the nav: ${await about.isVisible()}`); }
  await about.click();
  await page.waitForTimeout(2000);
  const id = await stageId(page);
  const path = new URL(page.url()).pathname;
  console.log(`${id === "04-pages/05-about" && path.replace(/\/$/, "") === "/04-pages/05-about" ? "ok " : "BAD"} workbench: after clicking About in the Stage, the Stage shows ${id}, the address bar ${path}`);
} else console.log("workbench: no Stage frame found for the homepage");
console.log(errors.length ? `page errors:\n${[...new Set(errors.map(e => e.replace(base, "")))].join("\n")}` : "no page errors");
await browser.close();
