#!/bin/sh
set -eu
out=${1:-_site}
head=$(git rev-parse --short=12 HEAD)
rm -rf "$out"
mkdir -p "$out/v/$head/web"
# Only preview dependencies belong on Pages.
for file in demo.mjs layout.mjs icons.mjs theme.js style.css i18n.mjs core.mjs chat.mjs emoji.mjs emote.mjs profile.mjs moon.svg day.svg harbor.svg harbor.webm tsuki-sync.zip; do
  cp "web/$file" "$out/v/$head/web/"
done
cp -R "$out/v/$head/web" "$out/"
sed -e "s|<head>|<head><base href=\"v/$head/\" /><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'self'; connect-src 'none'; style-src 'self' 'unsafe-inline'; frame-src 'none'\" />|" \
 -e 's/<html /<html data-tsuki="demo" /' -e '/peerjs.min.js/d' -e 's|web/app.mjs|web/demo.mjs|' index.html >"$out/index.html"
touch "$out/.nojekyll"
