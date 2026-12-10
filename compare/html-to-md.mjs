// Writes the demo's page text (htmlText in a page's JSON: p, h2 and img only) as markdown, for the website's pages.
// An image keeps its source. The demo gives no image an alt text, and a site page needs one, so the texts below are
// added here: what each picture shows, nothing more.
// Usage: node compare/html-to-md.mjs <page.json>   (prints the markdown)
import { readFileSync } from "node:fs";
const alt = {
  "/assets/images/sample/hiking.jpg": "A hiker on rocks by the sea, with mountains in the distance",
  "/assets/images/sample/waterfall.jpg": "A waterfall beside a mossy green slope in a forest",
  "/assets/images/sample/blog-mtns4.jpg": "Snow-capped mountains under a pink sky",
  "/assets/images/sample/blog-mtns5.jpg": "A snowy mountain peak above a forest",
  "/assets/images/sample/blog-mtns6.jpg": "A snow-covered mountain slope",
};
const html = JSON.parse(readFileSync(process.argv[2], "utf8")).htmlText ?? "";
const md = html
  .replace(/<img\b[^>]*\bsrc='([^']+)'[^>]*\/?>/g, (m, src) => {
    if (!alt[src]) { console.error(`no alt text for ${src}`); process.exit(1); }
    return `\n\n![${alt[src]}](${src})\n\n`;
  })
  .replace(/<h2>(.*?)<\/h2>/g, "\n\n## $1\n\n")
  .replace(/<\/?p>/g, "\n\n")
  .replace(/\n{3,}/g, "\n\n")
  .trim();
const left = md.match(/<[^>]+>/g);
if (left) { console.error(`tags not converted: ${[...new Set(left)].join(" ")}`); process.exit(1); }
console.log(md);
