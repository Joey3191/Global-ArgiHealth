#!/usr/bin/env bash
# Downloads the open-source (SIL OFL) fonts used by render.js into ./fonts
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p fonts/noto fonts/extra
UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36"

curl -sSL --retry 3 -o fonts/LXGWWenKai-Medium.ttf \
  "https://github.com/lxgw/LxgwWenKai/releases/latest/download/LXGWWenKai-Medium.ttf"

fetch_css () { # $1 = css2 query, $2 = target dir, $3 = css file name
  curl -sS -A "$UA" "https://fonts.googleapis.com/css2?$1" -o "$2/remote.css"
  grep -o 'https://fonts.gstatic.com[^)]*' "$2/remote.css" | sort -u | (cd "$2" && xargs -P 8 -n 1 curl -sS -O --retry 3)
  sed -E 's#https://fonts.gstatic.com/s/[a-z]+/v[0-9]+/##' "$2/remote.css" > "$2/$3"
}
fetch_css "family=Noto+Serif+SC:wght@600;900&display=block" fonts/noto noto.css
fetch_css "family=Noto+Serif+Tamil:wght@600&family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&display=block" fonts/extra extra.css
echo "fonts ready"
