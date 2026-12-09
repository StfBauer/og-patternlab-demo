// Compares the computed styles of html, body, h1–h3, ul and p (the first of each) on one pattern, live demo against a
// Pattern Dump build, at 1280px. Also lists each document's stylesheets and the root and body attributes, so a
// difference can be traced to a reset, Pattern Lab's own CSS or the preview document.
// Usage: node compare/computed-styles.mjs <live-id> <pd-base-url> <pd-component-path>
import { chromium } from "playwright";
const [liveId, pdBase, pdPath] = process.argv.slice(2);
const props = ["display", "box-sizing", "margin-top", "margin-right", "margin-bottom", "margin-left", "padding-top", "padding-right",
  "padding-bottom", "padding-left", "font-family", "font-size", "font-weight", "line-height", "color", "background-color",
  "list-style-type", "-webkit-text-size-adjust", "width", "height"];
const sel = ["html", "body", "h1", "h2", "h3", "ul", "p"];
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" })).newPage();
const read = async url => {
  await page.goto(url, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  return page.evaluate(([sel, props]) => ({
    sheets: [...document.styleSheets].map(s => s.href ?? `<style> ${s.ownerNode.textContent.length} chars`),
    html: document.documentElement.outerHTML.match(/^<html[^>]*>/)[0],
    body: document.body.outerHTML.match(/^<body[^>]*>/)[0],
    height: document.documentElement.scrollHeight,
    styles: Object.fromEntries(sel.map(s => {
      const el = document.querySelector(s);
      if (!el) return [s, null];
      const cs = getComputedStyle(el);
      return [s, Object.fromEntries(props.map(p => [p, cs.getPropertyValue(p)]))];
    })),
  }), [sel, props]);
};
const live = await read(`https://demo.patternlab.io/patterns/${liveId}/${liveId}.html`);
const pd = await read(`${pdBase}/preview/${pdPath}/`);
for (const [k, label] of [["sheets", "stylesheets"], ["html", "<html>"], ["body", "<body>"], ["height", "document height"]])
  console.log(`${label}\n  live: ${JSON.stringify(live[k])}\n  pd:   ${JSON.stringify(pd[k])}`);
let diffs = 0;
for (const s of sel) {
  if (!live.styles[s] || !pd.styles[s]) { console.log(`${s}: live ${live.styles[s] ? "has" : "has no"} one, pd ${pd.styles[s] ? "has" : "has no"} one`); continue; }
  for (const p of props) if (live.styles[s][p] !== pd.styles[s][p]) { diffs++; console.log(`${s} ${p}: live ${live.styles[s][p]} | pd ${pd.styles[s][p]}`); }
}
console.log(`${diffs} computed values differ`);
await browser.close();
