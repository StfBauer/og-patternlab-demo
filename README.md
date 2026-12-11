# Pattern Lab's demo on Pattern Dump

Pattern Lab's Mustache demo (HikeTracker, `@pattern-lab/starterkit-mustache-demo` 5.0.0, MIT, by Brad Frost and
Dave Olsen) moved to [Pattern Dump](https://www.npmjs.com/package/pattern-dump) 1.0.2. One build writes three things
from the demo's 63 patterns:

- **the site:** the demo's pages as a website, with a blog of six posts;
- **the component pages:** one for each of the 51 atoms, molecules and organisms, and an overview;
- **the workbench:** the style guide, at `/workbench/`.

It's built for <https://stfbauer.github.io/og-patternlab-demo/>, a GitHub project page, so every address is under
`/og-patternlab-demo/`.

The tag `faithful-2016` is the migration before the site: the 63 patterns as Pattern Lab had them, rendering like the
live demo pixel for pixel (130 of 130 screenshots, with the 2016 files). It stays the reference.

## Work on it

```bash
npm install
npm run dev     # the site at http://live.localhost:4000/og-patternlab-demo/, the workbench at http://pd.localhost:4000/
npm run audit   # static defects across every component
```

The component pages exist only after `npm run build`.

## Build and view it

```bash
npm run build     # pd build, then the workbench copied into site/workbench/
npm run preview   # http://localhost:4811/og-patternlab-demo/, served by Python's own server (no download)
```

`npm run preview` serves `site/` under the same path as on GitHub Pages.

## Ask it with an agent

`.mcp.json` starts Pattern Dump's MCP server, so an agent such as Claude Code can ask what a pattern takes, what
includes it and what a change reaches. Run `npm install` first; [MCP server](https://pattern-dump.design/reference/mcp/)
has the tools and the editor setup.

## What isn't from the 2016 demo

Each of these was needed for the site Pattern Dump builds, or for a link that pointed nowhere.

| Change | Why |
|---|---|
| Image alt texts for the five pictures in the about, contact and article text | The demo gives none; a site page refuses an image without one |
| A visually hidden `<h1>` on the home, login and dashboard pages | The demo's templates have no `<h1>`; a site page needs one |
| `id="search-form"` on the search form | The header's search toggle links to `#search-form`, which pointed at nothing |
| A "Components" link in the footer's navigation | The component pages are linked from the footer; the footer's text is as in 2016 |
| The image atoms write `{{pd-image}}`, the logos carry their size, image paths are `/assets/images/` | A site page needs a width and height on every image and raster images as WebP variants |
| `body > img { width: auto }` | A width attribute stopped an image directly in the demo's body (a flex column) from stretching as it did in 2016 |
| The navigation's links go to the workbench's pages | Pattern Lab's `link.` paths, which Pattern Dump doesn't resolve |
| The overlay's close button works | Pattern Dump loads scripts as modules, where the demo's undeclared loop variable is an error |
| The blog's list items carry their data from the enclosing data | Mustache found it there; Handlebars doesn't look (`compare/expand-data.mjs`) |

## Licence

The patterns, styles, scripts, data and images come from the kit, which is MIT licensed:
[LICENSE.pattern-lab-demo](LICENSE.pattern-lab-demo), "Copyright (c) 2013-14 Brad Frost, http://bradfrostweb.com & Dave Olsen, http://dmolsen.com". The photos are
the ones the kit ships on npm and GitHub and the live demo at demo.patternlab.io shows; they are redistributed here.
The kit gives no further credits for them.

## Folders

In `src/patterns/`, `layouts/` and `partials/` are the website's skin, private in the workbench. `compare/` holds the
scripts that converted and compared the demo, and their results; after adding or renaming a pattern, `npm run links`
writes the pattern links (`src/data/link.json`) for the workbench's path.
