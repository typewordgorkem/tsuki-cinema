#!/bin/sh
# Builds the GitHub Pages site. Pages lets browsers cache files for ten
# minutes, so every recent commit keeps its own folder and the page points
# at the folder it was built with. A cached page never mixes two versions.
set -eu
out=${1:-_site}
keep=${KEEP:-8}
rm -rf "$out"
mkdir -p "$out/v"
head=$(git rev-parse --short=12 HEAD)
for sha in $(git rev-list -n "$keep" --abbrev-commit --abbrev=12 HEAD); do
  mkdir -p "$out/v/$sha"
  git archive "$sha" web vendor | tar -x -C "$out/v/$sha"
done
# Unversioned copies keep older cached pages and shared download links working.
git archive HEAD web vendor | tar -x -C "$out"
sed "s|<head>|<head>\n    <base href=\"v/$head/\" />|" index.html >"$out/index.html"
grep -q "<base href=\"v/$head/\"" "$out/index.html"
touch "$out/.nojekyll"
echo "Built $head with $(ls "$out/v" | wc -l) versions"
