# Legacy GitHub Pages release and rollback

GitHub Pages currently publishes the root of `main` at `https://santana-co.github.io/Travel-Log/`. That path gives HTML, JavaScript and CSS independently cached lifetimes. During local replay of its 600-second policy, the newly fetched HTML included the round-trip total while the older cached `app.js` left it blank. The production cutover remains gated until the GitHub Actions publishing source is explicitly selected.

## Reproduce the first cutover artifacts

Run from a checkout with full Git history:

```sh
output="$(mktemp -d)"
bash scripts/build-github-pages.sh "$output/pages"
```

The wrapper uses the existing release builder and two exact source revisions:

- Legacy GitHub Pages deployment `7489986142`, revision `1408f8f6b1ab817e8c4ab3945578ff3b2f65399c`.
- Reviewed KayWise frontend PR #27 head `78fad7a5affa1677b3fe02fea689daae5eeed0de`.

The builder refuses a checkout whose committed public frontend differs from the reviewed candidate or lacks either revision in its ancestry. Future releases require updating the reviewed source pin and carrying forward any fingerprinted assets still needed by older documents. Keep the original unversioned paths pinned to the legacy bytes.

Each directory contains four entry pages, seven byte-identical legacy JS/CSS aliases and the same ten fingerprinted JS/CSS files from both generations. HTML links are relative and resolve under `/Travel-Log/`. Release HTML uses the reviewed KayWise build. Rollback HTML restores the legacy Travel Log UI and references its own fingerprints. Both packages serve all fingerprints, so a browser using either generation of HTML can still load its assets after a switch.

The wrapper removes the Cloudflare-specific `_headers` file from these artifacts. GitHub Pages controls HTTP cache headers. The distinct URLs and fixed legacy aliases provide compatibility when documents and assets are cached independently. The workflow checks the SHA-256 of each sorted file manifest and checks every selected file against that manifest before the directory is handed to the Pages artifact action.

| Mode | Files | SHA-256 of file manifest |
|---|---:|---|
| `release` | 21 | `24c13f7c2a362e692f1be38fc369831f1b0f09ceec6aba8ceac651e8653f8b31` |
| `rollback` | 21 | `870c612a97aedc1b2fa448fdea92431f2ea89df32a72fd5c954367769dbc91ef` |

The manifest checksums cover the published tree by path and file content. GitHub's transport archive can add its own metadata.

## Local verification

Run the desktop and mobile browsers against the isolated loopback Pages fixture:

```sh
npm ci
npm run test:browser -- tests/browser/github-pages-release.spec.cjs
```

The test uses the exact legacy and candidate JavaScript/CSS/configuration bytes. It substitutes the external auth SDK with the repository's synthetic session and routes the request to an isolated local provider. With a warmed 600-second cache it exercises the unversioned failure, normal reload into the fingerprinted release, the round-trip editor, report and guide, multiple open tabs, and rollback with both asset generations kept available. The fixture rejects off-loopback traffic.

## Activation and merge order

This workflow is manual-only. Pull requests and ordinary pushes run App checks. They cannot invoke the Pages deployment workflow. Its build is guarded to the canonical repository and `main`, checks that the Pages source is already GitHub Actions, and requires an exact reviewed manifest checksum. The deployment job uses the existing `github-pages` environment. [GitHub Pages publishing sources](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

1. Obtain explicit approval for the Pages source switch, stack merges and manual legacy release. Record the current legacy deployment ID, source and public responses. Confirm there is no queued branch-based publish.
2. In **Santana-Co/Travel-Log → Settings → Pages → Build and deployment → Source**, select **GitHub Actions**. Skip the suggested workflow templates because this PR supplies the workflow. Check that `gh api repos/Santana-Co/Travel-Log/pages --jq .build_type` reports `workflow` and the previous public site remains available. If the switch changes availability, stop while `main` still contains the legacy revision and assess restoring the original setting.
3. With Actions source confirmed, merge PR #27 into `main` retaining its approved commit in history. Retarget the stacked pipeline PR to `main` and verify its pipeline-only diff and checks before merging. A merge while the old branch publishing source is active can publish mixed-cache-prone assets, so confirm the source before both merges.
4. From **Actions → Publish reviewed GitHub Pages artifact → Run workflow**, select `main`, `release` and the reviewed release manifest SHA-256 above. Wait for the `github-pages` deployment to succeed. Record the deployment ID and verify public and authenticated checks, including an ordinary reload of a previously opened browser tab, fingerprinted assets and legacy aliases under `/Travel-Log/`. Use an unsaved route. KayWise Cloudflare Pages is a separate release.

## Roll back the legacy site

If the approved new Pages release regresses, stop. Under the approved rollback scope, manually run the same workflow using `main`, mode `rollback`, and the rollback manifest SHA-256 above. Verify the legacy Travel Log UI and the exact alias and fingerprint contents on the public site. Confirm that an already-open KayWise document can still load its assets. Preserve both generations for subsequent releases.

Once the rebrand is on `main`, keep GitHub Actions as the Pages source during recovery. Choosing branch publication on the rebranded `main` would serve the unversioned candidate again. If Actions deployment or rollback requires an additional settings or repository change, confirm its authorization before proceeding.
