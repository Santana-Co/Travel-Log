#!/usr/bin/env bash
set -euo pipefail

# Build from immutable, reviewed frontend revisions. The original unversioned
# aliases differ by host, so carry forward each host's exact deployed bytes.
previous_revision=78fad7a5affa1677b3fe02fea689daae5eeed0de
release_revision=b27b87e7f526c8c27559bbe0626c68b8ea22bcf3
files=(index.html ato-guide.html privacy.html report.html app.js config.js logic.js report.js theme.js styles.css report.css)

if [[ $# -lt 1 || $# -gt 2 || ( $# -eq 2 && "$2" != "--cloudflare" ) ]]; then
  printf 'Usage: bash scripts/build-github-pages.sh <new-output-directory> [--cloudflare]\n' >&2
  exit 2
fi
platform=github
legacy_revision=1408f8f6b1ab817e8c4ab3945578ff3b2f65399c
previous_manifest=24c13f7c2a362e692f1be38fc369831f1b0f09ceec6aba8ceac651e8653f8b31
if [[ $# -eq 2 ]]; then
  platform=cloudflare
  legacy_revision=d75e7387d5a0c0fc3aaa92f6f88219f319d3f2d4
  previous_manifest=7a5ec2cddc141194a61445ae2b1569c41ee8baa7382f433635cfe0c08bd06033
fi

root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
for revision in "$legacy_revision" "$previous_revision" "$release_revision"; do
  git -C "$root" merge-base --is-ancestor "$revision" HEAD
done
if ! git -C "$root" diff --quiet "$release_revision" HEAD -- "${files[@]}"; then
  printf 'The checked-out frontend differs from the reviewed privacy release.\n' >&2
  exit 1
fi

mkdir -- "$1"
output="$(cd -- "$1" && pwd)"
scratch="$(mktemp -d)"
trap 'rm -rf -- "$scratch"' EXIT
mkdir "$scratch/legacy" "$scratch/previous" "$scratch/source"

git -C "$root" archive "$legacy_revision" -- "${files[@]}" | tar -xf - -C "$scratch/legacy"
git -C "$root" archive "$previous_revision" -- "${files[@]}" | tar -xf - -C "$scratch/previous"
git -C "$root" archive "$release_revision" -- "${files[@]}" | tar -xf - -C "$scratch/source"

builder="$root/scripts/build-release.cjs"
legacy="$scratch/legacy"
if [[ "$platform" == github ]]; then
  node "$builder" --source "$legacy" "$scratch/legacy-versioned" "$legacy"
  node "$builder" --source "$scratch/previous" "$output/previous" "$legacy" "$scratch/legacy-versioned"
else
  node "$builder" --source "$scratch/previous" "$output/previous" "$legacy"
fi
node "$builder" --source "$scratch/source" "$output/release" "$legacy" "$output/previous"
node "$builder" --source "$scratch/previous" "$output/rollback" "$legacy" "$output/release"

# Bind consent to the exact rendered notice, including after rollback. The
# canonical privacy.html remains available for older documents and bookmarks.
node - "$output" <<'NODE'
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const output = process.argv[2];
const notices = new Map();
for (const mode of ["release", "rollback"]) {
  const directory = path.join(output, mode);
  const bytes = fs.readFileSync(path.join(directory, "privacy.html"));
  const name = `privacy.${crypto.createHash("sha256").update(bytes).digest("hex")}.html`;
  notices.set(name, bytes);
  const index = path.join(directory, "index.html");
  const html = fs.readFileSync(index, "utf8");
  if (!html.includes('href="privacy.html"')) throw new Error("Expected privacy notice links");
  fs.writeFileSync(index, html.replaceAll('href="privacy.html"', `href="${name}"`));
}
for (const mode of ["release", "rollback"]) {
  const directory = path.join(output, mode);
  for (const [name, bytes] of notices) {
    fs.writeFileSync(path.join(directory, name), bytes);
    for (const route of [name, name.slice(0, -5)]) {
      fs.appendFileSync(path.join(directory, "_headers"), `\n/${route}\n  Cache-Control: public, max-age=31536000, immutable\n`);
    }
  }
}
NODE

for mode in previous release rollback; do
  # GitHub Pages controls response headers; keep _headers on Cloudflare only.
  if [[ "$platform" == github ]]; then
    rm "$output/$mode/_headers"
  fi
  (
    cd "$output/$mode"
    LC_ALL=C find . -type f | LC_ALL=C sort | while IFS= read -r file; do
      shasum -a 256 "$file"
    done
  ) > "$output/$mode.sha256"
  shasum -a 256 "$output/$mode.sha256"
done
printf '%s  %s\n' "$previous_manifest" "$output/previous.sha256" | shasum -a 256 -c
