# KayWise deployment approval plan

Prepared 10 November 2026. The release candidate changes the app name and download filenames. The operator owns `kaywise.site`. Production accounts, trip IDs, schema 6, Auth handlers and data formats use the existing backend. Task #17 external email verification is paused. All service changes below require separate approval.

## Transactional email — privacy notice release preparation (22 December 2026 AEST)

Resend account and send-only domain `auth.kaywise.com.au` are prepared and verified (Tokyo sending, receiving and tracking disabled). The three approved provider-issued DNS records were added and verified against both authoritative nameservers, with existing apex, www and DMARC preserved. SMTP remains inactive. The reviewed notice identifies Resend, delivery and authentication-link data, international processing and retention. The application requires a fresh acknowledgement of `2026-12-22-resend` before loading trips.

The coordinated release and rollback build uses exact previous deployment inputs for both hosts and fingerprints the rendered notice so a cached previous notice cannot satisfy the new version's link. Prior and candidate assets are retained in both packages. See [the release runbook](GITHUB_PAGES_RELEASE.md) for reproducible commands, complete manifest hashes and recovery. Cloudflare ZIP SHA-256 values: release `50d51fc917b079d721de704a57a9bd524c3e81f7ad938b05a2a6f895bc1cc809`, rollback `3cb290bfce569608f183bff313edd3b225af095049fe4ddc1ee57792b3d3c53c`.

Local verification: 48 unit/static tests passed, including both host-specific release/rollback artifact tests. All six file manifests and both Cloudflare ZIPs reproduced byte-for-byte; ZIP entries matched their manifests. The Codex sandbox blocked loopback binding and Chromium IPC, so the operator ran the targeted suite in Mac Terminal and reported all four tests PASS (GitHub Pages and Cloudflare release/rollback, desktop and mobile). These final browser results are operator-verified. The prior notice-only changes passed 23 browser tests before the release pipeline update. Local release preparation is COMPLETE and ready for source-publication approval.

Next: obtain separate approval for source publication and PR, verify CI, then obtain approval for isolated preview, coordinated production deployment and rollback. Keep production SMTP disabled until both hosts pass acceptance. SMTP proposal: `KayWise <no-reply@auth.kaywise.com.au>`, `smtp.resend.com:465` (implicit TLS), username `resend`, and a domain-scoped sending-only Resend key entered privately. Preserve Auth confirmation, current Site URL and all redirect entries; check the SMTP email rate limit before activation. The credential, SMTP activation and controlled signup/recovery verification remain separately gated.

## Task #23 — COMPLETE (21 December 2026 AEST)

The Australian apex is Active / SSL enabled on the existing `kaywise` Pages project, deployment `d6872437-29c9-4d5c-a01c-d035dec8aba3`. Registry delegation, public HTTPS, all 18 entry points/assets, retained cache policy and startup/console checks passed. The approved apex CNAME is proxied to `kaywise.pages.dev`; www remains DNS-only parking and DMARC is intact. Both prior application origins remain available. No DNSSEC DS was introduced.

Production distance Worker `b79785fd-8098-4b02-8f7b-91ac1e7ab13b` serves 100% traffic with the exact Australian origin added through `ALLOWED_ORIGINS`; secret and other bindings remain intact. Independent CORS and unauthenticated rejection checks passed for all three approved origins and an unauthorized control. The operator manually confirmed both exact new Auth redirects were added, preserving the Site URL and existing entries.

**Final authenticated routing acceptance — USER-VERIFIED PASS.** The operator confirmed normal authenticated routing from `https://kaywise.com.au/`, `https://kaywise.site/` and `https://santana-co.github.io/Travel-Log/` using the unsaved Brisbane City–Surfers Paradise test, and confirmed no trips were saved. Connected browser startup and console evidence passed separately; its authenticated sessions were unavailable, so the final route results are operator-reported. No further production changes were made for closure, no rollback was needed, and no production trip records were modified. This completes Task #23's domain, Auth/origin configuration and routing acceptance scope. SMTP/ordinary external signup and recovery, commercial canonical redirects and www binding require separate approval. Recovery classification remains PARTIALLY VERIFIED.

## Task #23 — Australian apex bound to Pages (21 December 2026 AEST)

**Binding PASS; browser acceptance PARTIAL.** Cloudflare domain overview confirmed Active; both registry servers delegated to `raina.ns.cloudflare.com` and `vin.ns.cloudflare.com` with no DS. The fresh DNS preflight matched the approved parking inventory. Existing Pages project `kaywise` served production deployment `d6872437-29c9-4d5c-a01c-d035dec8aba3` before binding; `kaywise.site`, `kaywise.pages.dev` and legacy GitHub Pages returned HTTP 200 with trusted TLS. The approved Pages workflow replaced only the Australian apex A record. Final custom-domain rows show both `kaywise.com.au` and `kaywise.site` **Active / SSL enabled**.

| Record | Value | TTL | Proxy |
|---|---|---|---|
| Apex CNAME | `kaywise.pages.dev` | Auto | Proxied |
| www A | `103.42.108.46` | 7200 s | DNS only |
| _dmarc TXT | `v=DMARC1; p=none;` | 3600 s | DNS only |

Both authoritative servers and public resolvers return Cloudflare apex IPv4 addresses (no parking IP at apex), unchanged www and DMARC. Public HTTPS returned HTTP 200 with verified TLS and the Australian site served all four HTML entry points and 14 local JS/CSS assets; all seven fingerprinted assets matched their own SHA-256 and all 14 assets were byte-identical to `kaywise.pages.dev`. HTML titles, resource references, original SDK integrity and CSP matched; Cloudflare injected its Web Analytics beacon and privacy email decoding. HTML revalidates (`no-cache`), fingerprinted files are immutable for one year and legacy aliases have max-age 14400. Existing hosts remained HTTP 200. Chrome on the Mac continued to return `ERR_SSL_PROTOCOL_ERROR` on ordinary navigation even after dashboard SSL activation; the cause is unconfirmed and propagation or local DNS/cache may be involved. No browser initialization or console acceptance is claimed. A later ordinary Chrome navigation on 21 December still returned `ERR_SSL_PROTOCOL_ERROR`. macOS system DNS and public DNS both resolved Cloudflare IPv4 addresses. Trusted IPv4 HTTPS returned HTTP 200; the Mac IPv6 connection failed before TLS. A focused follow-up at 08:37 AEST verified trusted TLS 1.2 and 1.3 negotiation and HTTP/2 ALPN on both Australian IPv4 edge addresses (certificate valid to 18 February 2027), with IPv4 HTTP 200. The established `kaywise.site` also fails IPv6 connection from the Mac, but a new Chrome tab loads its normal sign-in screen. Both domains publish HTTPS service records. The Australian Chrome tab still fails TLS before application startup; Chrome's internal DNS diagnostic page cannot be accessed through the browser automation policy. The Chrome-specific cause remains unconfirmed; check its local DNS cache and ordinary navigation privately before Auth/Worker planning. No rollback was triggered because public HTTPS and assets passed and the new Pages binding is active.

No application deploy, Worker, Supabase, SMTP, www, other DNS or production data changes were made. Recovery if separately needed: detach only `kaywise.com.au`, remove its Pages CNAME and restore the saved apex A `103.42.108.46`, DNS only, TTL 7200 s. Confirm both current frontends. Auth redirects, Worker origin allow-list and authenticated routing require separate approval after static/browser acceptance. [Approved binding plan](https://chatgpt.com/space/page_6677bdf9ea1081918acf8b80d3905236).

## Task #23 — Auth redirects and Chrome startup follow-up

The operator confirmed manually adding exactly `https://kaywise.com.au/` and `https://kaywise.com.au/index.html` to production Supabase Auth, preserving the Site URL and all existing entries. This is user-reported; the connected dashboard is still signed out, so no independent settings read is claimed. A fresh connected Mac Chrome tab now independently rendered the Australian KayWise sign-in page over HTTPS. Captured console warnings/errors were empty. This resolves the previously observed Chrome TLS startup failure, without further production settings changes. All three connected application tabs are signed out; private user sign-in is required for the remaining authenticated unsaved routing verification. No trip or profile writes occurred.

## Task #23 — Australian Worker origin enabled (21 December 2026 AEST)

**Worker configuration and security preflight PASS; Auth redirects and authenticated application acceptance PENDING.** The operator accepted manual Chrome startup and console results and approved the additive configuration. Supabase dashboard sign-in was unavailable in the connected session, so the independently authorized Worker part was completed first. No Supabase change was applied.

Production `travel-log-distance-api` had known-good version `cca224ca-1290-4597-bddf-732bbb9581be` at 100%. The runtime settings contained the routing secret and Supabase variables, with no origin variable. One plain-text production variable `ALLOWED_ORIGINS=https://kaywise.com.au` was added using the official dashboard deployment workflow; previews/staging were not selected. The new Dashboard version `b79785fd-8098-4b02-8f7b-91ac1e7ab13b` was Ready at 100% traffic on 21 December 2026 06:17:38 UTC. The old version remains available for rollback. Routing secret remained encrypted, both Supabase variable names and the existing rate-limiter binding remained, and the production Git branch and `npx wrangler deploy --keep-vars` command were unchanged. No repo source change or Git release occurred.

| Origin | OPTIONS | Unauthenticated POST |
|---|---|---|
| `https://kaywise.com.au` | 200, matching allow-origin | 401, matching allow-origin |
| `https://kaywise.site` | 200, matching allow-origin | 401, matching allow-origin |
| `https://santana-co.github.io` | 200, matching allow-origin | 401, matching allow-origin |
| Unauthorized test origin | 403, no allow-origin | 403, no allow-origin |

All responses varied by Origin. No trip or database data was modified. Supabase's connected dashboard stayed on Sign in after reload; both existing app tabs are signed out. Complete private Supabase dashboard sign-in before snapshotting and applying only the authorized redirect additions. Then authenticate normally on all three sites for unsaved routing checks, console, profile/trip and report acceptance. No rollback needed on completed security checks. If a verified regression emerges, restore the previous Worker version and verify original routes. SMTP, Pages, DNS, staging and data remained unchanged.

## Task #23 — Australian Auth and distance Worker proposal (historical approval gate)

The operator confirmed Australian Chrome startup and an ordinary reload PASS, with no application console errors, after clearing its local DNS cache. The separate connected automation-controlled browser still returned `ERR_SSL_PROTOCOL_ERROR`; the operator explicitly accepted the manual gate and authorized the additive Auth and Worker changes. Authenticated routing remains pending. The Supabase dashboard requires private sign-in before snapshotting or applying redirects.

Current read-only Worker evidence: remote `main` is `cccb77ed39c1cb54534872103407bca525b04a52`, matching the active dashboard build at version `cca224ca-1290-4597-bddf-732bbb9581be` with 100% traffic. The reviewed implementation accepts exact entries from the optional `ALLOWED_ORIGINS` runtime variable as well as the existing hard-coded KayWise and GitHub origins. Production currently has only the routing secret and Supabase variables, with no `ALLOWED_ORIGINS` or `ALLOWED_ORIGIN_SUFFIXES`. The Git production command remains `npx wrangler deploy --keep-vars` on `main`. Live OPTIONS returned 403 without allow-origin for `https://kaywise.com.au` and an unauthorized origin, and 200 with matching exact allow-origin for `https://kaywise.site` and `https://santana-co.github.io`.

Proposed controlled execution, independently approved:

1. Verify ordinary browser startup without fatal errors. Snapshot exact current production Supabase Site URL and redirects privately, plus Worker version/traffic, Git deploy command, bindings and staging isolation. Confirm production project identity. The Auth dashboard session is not currently authenticated for independent redirect-list inspection.
2. In production Supabase Auth URL Configuration append `https://kaywise.com.au/` and `https://kaywise.com.au/index.html` if absent. Preserve every existing redirect and the existing Site URL. Existing app signup, recovery and email change handlers strip fragment/query from the actual page URL. Reopen the settings to verify the additions. No SMTP, email-confirmation, rate-limit, RLS or data change.
3. Use the existing Worker configuration mechanism: add the plain-text production variable `ALLOWED_ORIGINS` with exact value `https://kaywise.com.au` if absent; if there is an unexpected existing value, inspect and preserve it before deciding. The existing hard-coded origins remain accepted. Review the configuration-only version/deployment and its retained bindings/secret types before activating it. Keep suffixes absent, staging and production build settings unchanged. No source code or new PR required unless new evidence contradicts this mechanism. Because runtime variables are versioned, live activation requires explicit approval; preserve `--keep-vars` for future Git builds.
4. Verify OPTIONS for the three approved origins (200 plus exact CORS response) and an unauthorized origin (403), and unauthenticated protected requests (401 on permitted origins). Sign in privately with an existing authorized account on the Australian domain, confirm existing profile/trips with schema 6 and no modal, perform an unsaved public route calculation and round-trip toggle, cancel, open report, check console and logout. Verify the two existing origins' normal authenticated routing independently. No trip saves or email triggers. Confirmation and recovery delivery remain a separate Task #17/SMTP gate.
5. On regression, restore recorded known-good Worker version and 100% traffic, and remove only the Australian redirect additions if needed. Recheck previous origins. Preserve DNS, Pages deployment, staging, secrets, production data, www and the existing Site URL. No commercial redirects or email setup under this scope.

Sources: [Supabase redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls), [Cloudflare Wrangler configuration](https://developers.cloudflare.com/workers/wrangler/configuration/). No production settings changed when preparing this plan.

## Task #23 — Australian domain activation check (20 December 2026 AEST)

**SAVED AT REGISTRAR — propagation and activation pending.** The authenticated Cloudflare dashboard shows the Free zone waiting for the registrar to propagate nameservers. Its assigned pair remains `raina.ns.cloudflare.com` and `vin.ns.cloudflare.com`. The dashboard and both assigned authoritative servers confirm the following approved parking records:

| Name | Type | Value | TTL | Proxy |
|---|---|---|---|---|
| Apex | A | `103.42.108.46` | 7200 s | DNS only |
| www | A | `103.42.108.46` | 7200 s | DNS only |
| _dmarc | TXT | `v=DMARC1; p=none;` | 3600 s | DNS only |

The `a.au` and `q.au` registry servers still return `ns1.nameserver.net.au`, `ns2.nameserver.net.au` and `ns3.nameserver.net.au`; both return no DS record. Public resolvers 1.1.1.1 and 8.8.8.8 still return the parking IP and the same DMARC value with the previous 14400-second TTLs. Cloudflare's lower TTLs are intentional and approved. Authenticated VIPcontrol initially confirmed DNS Hosting was still selected. After separate approval, the complete six-record VentraIP inventory and SOA were saved in a restrictive-permission private local snapshot. The registrar disclosed that its hosted records become inactive and are removed after 72 hours. With equivalent Cloudflare parking records and no DS confirmed, the approved custom pair was submitted. VIPcontrol displayed **Successfully updated DNS configuration** and lists exclusively `raina.ns.cloudflare.com` and `vin.ns.cloudflare.com` as CURRENT CONFIGURATION. Immediately after submission, both registry servers still returned the original VentraIP nameservers and no DS; both Cloudflare servers and public resolvers still returned the expected parking IP and DMARC value. Cloudflare still reports waiting for the registrar. **Delegation saved; registry propagation and Cloudflare activation pending.** Wait for registry delegation and verify Cloudflare Active before asking for separate Pages binding approval. No Pages, Worker, Supabase, SMTP, other DNS record or production record changes were made.

**Registry follow-up:** Both `a.au` and `q.au` now delegate exclusively to the approved Cloudflare pair and still return no DS. Both Cloudflare authoritative servers return the approved A and DMARC values and TTLs; public DNS still returns the same parking values with cached previous TTLs. Cloudflare remains pending and its nameserver verification request was accepted with an instruction to wait a few hours. Registry delegation is verified; wait for the Active badge before preparing the Pages binding.

## GitHub Pages action maintenance — COMPLETE (20 December 2026 AEST)

[PR #33](https://github.com/Santana-Co/Travel-Log/pull/33) upgraded `actions/upload-pages-artifact` to v5.0.0 and merged as `243468cc9196347e4e9b6ecee8be0804fa18ddef`. [PR #32](https://github.com/Santana-Co/Travel-Log/pull/32) upgraded `actions/deploy-pages` to v5.0.1 and merged as `f329ea216519e3d155f26873c2117427b8ae7e57` after Dependabot rebased it onto the PR #33 merge (head `13a0056490b493c102b4e5acc68a4de1ae70acc1`). Both PRs changed only the pinned action version in the Pages workflow; all four PR checks and both merged-main App checks and CodeQL runs passed. The release workflow remains manual-only. No production release was dispatched; the accepted Task #22J deployment and approved release/rollback manifest hashes remain the release reference.

## Task #22J — GitHub Pages production acceptance PASS, 17 December 2026 AEST

The approved release is live on successful deployment `8453259077`. Both reviewed commits are preserved in `main` by the PR #27 and #28 merges. Merged-main App checks and CodeQL passed. Pages uses GitHub Actions. The only release workflow run is complete. Both manifests verified again, and all 21 live files match the release manifest, including the legacy asset paths. This follow-up reused the successful deployment. [Release run](https://github.com/Santana-Co/Travel-Log/actions/runs/48640536014)

An ordinary reload of the original Chrome tab with cache enabled displayed KayWise and revalidated the five fingerprinted homepage assets with HTTP 304. The earlier authenticated release reload is recorded below. After signing in again, the operator left the original tab open for the remaining checks. The signed-in dashboard displayed existing trips.

Brisbane City to Surfers Paradise returned HTTP 200 for both the routing request and preflight. The editor showed 77.6 km one-way, 155.2 km with Round Trip enabled, and 77.6 km after disabling it. The draft was cancelled. The KayWise Report rendered from existing trip data and opened a four-page Chrome print preview, which was cancelled. The ATO guide opened and Back returned to the signed-in dashboard. The same Chrome extension console messages appeared before and after the smoke test. No new KayWise errors or mixed-version asset failures were observed.

Deployment `8453259077` remains in service. No rollback was needed. This follow-up made no trip, Cloudflare Pages, Worker, Supabase, DNS or SMTP changes. Task #23 is tracked separately.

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
