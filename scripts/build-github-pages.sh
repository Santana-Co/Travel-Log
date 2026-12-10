#!/usr/bin/env bash
set -euo pipefail

# The first Actions cutover must exactly match the approved frontend.
legacy_revision=1408f8f6b1ab817e8c4ab3945578ff3b2f65399c
release_revision=78fad7a5affa1677b3fe02fea689daae5eeed0de
files=(index.html ato-guide.html privacy.html report.html app.js config.js logic.js report.js theme.js styles.css report.css)

if [[ $# -ne 1 ]]; then
  printf 'Usage: bash scripts/build-github-pages.sh <new-output-directory>\n' >&2
  exit 2
fi

root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
for revision in "$legacy_revision" "$release_revision"; do
  git -C "$root" merge-base --is-ancestor "$revision" HEAD
done
if ! git -C "$root" diff --quiet "$release_revision" HEAD -- "${files[@]}"; then
  printf 'The checked-out frontend differs from the approved first release.\n' >&2
  exit 1
fi

mkdir -- "$1"
output="$(cd -- "$1" && pwd)"
scratch="$(mktemp -d)"
trap 'rm -rf -- "$scratch"' EXIT
mkdir "$scratch/legacy" "$scratch/source"

git -C "$root" archive "$legacy_revision" -- "${files[@]}" | tar -xf - -C "$scratch/legacy"
git -C "$root" archive "$release_revision" -- "${files[@]}" | tar -xf - -C "$scratch/source"

builder="$root/scripts/build-release.cjs"
legacy="$scratch/legacy"
node "$builder" --source "$legacy" "$scratch/legacy-versioned" "$legacy"
node "$builder" --source "$scratch/source" "$output/release" "$legacy" "$scratch/legacy-versioned"
node "$builder" --source "$legacy" "$output/rollback" "$legacy" "$output/release"

for mode in release rollback; do
  # GitHub Pages controls response headers. Publish only the static payload.
  rm "$output/$mode/_headers"
  (
    cd "$output/$mode"
    LC_ALL=C find . -type f | LC_ALL=C sort | while IFS= read -r file; do
      shasum -a 256 "$file"
    done
  ) > "$output/$mode.sha256"
  shasum -a 256 "$output/$mode.sha256"
done
