#!/bin/bash
# scripts/check/build.sh <outDir> [preview|production]
# A build for checking only. It never touches the root index.html (./build.sh does), so several can run at the same time.
set -e
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"; OUT="$(mkdir -p "$1" && cd "$1" && pwd)"; KIND="${2:-preview}"
CONFIG=vite.config.preview.js; [ "$KIND" = production ] && CONFIG=vite.config.js
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
for f in src public node_modules package.json scripts; do ln -s "$ROOT/$f" "$TMP/$f"; done
cp "$ROOT/index.source.html" "$TMP/index.html"; cp "$ROOT/$CONFIG" "$TMP/$CONFIG"
cd "$TMP" && npx vite build --config "$CONFIG" --outDir "$OUT" --emptyOutDir --logLevel warn
cd "$ROOT" && node scripts/sim/make-sim-html.mjs "$OUT"
echo "built $KIND in $OUT"
