// Helpers for the website built from the demo's own page patterns.
//
// pl-site-links: the demo's data links its pages by their workbench address (/04-pages/05-about/), which is right in
// the workbench and wrong on the site. Around a layout's output, it writes each such href and action as the site's
// route for that page, from site.routes ({ "04-pages/05-about": "/about/" }). Other links stay as they are.
//
// pl-posts: a list of the site's pages (a query's or a listing's entries) in the shape the demo's media list reads,
// put into a copy of the section the demo's data has, so its title and buttons stay: (pl-posts entries latestPosts).
export default function register(Handlebars) {
  Handlebars.registerHelper("pl-site-links", function (routes, options) {
    const html = options.fn(this);
    const out = html.replace(/\b(href|action)="\/(\d\d-[a-z]+\/[^"#?]*?)\/?"/g, (match, attr, id) =>
      routes && routes[id] ? `${attr}="${routes[id]}"` : match);
    return new Handlebars.SafeString(out);
  });
  Handlebars.registerHelper("pl-posts", function (entries, section) {
    const items = (entries ?? []).map(e => ({
      url: e.route,
      headline: { short: e.title },
      excerpt: { medium: e.description ?? "" },
      imgSquare: { src: e.image, alt: e.title },
      ...(section?.mediaList?.[0]?.styleModifier ? { styleModifier: section.mediaList[0].styleModifier } : {}),
    }));
    return { ...(section && typeof section === "object" ? section : {}), mediaList: items };
  });
}
