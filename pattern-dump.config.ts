import { readdirSync } from "node:fs";
import { defineConfig } from "pattern-dump";

// Every component id under the given folders of src/patterns: each .hbs that isn't a variant.
function componentIds(folders: string[]): string[] {
  return folders.flatMap(folder =>
    (readdirSync(`src/patterns/${folder}`, { recursive: true }) as string[])
      .filter(f => f.endsWith(".hbs") && !f.includes("~"))
      .map(f => `${folder}/${f.slice(0, -4)}`)
      .sort());
}

// Pattern Lab's Mustache demo (HikeTracker), moved to Pattern Dump as it is.
// Every path below resolves against this project's root (the folder this file lives in).
export default defineConfig({
  sourceDir: "./src",
  patternsDir: "./src/patterns",
  outDir: "./dist",

  // The demo's global data: data.json and listitems.json, as in Pattern Lab's _data folder.
  dataDir: "./src/data",

  // The demo has one stylesheet (style.scss and its partials) for the whole page, so all of it is global.
  styles: { strategy: "parallel", dir: "./src/styles" },
  documentBase: ["."],

  // Pattern Lab served images, fonts and css from the site root; each folder keeps its name so the demo's
  // /images/… and ../../images/… references resolve.
  assets: {
    strategy: "central",
    dir: ["./assets/images", "./assets/fonts", "./assets/css"],
    css: ["css/pattern-scaffolding.css"],
  },

  // The scripts the demo's footer loads on every page, in the same order.
  scriptsDir: "./src/scripts",
  globalScripts: ["nav", "progress", "overlay"],

  // Helpers for the website: pl-site-links and pl-posts (src/helpers/site.mjs).
  helpers: "./src/helpers/site.mjs",

  // The website: the demo's pages as markdown pages, each with a layout that wraps the demo's page pattern.
  site: {
    pagesDir: "./pages",
    outDir: "./site",
    workbenchUrl: "/og-patternlab-demo/workbench/",
    lang: "en",
    // A private preview: every page noindex, no sitemap, and so no feeds either until the site is public.
    index: false,
    // The site's address, a GitHub project page: every page is served under /og-patternlab-demo/.
    url: "https://stfbauer.github.io/og-patternlab-demo/",
    // The blog's feed (blog/feed.xml) and the site's (feed.xml).
    feeds: { author: { name: "HikeTracker" } },
    // Component pages for every atom, molecule and organism (templates and pages stay in the workbench), and the
    // overview at /components/.
    kiosk: {
      path: "/components/",
      components: componentIds(["00-atoms", "01-molecules", "02-organisms"]),
      sections: [
        { title: "Atoms", folders: ["00-atoms"] },
        { title: "Molecules", folders: ["01-molecules"] },
        { title: "Organisms", folders: ["02-organisms"] },
      ],
      product: "HikeTracker",
    },
    globals: {
      title: "HikeTracker",
      // Each demo page's workbench id, and its route on the site.
      routes: {
        "04-pages/00-homepage": "/",
        "04-pages/01-login": "/login/",
        "04-pages/02-dashboard": "/dashboard/",
        "04-pages/03-blog-index": "/blog/",
        "04-pages/04-blog-detail": "/blog/hardest-hikes-in-the-world/",
        "04-pages/05-about": "/about/",
        "04-pages/06-contact": "/contact/",
      },
    },
  },
  // The workbench is published inside the site, at /og-patternlab-demo/workbench/ (npm run build copies it there).
  build: { basePath: "/og-patternlab-demo/workbench/" },

  shell: {
    brand: { title: "Pattern Lab demo" },
  },
});
