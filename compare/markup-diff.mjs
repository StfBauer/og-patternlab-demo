// Compares each component's rendered markup in a Pattern Dump build with the live Pattern Lab demo's
// markup-only.html for the same pattern, whitespace normalised. Prints one line per pattern.
// Usage: node compare/markup-diff.mjs <dist> <pages.txt> <cache-dir> [folder-prefix]
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
const [dist, list, cache, prefix = ""] = process.argv.slice(2);
mkdirSync(cache, { recursive: true });
const strip = s => s.replace(/(^|-)\d+-/g, "$1");
// PD previews: dist/preview/<id>/index.html; key by the id with numbers dropped and / as -
const pd = new Map();
const walk = dir => {
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) walk(p);
    else if (e === "index.html") pd.set(strip(p.slice(join(dist, "preview").length + 1, -"/index.html".length).replace(/\//g, "-")), p);
  }
};
walk(join(dist, "preview"));
const body = html => {
  const m = html.match(/<body[^>]*>([\s\S]*?)<script/);
  return m ? m[1] : html;
};
// Pattern Dump rewrites ../../images/x and /images/x to /assets/images/x (documented); compare them as one.
const norm = s => s.replace(/<!--[\s\S]*?-->/g, "").replace(/(\.\.\/)+(images|fonts|css)\/|\/assets\/(images|fonts|css)\//g, "@$2$3/").replace(/&#x27;|&#39;/g, "'").replace(/&#x3D;/g, "=").replace(/&#x60;/g, "`").replace(/\s+/g, " ").replace(/> </g, "><").trim();
// Live names that are the kit's under another name (the kit renamed them after 2016)
const alias = process.env.LIVE_NAMES ? {} : { "atoms-images-logo-footer": "atoms-images-logo-reversed" };
let same = 0, attrOnly = 0;
const ids = readFileSync(list, "utf8").split("\n").filter(l => l && !l.endsWith("/index.html")).map(l => l.split("/")[0]);
for (const id of ids) {
  if (prefix && !id.startsWith(prefix)) continue;
  let key = strip(id).replace(/@.*/, "");
  key = alias[key] ?? key;
  key = key.replace(/^pages-dashboard-(hacked|new-user)$/, "pages-dashboard~$1");
  const file = pd.get(key);
  if (!file) { console.log(`MISSING in PD  ${id}`); continue; }
  const cached = join(cache, `${id}.html`);
  if (!existsSync(cached)) {
    const r = await fetch(`https://demo.patternlab.io/patterns/${id}/${id}.markup-only.html`);
    writeFileSync(cached, await r.text());
  }
  const a = norm(readFileSync(cached, "utf8")), b = norm(body(readFileSync(file, "utf8")));
  if (a === b) { same++; continue; }
  // Attributes that only carry links and ids: compared without them, and with attributes sorted.
  const loose = x => x.replace(/\s(href|id|for|action)=(".*?"|'.*?')/g, "").replace(/'/g, '"')
    .replace(/<(\w+)((?:\s[\w-]+="[^"]*")*)\s*(\/?)>/g, (m, t, at, sl) => `<${t}${(at.match(/\s[\w-]+="[^"]*"/g) || []).sort().join("")}${sl}>`);
  if (loose(a) === loose(b)) { console.log(`LINKS/IDS ONLY  ${id}`); attrOnly++; continue; }
  // Show the first difference that remains once links and ids are left out.
  const la = loose(a), lb = loose(b);
  let i = 0; while (i < la.length && la[i] === lb[i]) i++;
  console.log(`DIFFERS  ${id}\n  live: …${la.slice(Math.max(0, i - 80), i + 120)}\n  pd:   …${lb.slice(Math.max(0, i - 80), i + 120)}`);
}
console.log(`${same} identical, ${attrOnly} differ in href/id/for/action only`);
