// Full-page screenshots of each pattern's preview in a Pattern Dump build, taken exactly as the baseline of
// the live demo (pd-baselines/pl-demo-original/shoot.mjs): 1280x900 at DPR 1 and 390x844 at DPR 2 as a phone,
// fonts ready, reduced motion, CSS animations finished, 4.5s more where a progress bar is. Files are named after the
// live demo's pattern ids, so they pair with the baseline's.
// Usage: node compare/shoot.mjs <base-url> <pages.txt from the baseline> <out-dir>
import { chromium } from "playwright";
import { readFileSync, mkdirSync } from "node:fs";
const [base, list, out] = process.argv.slice(2);
const strip = s => s.replace(/(^|-)\d+-/g, "$1");

// The build's component ids, keyed as markup-diff.mjs keys them.
const tree = await (await fetch(`${base}/api/tree.json`)).json();
const ids = new Map();
const walk = n => { for (const c of n.children ?? []) { if (c.kind === "component") ids.set(strip(c.path.replace(/\//g, "-")), c.path); walk(c); } };
tree.roots.forEach(walk);
const alias = { ...(process.env.LIVE_NAMES ? {} : { "atoms-images-logo-footer": "atoms-images-logo-reversed" }), "pages-dashboard-hacked": "pages-dashboard~hacked", "pages-dashboard-new-user": "pages-dashboard~new-user" };
const pages = readFileSync(list, "utf8").split("\n").filter(l => l && !l.endsWith("/index.html")).map(l => l.split("/")[0]);
const pairs = [];
for (const live of pages) {
  let key = strip(live).replace(/@.*/, "");
  key = alias[key] ?? key;
  const variant = key.match(/^(.*)~(.*)$/);
  const path = variant ? `${ids.get(variant[1])}~${variant[2]}` : ids.get(key);
  if (!path || path.startsWith("undefined")) { console.log(`no component for ${live}`); continue; }
  pairs.push([live, path]);
}

const browser = await chromium.launch();
console.log(`playwright ${JSON.parse(readFileSync(new URL("../node_modules/playwright/package.json", import.meta.url))).version}, chromium ${browser.version()}`);
const sizes = [
  { name: "1280", viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 },
  { name: "390", viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
];
const failed = new Set();
for (const s of sizes) {
  mkdirSync(`${out}/${s.name}`, { recursive: true });
  const { name, ...opts } = s;
  const page = await (await browser.newContext({ ...opts, reducedMotion: "reduce" })).newPage();
  page.on("response", r => { if (r.status() >= 400) failed.add(`${r.status()} ${r.url()}`); });
  page.on("requestfailed", r => failed.add(`ERR ${r.url()} ${r.failure()?.errorText}`));
  page.on("pageerror", e => failed.add(`JS ${e.message}`));
  for (const [live, path] of pairs) {
    const res = await page.goto(`${base}/preview/${path}/`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
    await page.evaluate(() => Promise.race([
      Promise.all(document.getAnimations().map(a => a.finished.catch(() => {}))),
      new Promise(r => setTimeout(r, 8000)),
    ]));
    if (await page.$(".c-progress")) await page.waitForTimeout(4500);
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${out}/${name}/${live}.png`, fullPage: true });
    console.log(`${name} ${res?.status()} ${live} ← ${path}`);
  }
}
console.log(failed.size ? `failed requests and page errors:\n${[...failed].join("\n")}` : "no failed requests");
await browser.close();
