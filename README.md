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

`pd dev` serves the site's pages and the workbench, but not the component pages: only `pd build` writes them. A link
to `/og-patternlab-demo/components/` answers 404 in `pd dev`.

## Build and view it

```bash
npm run build     # pd build, then the workbench copied into site/workbench/
npm run preview   # http://localhost:4811/og-patternlab-demo/, served by Python's own server (no download)
```

`npm run preview` serves `site/` under the same path as on GitHub Pages, so a link that misses the path fails locally
too. `pd build` alone leaves `site/` without `workbench/`: the workbench is written to `dist/`, built for
`/og-patternlab-demo/workbench/`.

After adding or renaming a pattern, run `npm run links`: it writes the pattern links (`src/data/link.json`) for the
workbench's path.

## Ask it with an agent

Pattern Dump has an MCP server, so an agent such as Claude Code can ask about the patterns before it changes one: what
a pattern takes, what includes it, which pages show it, and what a change reaches. The server answers from the project
itself and only reads.

`.mcp.json` in this folder starts it:

```json
{
  "mcpServers": {
    "pattern-dump": {
      "command": "npx",
      "args": ["--no-install", "pd", "mcp"]
    }
  }
}
```

`--no-install` makes `npx` use the Pattern Dump of `npm install` and never download the unrelated npm package `pd`.
Run `npm install` first, then `claude` in this folder, and accept the server when Claude Code asks. Then ask, for
example:

- What uses the media block, and which pages show it?
- If I change the media block, what else do I need to check?
- What does the header take, and where is it used?

Cursor and VS Code don't read `.mcp.json`: copy the block into the editor's own MCP settings, `.cursor/mcp.json` for
Cursor, `.vscode/mcp.json` for VS Code, where the key is `servers`, not `mcpServers`.
[MCP server](https://pattern-dump.design/reference/mcp/) has every tool.

## What isn't from the 2016 demo

Each of these was needed for the site Pattern Dump builds, or for a link that pointed nowhere.

| Change | Where | Why |
|---|---|---|
| Image alt texts for the five pictures in the about, contact and article text | `compare/html-to-md.mjs` | The demo gives none; a site page refuses an image without one |
| A visually hidden `<h1>` on the home, login and dashboard pages | `src/patterns/layouts/{home,login,dashboard}` | The demo's templates have no `<h1>`; a site page needs one |
| `id="search-form"` on the search form | `src/patterns/01-molecules/forms/search.hbs` | The header's search toggle links to `#search-form`, which pointed at nothing |
| A "Components" link in the footer's navigation | the layouts (`pl-append`) | The component pages are linked from the footer; the footer's text is as in 2016 |
| The image atoms write `{{pd-image}}`, the logos carry their size, image paths are `/assets/images/` | `src/patterns/00-atoms/images/`, the data | A site page needs a width and height on every image and raster images as WebP variants |
| `body > img { width: auto }` | `src/styles/site/images.scss` | A width attribute stopped an image directly in the demo's body (a flex column) from stretching as it did in 2016 |
| The navigation's links go to the workbench's pages | `src/data/link.json`, the data | Pattern Lab's `link.` paths, which Pattern Dump doesn't resolve |
| The overlay's close button works | `src/scripts/overlay.ts` | Pattern Dump loads scripts as modules, where the demo's undeclared loop variable is an error |
| The blog's list items carry their data from the enclosing data | `src/data/`, the pages' JSON | Mustache found it there; Handlebars doesn't look (`compare/expand-data.mjs`) |

## Licence

The patterns, styles, scripts, data and images come from the kit, which is MIT licensed:
[LICENSE.pattern-lab-demo](LICENSE.pattern-lab-demo), "Copyright (c) 2013-14 Brad Frost, http://bradfrostweb.com & Dave Olsen, http://dmolsen.com". The photos are
the ones the kit ships on npm and GitHub and the live demo at demo.patternlab.io shows; they are redistributed here
as the kit distributes them, under its licence and notice. The kit gives no further credits for them.

## Folders

| Path | What |
|---|---|
| `src/patterns/` | The demo's patterns; `layouts/` and `partials/` are the website's skin (private in the workbench) |
| `src/styles/` | The demo's SCSS; `site/` holds the component pages' styles and the image rule |
| `src/data/` | The demo's global data, and `link.json` |
| `src/helpers/site.mjs` | The website's helpers: `pl-page`, `pl-site-links`, `pl-posts`, `pl-append`, `pl-object` |
| `pages/` | The website's pages and the blog |
| `compare/` | The scripts that converted and compared the demo, and their results |
