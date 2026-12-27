#!/bin/bash
# Builds production and /preview/ from the committed source and lays both out in the repo root, staged and ready to commit.
# It never commits and never pushes; if anything is wrong it puts the built files back as they were. Runbook: docs/plans/release-28-dec.md
#   scripts/release/prod.sh          switches → builds → copies → checks → stages
#   scripts/release/prod.sh check    only the switches, and that the source is committed
#   scripts/release/prod.sh undo     puts the built files back as committed (touches nothing else)
#   scripts/release/prod.sh live     after the push: waits until the website serves the committed build
#   scripts/release/prod.sh back X   rollback: production's built files as they were in commit X, staged; /preview/ and the source stay
set -euo pipefail
cd "$(dirname "$0")/../.."
SITE=https://pmoriphah.github.io BASE=/riphah-pmo-portal/
die() { echo "STOP: $*" >&2; exit 1; }
bundle() { grep -oE '/riphah-pmo-portal/(preview/)?assets/index-[A-Za-z0-9_-]+\.js' "$1" | head -1 || true; }   # the main file a page names
BUILT="assets preview index.html simulation.html $(git ls-files public | cut -d/ -f2 | sort -u | tr '\n' ' ')"   # what a release writes
undo() { git reset -q; git ls-files -z -- $BUILT | xargs -0 git checkout -q --; git clean -fdq -- $BUILT; }
ready() {   # undo clears the built folders, so nothing of anyone's may be waiting there
  git diff --cached --quiet || die "something is already staged; commit or unstage it first"
  [ -z "$(git status --porcelain -- $BUILT)" ] || die "the built folders hold files that are not committed:"$'\n'"$(git status --short -- $BUILT | head -5)"
}
files_of() {   # every page file a build can ask for, starting from its main file
  local have="" next="$1"
  while [ -n "$next" ]; do
    have="$have $next"
    next=$(cd assets && grep -ohE '[A-Za-z0-9_.-]+\.(js|css)' $next | sort -u | while read -r f; do if [ -f "$f" ] && [[ "$have " != *" $f "* ]]; then echo "$f"; fi; done | tr '\n' ' ')
  done
  echo "$have "
}

# The switches this release goes out with: on, off, or preview (= on /preview/ only). Change a line only when the PMO decides otherwise.
WANT="src/backendCheck.js KNOWN_OUTAGE off
src/sapFlags.js SAP_ON on
src/allProjects/flags.js ALL_PROJECTS_ON preview
src/pauseFlags.js TOURS_ON off|preview
src/pauseFlags.js SIMULATION_ON off|preview
supabase/functions/send-welcome-email/email.ts TOURS_ON off
src/themeBoot.js THEMES_ON on
src/aiFlags.js AI_ON on
src/workspace.js WORKSPACE_ON on
src/googleAuth.js GOOGLE_SIGNIN on
src/Captcha.jsx PROD_ON on
src/App.jsx R2_UPLOADS on"

case "${1:-}" in
  "" | check) ;;
  undo) undo; echo "The built files are back as committed ($(basename "$(bundle index.html)"))."; exit 0 ;;
  live)
    for p in index.html simulation.html preview/index.html preview/simulation.html; do
      want=$(bundle "$p"); [ -n "$want" ] || die "$p names no main file"
      for i in $(seq 40); do
        got=$(curl -fsS "$SITE$BASE$p?t=$(date +%s)" | bundle /dev/stdin || true); [ "$got" = "$want" ] && break
        [ "$i" -lt 40 ] || die "$p still names ${got:-nothing} after 10 minutes, expected $want"; sleep 15
      done
      curl -fsS -o /dev/null "$SITE$want" || die "$want is not on the website"
      echo "live: $p → $(basename "$want")"
    done; exit 0 ;;
  back)   # nothing newer is removed: a device keeps a page for up to ten minutes and still asks for the files that page names
    git cat-file -e "${2:-none}^{commit}" 2>/dev/null || die "back to which commit? See the runbook, step 5"
    ready; from=$(basename "$(bundle index.html)"); git ls-tree -z --name-only "$2" -- ${BUILT/preview /} | xargs -0 git checkout -q "$2" --
    for p in index.html simulation.html; do f=$(bundle $p); [[ "$f" == ${BASE}assets/* && -f "${f#"$BASE"}" ]] || { undo; die "commit $2 has no complete production build"; }; done
    echo "Production $from → $(basename "$(bundle index.html)"), as in $(git log -1 --format='%h (%ad)' --date=short "$2"): $(git diff --cached --name-only | wc -l) files staged."
    echo "Next: commit it and go live as in the runbook, steps 5 and 2d. To take it back before committing: scripts/release/prod.sh undo"; exit 0 ;;
  *) die "unknown option $1" ;;
esac

# 1. Source committed, switches as decided.
dirty=$(git status --porcelain -- src public index.source.html package.json package-lock.json vite.config.js vite.config.preview.js build.sh scripts/sim)
[ -z "$dirty" ] || die "the source is not committed:"$'\n'"$dirty"
echo "Source: $(git log -1 --format='%h %s') ($(git branch --show-current))"; wrong=""
while read -r file name want; do
  v=$(grep -E "^(export )?const $name *=" "$file" 2>/dev/null | head -1 | sed -E 's/^[^=]*= *//; s/;.*$//' || true)
  [ "$v" != PREVIEW ] || v=$(grep -E '^const PREVIEW *=' "$file" | tr -d '\\')   # a file may name the test once and use it twice
  case "$v" in true) is=on ;; false) is=off ;; *"/preview/"*) is=preview ;; "") is=missing ;; *) is="'$v'" ;; esac
  note=""; [[ "|$want|" == *"|$is|"* ]] || { note="  ← this release expects ${want/|/ or }"; wrong="$wrong $name"; }
  printf '  %-16s %-8s %s%s\n' "$name" "$is" "$file" "$note"
done <<< "$WANT"
[ -z "$wrong" ] || die "check these switches:$wrong"
[ "${1:-}" != check ] || exit 0
ready

# 2. Build. ./build.sh puts the source page on the root index.html, so a failed run must put the built one back.
trap '[ $? = 0 ] || { undo; echo "Nothing was changed: the built files are back as committed." >&2; }' EXIT
old=$(basename "$(bundle index.html)") oldPreview=$(basename "$(bundle preview/index.html)") keep=$(files_of "$(basename "$(bundle index.html)")")
rm -rf dist dist-preview
echo "Building production…"; ./build.sh --logLevel error
echo "Building /preview/…"; ./build.sh --config vite.config.preview.js --logLevel error
prod=$(bundle dist/index.html) prev=$(bundle dist-preview/index.html)
[[ "$prod" == ${BASE}assets/* && -f "dist/${prod#"$BASE"}" ]] || die "dist/ is not a production build (${prod:-no main file})"
[[ "$prev" == ${BASE}preview/assets/* && -f "dist-preview/${prev#"${BASE}preview/"}" ]] || die "dist-preview/ is not a preview build (${prev:-no main file})"
has() { compgen -G "dist/assets/$1-*.js" > /dev/null; }   # a page that is switched off is not in the build at all
has SapCheck || die "production was built without SAP Check"
if has AllProjects && grep -q "ALL_PROJECTS_ON preview" <<< "$WANT"; then die "production was built with All Projects"; fi

# 3. Copy, production last: its index.html is the one that must stay at the root. The page files of the build that is live now stay
#    until the next release: a portal that is already open still asks for them, and without them it turns white.
for f in assets/*.js assets/*.css; do [[ "$keep" == *" ${f#assets/} "* ]] || rm -f "$f"; done
rm -f preview/assets/*.js preview/assets/*.css
cp -r dist-preview/. preview/
cp -r dist/. .

# 4. Withdrawn theme files and pictures: a copy never deletes, so what the builds no longer have is removed here.
gone=$( { git ls-files themes assets | grep -vE '^assets/.*\.(js|css)$' | while read -r f; do [ -f "dist/$f" ] || echo "$f"; done
          git ls-files preview/themes preview/assets | grep -vE '\.(js|css)$' | while read -r f; do [ -f "dist-preview/${f#preview/}" ] || echo "$f"; done; } || true)
[ -z "$gone" ] || xargs git rm -q -- <<< "$gone"

# 5. The repo root holds exactly what was built, and each page names its own build.
same() { (cd "$1" && find . -type f) | while read -r f; do cmp -s "$1/$f" "$2/$f" || { echo "$2/$f is not the built $1/$f"; exit 1; }; done; }
same dist . || die "the copy of production is not complete"
same dist-preview preview || die "the copy of /preview/ is not complete"
for p in index.html simulation.html; do
  [ "$(bundle $p)" = "$prod" ] || die "$p does not name the production build"
  [ "$(bundle preview/$p)" = "$prev" ] || die "preview/$p does not name the preview build"
  if grep -q '/src/main' $p preview/$p; then die "$p is the source page"; fi
done
for f in $(grep -ohE '(src|href)="/riphah-pmo-portal/[^"?#]+' index.html preview/index.html | sed -E 's#^[a-z]+="/riphah-pmo-portal/##'); do [ -f "$f" ] || die "a page asks for $f, which is not there"; done

# 6. Stage the built files only.
git add -A -- assets preview/assets
(cd dist && find . -type f -print0) | xargs -0 git add --
(cd dist-preview && find . -type f -print0) | (cd preview && xargs -0 git add --)
kb() { echo "$(( $(gzip -9 -c "$1" | wc -c) / 1024 )) KB"; }
cat <<END

Ready to commit: $(git diff --cached --name-only | wc -l) built files staged, $(wc -w <<< "$gone") withdrawn theme files and pictures removed,
$(wc -w <<< "$keep") page files of the live build kept for portals that are open now.
  production  $old → $(basename "$prod") ($(kb "dist/${prod#"$BASE"}"))
  /preview/   $oldPreview → $(basename "$prev") ($(kb "dist-preview/${prev#"${BASE}preview/"}"))
Next: commit and go live, docs/plans/release-28-dec.md, steps 2c and 2d. To take it back before committing: scripts/release/prod.sh undo
END
