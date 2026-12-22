# Cache-safe KayWise privacy notice release and rollback

GitHub Pages publishes at `https://santana-co.github.io/Travel-Log/` through the manual GitHub Actions workflow. Cloudflare Pages serves `kaywise.site` and `kaywise.com.au`. The following candidate is prepared locally; publication and SMTP activation require separate approval.

## Release acceptance criteria

- Both currently deployed file inventories reproduce exactly before building the candidate.
- Release and rollback retain every deployed legacy JS/CSS alias and fingerprint with identical bytes. All four entry pages remain available under their existing paths.
- The new privacy acknowledgement `2026-12-22-resend` opens its exact content-addressed notice even with an older canonical notice cached. Both notice URLs remain available under rollback.
- The previous KayWise notice and UI are restored in rollback; the previous acknowledgement may be requested again. Verify ordinary reloads, synthetic authenticated startup, unsaved routing and reports at both the root and `/Travel-Log/`.
- Neither host is published until the candidate is reviewed. Keep SMTP inactive until both production hosts serve the new notice and the approved acceptance checks pass.

## Reproduce the coordinated artifacts

```sh
output="$(mktemp -d)"
bash scripts/build-github-pages.sh "$output/github"
bash scripts/build-github-pages.sh "$output/cloudflare" --cloudflare
```

The pinned reviewed privacy source is `b27b87e7f526c8c27559bbe0626c68b8ea22bcf3`. The previous KayWise source is `78fad7a5affa1677b3fe02fea689daae5eeed0de`. The known deployment baselines are GitHub Pages `8453259077` and Cloudflare Pages `d6872437-29c9-4d5c-a01c-d035dec8aba3`. The original aliases are pinned separately for each host. The wrapper checks source ancestry, committed frontend equivalence and the exact previous manifest. It retains previous fingerprints and generates two fingerprinted notice pages (release and rollback), binding all index-page privacy links to the correct notice. Cloudflare receives cache headers for immutable references; GitHub Pages controls its own response headers.

| Host | Mode | Files | Manifest SHA-256 |
|---|---|---:|---|
| GitHub | previous | 21 | `24c13f7c2a362e692f1be38fc369831f1b0f09ceec6aba8ceac651e8653f8b31` |
| GitHub | release | 24 | `fa7430497d5872d57da18c64fa65b452f2d2a9a47540d4c8f523fd9ad7d743c9` |
| GitHub | rollback | 24 | `297a44b847a586ba58fd3a3c019cb981b6875b88678ba63b4d6c56a73a0e0b7a` |
| Cloudflare | previous | 19 | `7a5ec2cddc141194a61445ae2b1569c41ee8baa7382f433635cfe0c08bd06033` |
| Cloudflare | release | 22 | `125afbe5b87d4468f6f3db9d9ed1e4c90b01b08a03fdf83cab86eb64128fd68f` |
| Cloudflare | rollback | 22 | `e83dae7fce5f55192fd299b70c69df4a3c0ad445f1c12472ccfab7e544ffc695` |

Verify every file with `(cd "$output/github/release" && shasum -a 256 -c ../release.sha256)` and likewise for the other directories. The GitHub workflow validates the selected manifest and every file before uploading. Cloudflare Direct Upload requires the corresponding reviewed ZIP containing only the manifest's public files at its root.

Package Cloudflare with the established deterministic ZIP procedure (use new destination paths):

```sh
for mode in release rollback; do
  (
    cd "$output/cloudflare/$mode"
    find . -type f -exec chmod 0600 {} +
    TZ=UTC find . -type f -exec touch -t 200001010000 {} +
    LC_ALL=C find . -type f | LC_ALL=C sort | TZ=UTC zip -X -0 "$output/cloudflare/$mode-reviewed.zip" -@
  )
done
```

| Cloudflare ZIP | SHA-256 |
|---|---|
| Release | `50d51fc917b079d721de704a57a9bd524c3e81f7ad938b05a2a6f895bc1cc809` |
| Rollback | `3cb290bfce569608f183bff313edd3b225af095049fe4ddc1ee57792b3d3c53c` |

## Local verification

```sh
npm test
npm run test:browser -- tests/browser/github-pages-release.spec.cjs
npm run test:browser
```

**Local preparation PASS.** Artifact integrity and 48 unit/static tests passed. The operator reported all four targeted warm-cache and rollback Chromium tests passed in Mac Terminal against the reviewed candidate `f68741ebd98f152f907307142dcff741e73af2bb` (GitHub Pages and Cloudflare, desktop and mobile). Source publication, required CI and production release acceptance remain gated.

The local tests use real pinned source bytes, loopback-only fixtures and synthetic authenticated accounts. Validate desktop and mobile, old open tabs, cached legacy assets, the new privacy acknowledgement, ordinary reloads, unsaved round-trip routes, reports and rollback.

## Coordinated publication and recovery

1. Obtain approval for publishing the topic branch and merging the reviewed PR. Confirm GitHub Pages still uses Actions and the Cloudflare project remains Direct Upload. Verify required CI, the exact manifest hashes and both active production deployment IDs.
2. Obtain separate release and rollback approval. Stage the exact Cloudflare ZIP in an isolated preview, verify public files, headers and both notice URLs. Publish to Cloudflare and dispatch the manual workflow from `main` using `release` and the GitHub release manifest. Keep the interval between hosts short because different app versions request different acknowledgements against the shared profile.
3. Verify both custom domains and GitHub Pages with ordinary reloads, exact notice links, synthetic or explicitly authorized authenticated consent and unsaved routing. Verify legacy URLs and retained fingerprints. Do not activate SMTP until all acceptance gates pass.
4. If either host regresses, halt SMTP activation and return both hosts to the prior KayWise notice using the approved rollback artifacts. The rollback includes both new and previous fingerprinted notices and assets. For Cloudflare, upload the rollback bridge if necessary to preserve candidate URLs. For GitHub, dispatch `rollback` with the reviewed rollback manifest. Verify current and old open tabs and the appropriate notice review.

## Historical first-cutover evidence

The first release corrected mixed HTML/JavaScript cache behavior. Legacy GitHub Pages deployment `7489986142` used revision `1408f8f6b1ab817e8c4ab3945578ff3b2f65399c`; original Cloudflare aliases were from `d75e7387d5a0c0fc3aaa92f6f88219f319d3f2d4`. The historical first-cutover release and rollback manifests are `24c13f7c2a362e692f1be38fc369831f1b0f09ceec6aba8ceac651e8653f8b31` and `870c612a97aedc1b2fa448fdea92431f2ea89df32a72fd5c954367769dbc91ef`. The current wrapper deliberately targets the next privacy release and rollback to the previous KayWise UI.
