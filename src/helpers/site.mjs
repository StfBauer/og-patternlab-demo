// Helpers for the website built from the demo's own page patterns.
//
// pl-site-links: the demo's data links its pages by their workbench address (/workbench/04-pages/05-about/), which
// is right in the workbench and wrong on the site. Around a layout's output, it writes each such href and action as
// the site's route for that page, from site.routes ({ "04-pages/05-about": "/about/" }). Other links stay as they are.
//
// pl-page: the data a demo page pattern renders with in the workbench (the global data, then its own JSON), with the
// layout's values over it: {{> pages-about (pl-page "04-pages/05-about" pageTitle=title) }}. A layout can't get that
// order otherwise: included plainly, the layout's context (which holds the global data) covers the page's own data;
// included with a context of its own, the page gets no global data.
//
// pl-object: its arguments as an object, for a value nested in pl-page's: latestPosts=(pl-object mediaList=...).
//
// pl-append: a list with one more item, for the footer's navigation: (pl-append footerNav label="Components" url="/components/").
//
// pl-posts: a list of the site's pages (a query's or a listing's entries) as the items the demo's media list reads,
// each with the given style modifier: (pl-posts page.latest.entries "small").
import { readFileSync } from "node:fs";

const patterns = new URL("../patterns/", import.meta.url);
const isObj = v => v !== null && typeof v === "object" && !Array.isArray(v);
// Objects merge key by key; anything else, arrays too, is replaced, as Pattern Dump merges data.
const merge = (a, b) => {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = isObj(v) && isObj(out[k]) ? merge(out[k], v) : v;
  return out;
};

export default function register(Handlebars) {
  Handlebars.registerHelper("pl-page", function (id, options) {
    const own = JSON.parse(readFileSync(new URL(`${id}.json`, patterns), "utf8"));
    return merge(merge(this, own), options.hash);
  });
  Handlebars.registerHelper("pl-site-links", function (routes, options) {
    const html = options.fn(this);
    const out = html.replace(/\b(href|action)="(?:\/[a-z0-9-]+)*?\/(\d\d-[a-z]+\/[^"#?]*?)\/?"/g, (match, attr, id) =>
      routes && routes[id] ? `${attr}="${routes[id]}"` : match);
    return new Handlebars.SafeString(out);
  });
  Handlebars.registerHelper("pl-append", function (list, options) {
    return [...(Array.isArray(list) ? list : []), { ...options.hash }];
  });
  Handlebars.registerHelper("pl-object", function (options) {
    return { ...options.hash };
  });
  Handlebars.registerHelper("pl-posts", function (entries, modifier) {
    const styleModifier = typeof modifier === "string" ? modifier : "";
    return (entries ?? []).map(e => ({
      url: e.route,
      headline: { short: e.title },
      excerpt: { medium: e.description ?? "" },
      imgSquare: { src: e.image, alt: e.title },
      styleModifier,
    }));
  });
}
