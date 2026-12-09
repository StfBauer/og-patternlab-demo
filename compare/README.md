# Comparing the migration with Pattern Lab

| Script | Compares |
|---|---|
| `markup-diff.mjs` | each component's rendered markup with the live demo's `markup-only.html` |
| `mustache-reference.mjs` | each component with the kit's own templates and data rendered by mustache.js, as Pattern Lab renders them |
| `build-2016.sh` | builds a copy as the live demo was in 2016 (kit commit b62ea98), to tell the kit's changes from Pattern Dump's |
| `shoot.mjs` | screenshots of a build's previews, taken as the baseline of the live demo was |
| `pixel-diff.sh` | two folders of screenshots, pixel by pixel, with a tolerance of 1/255 |
| `computed-styles.mjs` | the computed styles of html, body, h1–h3, ul and p on one pattern, live against a build |
| `expand-data.mjs` | not a comparison: writes into the data what Mustache looks up in the enclosing data(Handlebars, unlike Mustache, doesn't look a name up in the enclosing data) |

`results/` holds the pixel comparisons against the baseline (`../pd-baselines/pl-demo-original`).
