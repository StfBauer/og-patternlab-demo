import { defineConfig } from "pattern-dump";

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
    workbenchUrl: "/workbench/",
    lang: "en",
    // The address of the private preview; canonical URLs, the sitemap and the feeds are built from it.
    url: "http://localhost:4801/",
    // The blog's feed (blog/feed.xml) and the site's (feed.xml).
    feeds: { author: { name: "HikeTracker" } },
    // Component pages for the patterns whose docs have text of their own, and the overview at /components/.
    kiosk: {
      path: "/components/",
      components: [
        "00-atoms/00-global/00-brand-colors",
        "00-atoms/00-global/01-neutral-colors",
        "00-atoms/00-global/02-utility-colors",
        "00-atoms/00-global/03-fonts",
        "00-atoms/00-global/04-animations",
        "01-molecules/blocks/block-hero",
        "01-molecules/blocks/block-media",
        "01-molecules/blocks/block-tile",
        "01-molecules/blocks/block-tout",
      ],
      sections: [
        { title: "Global", folders: ["00-atoms/00-global"] },
        { title: "Blocks", folders: ["01-molecules/blocks"] },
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
  // The workbench is published inside the site, at /workbench/ (npm run build copies it there).
  build: { basePath: "/workbench/" },

  shell: {
    brand: { title: "Pattern Lab demo" },
  },
});
