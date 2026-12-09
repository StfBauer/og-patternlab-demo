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

  shell: {
    brand: { title: "Pattern Lab demo" },
  },
});
