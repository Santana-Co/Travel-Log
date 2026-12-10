# KayWise deployment approval plan

Prepared 10 November 2026. The release candidate changes the app name and download filenames. The operator owns `kaywise.site`. Production accounts, trip IDs, schema 6, Auth handlers and data formats use the existing backend. Task #17 external email verification is paused. All service changes below require separate approval.

## Task #22A — Local source-control reconciliation

**Local reconciliation PASS. Phase 4 PARTIAL.** The active KayWise Pages deployment is `d6872437-29c9-4d5c-a01c-d035dec8aba3`. The active production Worker has 100% of traffic on `6f76da3f-654f-4d3f-8316-2e17c6d63eb6`. The remaining release acceptance is the authenticated warm-cache test in the original Mac Chrome session. No deployment or rollback was triggered in Task #22A.

### Reproduction and tests

Build commit `c4b995d377f7c7b165ae6c4b95e374bc093ab5fb` adds the release builder, npm command and artifact and browser regression tests. It retains rebrand `d75e7387d5a0c0fc3aaa92f6f88219f319d3f2d4` and round-trip editor `71e1dabfdb7bf254273c329f2620c4338832d9fb` as the two immutable archive inputs. A clean checkout reproduced the candidate SHA-256 `2295d5e09fd7ef0b2b4414ffae956264e5053f2d94a81ef437a95ed06e43aace` and rollback bridge SHA-256 `aac5485184087c376680365304f80d4d6a0ca870c6a4e1f04cb6dddfc0d09ded`. The first comparison found identical file names, order and contents. The ZIP attributes differed because files defaulted to mode `0644`. Normalizing to the original `0600` made both archives byte-identical. The retained approved ZIPs were kept intact.

Frontend checks passed locally (46 unit/static, 20 Chromium, 44 disposable PostgreSQL migration/RLS assertions, syntax and diff checks). Worker checks passed locally (17 tests, syntax and diff checks). Live Supabase integration tests were outside this local verification. No application services were contacted by the tests.

### Proposed local PRs

| Repository | Base | Head | Proposed title | Scope |
|---|---|---|---|---|
| Santana-Co/Travel-Log | `main` at `1408f8f6b1ab817e8c4ab3945578ff3b2f65399c` | `codex/kaywise-release-reconciliation` | chore: reconcile KayWise frontend release source | Reviewed rebrand and round-trip preview, cache-safe packaging, local regression tests and release documentation |
| Santana-Co/travel-log-distance-api | `main` at `77673b9b66f3bbc1dfd23bfffbfc59bd21cb0b37` | `codex/kaywise-origin-allowlist` at `78e3f788d92d054254bde7f14af8b8d4c540f7c7` | fix: allow KayWise distance API origin | Exact `https://kaywise.site` allow-list entry and focused origin, preflight, authentication and routing regressions |

The frontend worktree uses separate build/test and release-documentation commits. Both original checkouts and unrelated changes are preserved. The frontend branch excludes the VentraIP zone export, generated archives, build outputs and unrelated handover edits. The Worker branch retains the deployed patch as its sole commit beyond main.

### Publishing safeguards verified in Task #22A

| Service | Live configuration | Implication |
|---|---|---|
| GitHub Pages | Publishes from `main` at the repository root | A frontend topic push does not publish the live legacy site. A merge to `main` can publish the reviewed branding and editor changes there. |
| Cloudflare Pages `kaywise` | Direct Upload with no Git repository connected | A Git push or merge does not deploy KayWise Pages. |
| Cloudflare Pages `travel-log-staging` | Connected to Travel-Log. Automatic production builds on `codex/staging-environment`, previews on all non-production branches | A reconciliation topic push or a push to `main` can build a staging Pages preview. |
| Production distance Worker | Git-connected. Production `main` runs `npx wrangler deploy`. Non-production builds enabled with `npx wrangler versions upload`. | A topic push can upload a preview Worker version. A merge to `main` can deploy production. |
| Staging distance Worker | Same Git repository. Production branch is `codex/staging-environment` with `npx wrangler deploy --env staging`. Non-production builds are enabled with `npx wrangler versions upload`. | A reconciliation topic push or a push to `main` can also trigger this build. Confirm its version-upload target or obtain approval for a safer trigger configuration before pushing. |

Review frontend App checks (unit/static, disposable PostgreSQL and browser) and CodeQL, Worker App checks and the applicable Cloudflare previews. GitHub Actions are configured for PRs and main pushes, with scheduled CodeQL on the frontend. The frontend main rules API returned no branch rules and the protection endpoint reported main unprotected. The private Worker repository returned HTTP 403 for both protection endpoints. Worker-required checks therefore could not be independently confirmed. Local evidence is separate from future PR status.

### Publication and rollback

Get separate approval to push only the two named topic branches and open the two PRs, including any authorized Cloudflare builds and version uploads. Verify the staging Worker preview target before pushing that branch. Any CI/CD configuration change, merge or production rollout needs separate approval. Treat a frontend merge as a potential GitHub Pages release. GitHub Pages serves the repository root with the original asset URLs, so the fingerprinted Direct Upload packager does not protect that rollout. Treat a Worker merge as a potential automatic production redeploy, and verify production/staging destination and runtime settings before seeking merge approval.

The existing KayWise rollback is Pages deployment `c231e056-dac7-48b3-9a56-160780bed652`. The reviewed bridge can support cached candidate asset references where authorized. The known prior Worker rollback version is `d9ecd797-dd23-4c15-8f7c-856f598d9ece`, which predates the KayWise origin. If a future automatic deployment regresses, capture the affected environment and prefer recovery to the proven active version where available. A GitHub Pages rollback would be a separately authorized legacy release.

## Task #21B — Windows acceptance and Task #22 preparation

**Phase 4 PARTIAL.** Production deployment and static verification, production cache headers, and warm-cache application startup on the Mac passed in Task #21A. The operator subsequently reported all 13 manual functional checks below passed on Windows. These are **USER-VERIFIED PASS** results. Authenticated warm-cache acceptance in the original Mac Chrome session remains **PENDING**. No rollback was needed. The production release remains `d6872437-29c9-4d5c-a01c-d035dec8aba3`, with approved candidate ZIP SHA-256 `2295d5e09fd7ef0b2b4414ffae956264e5053f2d94a81ef437a95ed06e43aace`.

### Windows functional acceptance

KayWise — **USER-VERIFIED PASS**

1. Signed in successfully.
2. Existing profile and trips loaded.
3. Live route calculation succeeded.
4. Selecting Round Trip doubled the recorded total.
5. Deselecting Round Trip restored the one-way total.
6. Recalculation with an intermediate stop succeeded.
7. Cancelled the trip editor without saving.
8. Opened the printable report.
9. Logout persisted after refresh.

Legacy GitHub Pages — **USER-VERIFIED PASS**

10. Signed in successfully.
11. Calculated a live route.
12. Received a successful distance response.
13. Cancelled the trip editor without saving.

### Remaining Mac acceptance

1. Use the original returning Mac Chrome profile and tab. Sign in privately with the existing account. Keep the cache enabled and intact, and use ordinary navigation and refresh.
2. Confirm the deployed editor HTML loads its matching fingerprinted scripts and stylesheet, and the existing profile and trips load. Check for missing assets and unexpected console errors.
3. In an unsaved editor, run a live route between public locations. Compare the displayed one-way and recorded totals. A 79.4 km outbound result must show 158.8 km with Round Trip selected. If the provider returns another distance, verify exactly twice that result at display precision. Deselect Round Trip and verify the original total. Add a public intermediate stop and recalculate. Check unsaved manual entry and valid odometer precedence if available in the active form modes, then cancel.
4. Open the existing printable report. Sign out and refresh to verify session termination. Keep all production records as they were. The separate legacy GitHub Pages check has already passed on Windows.

Close Phase 4 and TL-DEBT-028/029 only after this authenticated returning-session check passes. The [technical debt register](../engineering/TECHNICAL_DEBT.md) records the Windows functional evidence while the Mac gate remains open.

## Task #21A — Cache-safe release deployed, authenticated acceptance pending (4 December 2026 AEST)

**Production PARTIAL. Phase 4 PARTIAL.** The local candidate and rollback bridge matched the operator-approved ZIP checksums `2295d5e09fd7ef0b2b4414ffae956264e5053f2d94a81ef437a95ed06e43aace` and `aac5485184087c376680365304f80d4d6a0ca870c6a4e1f04cb6dddfc0d09ded`. Wrangler uploaded the extracted candidate bytes. No artifact was rebuilt or modified. The candidate frontend exactly matches source `71e1dabfdb7bf254273c329f2620c4338832d9fb` after reversing the HTML URL rewrites. Old aliases match `d75e7387d5a0c0fc3aaa92f6f88219f319d3f2d4`. File inventory, hash names, production browser config and HTML including CSP/SRI were verified. The archives exclude tests, release tooling, development data and unrelated local edits. Task #22A subsequently committed the release tooling and reproduced both archives.

The [isolated preview](https://cec38119.kaywise.pages.dev/) deployment `cec38119-d574-4261-aa1a-bdfe8a4c78ef` passed file, MIME type, HTTPS, header and anonymous startup checks. All 18 served files and three clean aliases matched the archive. The preview exposed a noindex header and produced zero observed console errors on startup. Task #21 loopback fixtures exercised the exact release logic, round trip and warm cache in Chrome. Preview did not use a production login or routing exception.

The [production deployment](https://d6872437.kaywise.pages.dev/) `d6872437-29c9-4d5c-a01c-d035dec8aba3` became canonical at 07:29:48 AEST on 4 December 2026 (21:29:48 UTC on 3 December). Both production hostnames served all 18 expected assets and three clean aliases over trusted HTTPS. The existing apex privacy email transformation was normalized for byte comparison.

| Host | HTML | Fingerprinted JS and CSS | Byte-identical legacy aliases |
|---|---|---|---|
| kaywise.site | `no-cache` | `public, max-age=31536000, immutable` | `max-age=14400` |
| kaywise.pages.dev | `no-cache` | `public, max-age=31536000, immutable` | `no-cache` |

The custom hostname still sets a four-hour lifetime for the original asset URLs. Those paths intentionally serve the prior release bytes, and the new documents reference the fingerprinted assets. Returning Chrome loaded the prior release and its unversioned asset references before promotion. Ordinary navigation via the privacy notice and an ordinary refresh then loaded the new editor HTML, fingerprinted app and stylesheet and the remaining matching script resources. The app initialized its live build label and showed no observed console errors. The cache was left intact.

At the end of Task #21A, the returning session was signed out. Live profile/trip reads, route calculation, doubled preview, stops, manual distance, odometer, reporting and logout verification were still pending. Task #21 fixture evidence covers those calculation paths, including 79.4 → 158.8 km, but does not stand in for live acceptance. The independent GitHub Pages check also awaited private sign-in. No application records were written. Rollback was not triggered by the completed checks. Cloudflare confirmed prior deployment `c231e056-dac7-48b3-9a56-160780bed652` is retained as the standard rollback target. The verified bridge is authorised only if that rollback proves insufficient for cached candidate references.

**Authenticated follow-up.** The operator reported signing in on both hosts. The connected Chrome session showed Sign in on both KayWise tabs and on GitHub Pages. An ordinary reload did not recover either session. The warmed KayWise tab still loaded the deployed fingerprinted script. No authenticated route was started, so that browser attempt did not verify the live editor or independent GitHub routing. No rollback was indicated by the session blocker.

The [Task #21B handover](#task-21b--windows-acceptance-and-task-22-preparation) records subsequent Windows acceptance and the remaining Mac check.

## Task #21 — Cache-safe frontend release candidate (4 December 2026 AEST)

**Verified locally. Phase 4 remains PARTIAL.** Production stays at Pages deployment `c231e056-dac7-48b3-9a56-160780bed652`. The round-trip UI comes from commit `71e1dabfdb7bf254273c329f2620c4338832d9fb`. The release builder changes only how that frontend is packaged.

### Cause and cache contract

The custom hostname revalidated HTML with `max-age=0` but served unversioned `/app.js` with `max-age=14400`. Chrome reused the old script as fresh beside new HTML in Task #20E. Read-only checks reconfirmed this on both hostnames: `kaywise.pages.dev` revalidated both HTML and the script, while `kaywise.site` still advertised a four-hour script lifetime. The application has no service worker or imported modules. The HTML loads classic scripts in order, including the pinned Supabase SDK with SRI, and the stylesheets do not import other assets.

The [release builder](../../scripts/build-release.cjs) writes SHA-256 filenames under `assets/` for all seven local scripts and styles, including the production config. It rewrites references in the app, guide, privacy and report HTML. Identical bytes retain the same URL. HTML script order, external SDK pin and integrity, CSP and backend configuration are preserved. The generated `_headers` requests `no-cache` for each entry point, its extensionless path and the unversioned asset aliases. The fingerprinted paths receive `public, max-age=31536000, immutable`. Verify effective headers on the preview, then on both live hostnames, because custom-domain cache settings may change them. [Cloudflare Pages header rules](https://developers.cloudflare.com/pages/configuration/headers/)

Serve the exact last unversioned release's scripts and styles at their original URLs through the transition. Never repoint a legacy URL or reuse a fingerprint for changed bytes. For subsequent releases, supply the active release directory as a retention input. The builder validates each retained hash and carries those assets into the next artifact. Keep at least the active and rollback generations. When pruning, consider old documents and in-flight requests. An open tab keeps its loaded code until normal navigation or reload, so avoid forcing reloads that discard unsaved work.

### Repeatable packaging and verification

Export the existing eleven public files, without local edits, to separate source and legacy directories. The legacy source is `d75e7387d5a0c0fc3aaa92f6f88219f319d3f2d4` and the candidate frontend source is `71e1dabfdb7bf254273c329f2620c4338832d9fb`. Run from a clean checkout at builder commit `c4b995d377f7c7b165ae6c4b95e374bc093ab5fb` with Node.js 24.19.0 and Info-ZIP 3.0. Use new directories for the outputs.

```sh
release_dir="$(mktemp -d)"
mkdir "$release_dir/source" "$release_dir/legacy"
git archive 71e1dabfdb7bf254273c329f2620c4338832d9fb -- \
  index.html ato-guide.html privacy.html report.html app.js config.js \
  logic.js report.js theme.js styles.css report.css | tar -xf - -C "$release_dir/source"
git archive d75e7387d5a0c0fc3aaa92f6f88219f319d3f2d4 -- \
  index.html ato-guide.html privacy.html report.html app.js config.js \
  logic.js report.js theme.js styles.css report.css | tar -xf - -C "$release_dir/legacy"
npm run build:release -- --source "$release_dir/source" "$release_dir/candidate" "$release_dir/legacy"
npm run build:release -- --source "$release_dir/legacy" "$release_dir/rollback" "$release_dir/legacy" "$release_dir/candidate"
```

Deploy with Wrangler Direct Upload from the reviewed directory or use its ZIP in the Pages dashboard. To reproduce the review ZIP, run from each output directory. Set the stored file mode to `0600` with `find . -type f -exec chmod 0600 {} +`, then set file timestamps with `TZ=UTC find . -type f -exec touch -t 200001010000 {} +`. Pipe the sorted relative file list (`LC_ALL=C find . -type f | LC_ALL=C sort`) into `TZ=UTC zip -X -0 <absolute-path-for-new-zip> -@`. Verify both hashes below. The `0600` mode makes the ZIP independent of the shell umask. The clean-checkout rebuild matched both approved ZIPs byte-for-byte. The ZIPs are local artifacts and are excluded from Git.

| Artifact | Files | SHA-256 |
|---|---:|---|
| Candidate | 19 | `2295d5e09fd7ef0b2b4414ffae956264e5053f2d94a81ef437a95ed06e43aace` |
| Rollback bridge with prior UI and candidate hashes | 21 | `aac5485184087c376680365304f80d4d6a0ca870c6a4e1f04cb6dddfc0d09ded` |

Local gates passed: 46 unit/static checks and syntax, 20 Chromium tests, and 44 disposable PostgreSQL assertions. The two new Chromium cases run desktop and mobile with the HTTP cache enabled. They reproduced the original blank total under unversioned URLs, then verified ordinary navigation and reload, returning sessions, previously open tabs, valid CSS and 158.8 km after checking Round Trip for a 79.4 km route. Native rollback restored the prior app with candidate assets cached, and the rollback bridge served both generations. No observed missing assets or console errors. Both cases were also rerun using the exact prior frontend source with a local SDK and route fixture. Existing round-trip tests still cover stops, manual entry, odometer precedence, guard against doubling twice, and reconcile cards, dashboard, CSV and print.

**Approval and release gate.** Approve the exact candidate checksum for an isolated preview and only then the existing `kaywise` Pages production project, subject to the preview checks. Inspect every entry HTML and reference, compare hashes and MIME types, and verify the generated cache headers and unchanged config. Prime a returning browser on the prior release. After the approved upload, use regular navigation and reload on both hostnames to verify matching assets. On the authorised KayWise origin, verify an unsaved real route, checkbox toggling, profile/trips and report rendering. Keep the existing production deployment ID recorded. If a regression appears, restore `c231e056-dac7-48b3-9a56-160780bed652` and confirm the prior asset and browser flows. If in-flight candidate documents need their hashed URLs after rollback, the separately reviewable rollback bridge serves the previous UI and both asset generations. Include authority for that specific fallback upload in the release approval if desired. No live deployment was attempted for Task #21. The later Task #21B Windows check verified authenticated legacy GitHub Pages routing independently of publication.

## Task #20E — Frontend deployed and rolled back (3 December 2026 AEST)

**Production release FAIL. Phase 4 PARTIAL.** Local commit `71e1dabfdb7bf254273c329f2620c4338832d9fb` contains only the approved editor changes and browser spec. The established 11-file archive has SHA-256 `961e70470e825f3accb9502da997f7151b8389c0389dfaa9044923414b112b61`. Only `app.js`, `index.html` and `styles.css` differ from the prior deployment. Production browser configuration for Supabase and the distance Worker is byte-identical, and Worker version `6f76da3f-654f-4d3f-8316-2e17c6d63eb6` was independently confirmed unchanged. The commit excludes existing local handover edits and other unrelated files. Final checks passed: 44 unit/static tests, syntax, 18 Chromium tests and 44 disposable PostgreSQL assertions.

The [isolated Pages preview](https://9ed45ebb.kaywise.pages.dev/) served all 11 reviewed files over trusted HTTPS with a noindex response. Interaction and arithmetic gates used the isolated local fixture; the preview hostname was not given production routing or Auth permissions. The same assets deployed via Wrangler Direct Upload to production deployment `6b20546a-c170-4f21-98c9-1584505eab5e` on 3 December 2026 at 23:15:52 AEST (13:15:52 UTC, successful deploy stage). After initial edge propagation, both normal KayWise URLs matched all candidate files over trusted HTTPS.

A returning Chrome session loaded the new HTML with the old `app.js` from its local cache, confirmed on a normal reload by the cache event and the old browser response ETag `035be2d587d9ddbcef7a3303061fcc91`. The custom hostname advertised `max-age=14400` for the script. Authenticated calculation still returned 79.4 km outbound and 82.6 km via Beenleigh, but the new preview stayed blank through checkbox toggles. This is a frontend release packaging regression. Local fixtures did verify 158.8 km and 165.2 km for those inputs. Live round-trip acceptance failed in the warmed browser.

The approved [Pages rollback](https://developers.cloudflare.com/pages/configuration/rollbacks/) restored the previous canonical production deployment `c231e056-dac7-48b3-9a56-160780bed652`. Both public hostnames matched all 11 baseline files over trusted HTTPS, allowing for the established apex privacy email transformation. The browser restored the prior UI with the existing signed-in profile/trips and a working printable report. The unsaved public route calculated 79.4 km after rollback. There were no observed browser console errors during verification, and KayWise logout persisted after reload. No trips were saved or changed. GitHub Pages was unchanged. Its prior session was signed out for a fresh test and the sign-in page requires private user authentication; authenticated GitHub routing remains pending. Users who obtained mixed cached files during the release window may need a hard refresh if the editor misbehaves.

**Recommended Task #21.** Review a small release-only change to give changed scripts/styles release-specific URLs and verify each shared reference. Exercise forward and rollback paths with the old asset cache already populated, and gate promotion on both cold and warmed Chrome with an ordinary reload. Reuse the exact existing distance semantics, local/browser regressions and prior deployment rollback target. Obtain approval for the revised artifact before the next production upload. Complete the fresh GitHub routing check independently. Phase 5 email configuration remains a separate approval after the frontend acceptance gate.

## Pre-cutover evidence (10 November 2026)

- The GitHub Pages production site's public config returned HTTP 200 and selected the existing production Supabase project. The handover identifies `travel-log-staging.pages.dev` as the separate Cloudflare Pages staging/PR project. Its staging build uses `TRAVEL_LOG_SUPABASE_URL`, `TRAVEL_LOG_SUPABASE_PUBLISHABLE_KEY` and `TRAVEL_LOG_DISTANCE_API_URL` and writes `dist-staging`. Its branch named “production” within Pages still serves staging. Its public config could not be independently retrieved during this review.
- The Cloudflare account dashboard required sign-in. Production Pages project existence, custom-domain bindings, assigned Pages hostname, zone/account ownership and registrar access remain unverified.
- Public DNS returned NS `ns1.nameserver.net.au`, `ns2.nameserver.net.au`, `ns3.nameserver.net.au` and apex A `103.42.108.46` (TTL 14400). No apex AAAA, MX, TXT or CAA answer was returned. The existing `_dmarc` TXT is `v=DMARC1; p=none;`. These lookups are a snapshot, not an inventory of the zone.
- The production Supabase dashboard showed Site URL `https://santana-co.github.io/Travel-Log/` and one allowed redirect, `https://santana-co.github.io/Travel-Log/**`. On 3 November, Task #17 verified confirmation required, custom SMTP disabled, no configured email hook and a two-emails/hour limit. Receipt and resets by an ordinary external user remain unverified.
- Signup, password reset and change-email request the current page URL minus query/fragment. Sign-in uses email/password. A recovery session opens the password form and updates the signed-in user's password. Logout uses Supabase sign-out. No server-side application callback is required. Local storage, sessions, theme preferences and the print-report handoff belong to their browser origin. Expect a fresh sign-in on KayWise. Legacy browser-only trips should be synced/checked on the original site before moving users. Never transfer sessions in a URL.

## Original rollout proposal (historical)

1. **Baseline.** Record the current deploy revision, zone export, TTLs, DNSSEC/delegation, existing Worker origins, Auth redirects/Site URL and mail settings privately. Identify who operates the existing apex A record and confirm it may be replaced. Keep the old zone and GitHub site working. Check for existing services under the domain before any nameserver change.
2. **Prepare a separate production Pages project.** Confirm or select the target in the Cloudflare account that will hold the domain. For the initial rollout, use a production-only Direct Upload project and upload a ZIP from the approved commit. This avoids automatic PR deployments using production services. Continue using the existing project for staging. If Git integration is required instead, decide before project creation, disable preview deployments in the production project and publish only the listed assets. A merge to the repository's main branch can independently deploy GitHub Pages, so time that merge as its own release action.
3. **Package.** From the local candidate checkout use the following offline packaging command, substituting the reviewed commit SHA. Inspect the ZIP root, production config, CSP, pinned SDK and file list before approving any upload. Relative links work under the GitHub subpath and the KayWise root.

   ```sh
   git archive --format=zip -o /tmp/kaywise-pages.zip <approved-commit> -- \
     index.html ato-guide.html privacy.html report.html app.js config.js \
     logic.js report.js theme.js styles.css report.css
   ```

4. **Host and DNS.** Import and verify the entire existing zone in the Pages account, initially preserving the current A and mail records. If necessary, delegate at the registrar to the exact two nameservers assigned by Cloudflare. Coordinate DNSSEC/DS according to the actual zone settings. Confirm existing answers from the new authoritative servers before replacing the web record. In the verified production Pages project add custom domain `kaywise.site`. Approve replacement of the conflicting apex A with the Pages-managed, flattened CNAME `@ → <assigned-production-project>.pages.dev`. Capture the literal target from that project first. Verify active hostname, certificate issuance, HTTPS and the served commit. Keep the existing GitHub URL available throughout. [Cloudflare Pages custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/)
5. **Allow the new origin.** On the separate production routing Worker append exact origin `https://kaywise.site` to the current approved origins, retaining `https://santana-co.github.io`. Confirm allowed preflight and authenticated routing from both. Preserve JWT validation, rate limits and staging separation. The browser already allows the existing backend/Worker in its CSP. In production Supabase add exact redirects `https://kaywise.site/` and `https://kaywise.site/index.html` for the two entry paths used by the app and guide links, retaining the old allow-list and fallback Site URL. Check template behaviour with the requested redirect. Avoid wildcard preview origins. [Supabase redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls)
6. **Email.** Obtain approval for the provider, sender and the actual provider-generated DNS records. Verify the sender with Resend, then activate Supabase SMTP using the settings below. Before enabling the new processor, update the user notice for the Auth email recipient/data and assess material-change acknowledgement using the existing privacy workflow. Keep email confirmation enabled, tracking off for Auth links, and rate/abuse controls in effect.
7. **Verify before promotion.** Check both hosts for expected production configuration, schema compatibility, navigation, app startup, logout, reports/exports and real authenticated routing with authorised synthetic records. Re-run Task #17 with one controlled external mailbox: normal signup, receipt, confirmation landing on KayWise, sign-in, reset receipt and landing, new password, fresh sign-in and exact cleanup. Check email-change redirects if enabled. Keep tokens and full email links out of logs. After both hosts pass and fallback behaviour is verified, approve changing the canonical Supabase Site URL to `https://kaywise.site/`, retest fallback redirects and announce the new address.

## Resend and DNS worksheet

Proposed sender **KayWise <no-reply@kaywise.site>**. Verify the root sending domain. Resend's default return-path label is `send`. Copy the actual record names, priorities, values and region from the verified account before applying them.

| DNS owner | Type | Required value/action |
|---|---|---|
| Resend-supplied DKIM selector, typically `resend._domainkey` | TXT | Exact provider-issued public key |
| Resend-supplied return path, typically `send` | TXT | Provider's SPF value for the return path. Use a single SPF policy per owner. |
| Same return path | MX | Provider's regional feedback host and priority. This is for bounces, not apex inbound mail. |
| `_dmarc` | TXT | Preserve existing monitoring policy. Check DMARC alignment, SPF and DKIM in received message headers before considering stricter enforcement. |

Use DNS-only mail records. No inbound mailbox or apex MX change is needed to send. In Supabase's custom SMTP settings use sender name **KayWise**, the verified address above, host `smtp.resend.com`, port **465** with TLS, user `resend` and a domain-scoped sending-only Resend key entered privately as the password. Verify domain status, sender identity, provider acceptance and actual inbox delivery. [Resend verified domains](https://resend.com/docs/dashboard/domains/introduction) · [Resend SMTP settings](https://resend.com/docs/send-with-smtp) · [Supabase email delivery](https://supabase.com/docs/guides/auth/auth-smtp)

## Rollback

Stop promotion on a bad certificate, wrong environment, route failure, wrong callback or failed external delivery. Direct users to the original GitHub URL. Restore the previous Pages artifact or, for a first deployment, restore the recorded apex DNS and detach the failed binding in a coordinated rollback. Allow for DNS cache lifetimes and certificate reactivation. Keep provider records needed by other services. Restore the previous Supabase Site URL and mail settings as applicable. Retain legitimate redirect entries while issued links can still be used. Remove only newly added origin grants when the new site is retired. Reverting to the built-in sender reopens the external-email blocker. The rollback requires no database operation.
