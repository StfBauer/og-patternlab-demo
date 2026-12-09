#!/bin/bash
# Builds a copy of this project as the live demo was in 2016, to tell Pattern Dump's differences from the kit's.
#
# The live demo (demo.patternlab.io) is the kit at commit b62ea98 (2016-07-12): its 62 templates, compiled CSS,
# logo and scaffolding CSS are byte-identical to that commit's (whitespace ignored for templates). This copy takes
# the migration as committed and swaps in what differs in 2016: the compiled CSS and logos as served
# (compare/live-2016/), the 6 older templates, with the same conversions the migration made, and the 2016 data,
# filled by the same compare/expand-data.mjs.
# Usage: compare/build-2016.sh <kit clone> <out-dir>      (writes <out-dir>, then builds it into <out-dir>/dist)
set -euo pipefail
KIT=$(cd "$1" && pwd); OUT=$2; HERE=$(cd "$(dirname "$0")/.." && pwd); L=$HERE/compare/live-2016
rm -rf "$OUT"; mkdir -p "$OUT"
# Through a file: piped, git archive can get SIGPIPE when tar stops before the padding, which pipefail fails on.
git -C "$HERE" archive -o "$OUT/.head.tar" HEAD
tar -xf "$OUT/.head.tar" -C "$OUT" && rm "$OUT/.head.tar"
ln -s "$HERE/node_modules" "$OUT/node_modules"
cd "$OUT"

# Styles and images as served in 2016.
rm -rf src/styles/scss
cp "$L/css/style.css" src/styles/style.scss
cp "$L/css/pattern-scaffolding.css" assets/css/
cp "$L/images/logo.svg" "$L/images/logo-footer.svg" assets/images/

# The 6 templates that changed after 2016, with the migration's conversions.
conv() { sed -E 's/\{\{>[[:space:]]*([a-z0-9-]+):([A-Za-z0-9_-]+)[[:space:]]*\}\}/{{> \1 styleModifier="\2" }}/g' "$1"; }
T=src/patterns
conv "$L/templates/00-atoms-00-global-00-brand-colors.mustache" > $T/00-atoms/00-global/00-brand-colors.hbs
rm $T/00-atoms/images/logo-reversed.hbs
mv $T/00-atoms/images/logo-reversed.md $T/00-atoms/images/logo-footer.md
conv "$L/templates/00-atoms-images-logo-footer.mustache" > $T/00-atoms/images/logo-footer.hbs
conv "$L/templates/00-atoms-text-inline-elements.mustache" > $T/00-atoms/text/inline-elements.hbs
conv "$L/templates/01-molecules-media-logo-footer-link.mustache" > $T/01-molecules/media/logo-footer-link.hbs
conv "$L/templates/01-molecules-navigation-pagination.mustache" > $T/01-molecules/navigation/pagination.hbs
conv "$L/templates/02-organisms-sections-section-media-list.mustache" \
  | sed -E 's/\{\{# ?sectionTitle ?\}\}/{{#if sectionTitle}}/; s/\{\{\/ ?sectionTitle ?\}\}/{{\/if}}/' \
  > $T/02-organisms/sections/section-media-list.hbs

# The 2016 data, filled as the migration's data is.
git -C "$KIT" show b62ea98:dist/_data/data.json > src/data/data.json
git -C "$KIT" show b62ea98:dist/_data/listitems.json > src/data/listitems.json
rm $T/04-pages/*.json
for f in $(git -C "$KIT" ls-tree --name-only b62ea98 dist/_patterns/04-pages/ | grep '\.json$'); do
  git -C "$KIT" show "b62ea98:$f" > "$T/04-pages/$(basename "$f")"
done
node compare/expand-data.mjs | tail -1
npx pd build 2>&1 | grep -E '^\[pd build\] [0-9]'
