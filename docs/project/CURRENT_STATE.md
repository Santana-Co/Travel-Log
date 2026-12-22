# KayWise (Travel Log) — Current State

Consolidated starting context, not a session log. Updated **21 December 2026** for Task #23 closure and Pages maintenance. PR #24 merged as `f0b98b5f36a4946d8b4622a8b831ba47ebfb5994`; production and staging databases and the deployed frontend minimum are schema 6. Task #15 is COMPLETE; final production UI evidence is user-reported manual verification, not an automated browser run.

## Current checkpoint

- **Transactional email preparation (22 December 2026):** Resend verified `auth.kaywise.com.au` sending domain; SMTP remains inactive. Privacy notice and cache-safe release/rollback artifacts are prepared locally for Cloudflare and GitHub Pages, including notice-specific fingerprints. Artifact integrity and 48 unit/static tests passed. The operator confirmed all four isolated warm-cache release/rollback Chromium tests passed on the Mac (GitHub Pages and Cloudflare, desktop and mobile). Local preparation is complete and ready for source-publication approval. CI, preview, production releases and SMTP activation remain separate gates. [Deployment handover](KAYWISE_DEPLOYMENT.md) · [Release runbook](GITHUB_PAGES_RELEASE.md).

- **Latest maintenance checkpoint (20 December 2026): COMPLETE.** Pages upload action v5.0.0 (PR #33) and deploy action v5.0.1 (PR #32) are merged; `main` at `f329ea216519e3d155f26873c2117427b8ae7e57` passed App checks and CodeQL. No release dispatched. Task #22J legacy authenticated production acceptance passed on 17 December; deployment `8453259077` remains the last accepted release. Task #23 (21 December): registry and Cloudflare activation PASS; `kaywise.com.au` is bound to the existing Pages project, Active/SSL enabled. Public HTTPS and 18 entry points/assets passed; manual and connected Chrome startup/console PASS; the connected Australian sign-in page now loads over HTTPS. www parking and DMARC remain intact. The operator approved additive Auth redirects and Worker origin configuration; production Worker variable added and deployment `b79785fd-8098-4b02-8f7b-91ac1e7ab13b` is active at 100%, with all permitted/unauthorized CORS and unauthenticated checks passing. The operator confirmed the two Auth redirect additions while preserving the Site URL and all existing entries. **Task #23 COMPLETE.** The operator confirmed all three authenticated unsaved routing checks PASS (Australian apex, `.site` and GitHub Pages) and confirmed no trips were saved. The final routing results and Auth redirect additions are user-verified; independent HTTPS, static assets, Chrome startup and Worker security checks passed. SMTP and wider commercial domain promotion remain separately gated. See [Task #23 deployment handover](KAYWISE_DEPLOYMENT.md#task-23--complete-21-december-2026-aest).

- Last completed product task: **Task #15 — Reusable Vehicle Profiles**, including staging/production gates, deployment and the user-confirmed final manual smoke/cleanup.
- Stage 0: **COMPLETE**. Current phase: **Refine**.
- Production/staging application schema and deployed browser minimum: **6**. PR #24 frontend is deployed; final manual UI verification passed.
- Last merged material product PR: **#24**, merge `f0b98b5f36a4946d8b4622a8b831ba47ebfb5994`.
- Handover task **#13C** merged as PR #21; merged-main App checks, CodeQL and Pages passed.
- **Task #15 — Reusable Vehicle Profiles: COMPLETE and deployed. Task #15A, #15B and #15C are COMPLETE.** Task #14 remains COMPLETE.
- Task #16 readiness review completed with conditions for private beta. Task #17 is paused. The 3 November production inspection found confirmed-email signup enabled, built-in email delivery and no custom SMTP or send-email hook. External signup and recovery remain unverified.
- **Phase 4 COMPLETE.** Task #21A deployed the approved cache-safe Pages deployment `d6872437-29c9-4d5c-a01c-d035dec8aba3`; Task #22E accepted authenticated routing and Mac warm-cache verification. Task #22J completed the legacy cache-safe release and authenticated acceptance. TL-DEBT-028 and TL-DEBT-029 met their production acceptance criteria. The current production Worker version is `b79785fd-8098-4b02-8f7b-91ac1e7ab13b` (Task #23).
- **Task #22 source reconciliation COMPLETE.** Reviewed frontend PRs #27 and #28 and Worker PR #23 were merged. Both approved release archives reproduced from pinned inputs; GitHub Pages uses manual-only Actions publication. Phase 5 email work remains separate.
- **Domain strategy.** `kaywise.com.au` is registered, Cloudflare Active and now serves the existing KayWise Pages application with trusted HTTPS and user-verified authenticated routing. `kaywise.site` and GitHub Pages remain functioning. The future single Australian commercial primary strategy, www binding and canonical redirects require separate approval.
- Task #15B: accepted manual deployed-frontend compatibility smoke plus normal authenticated synthetic trip CRUD/duplicate-equivalent compatibility and A/B vehicle ownership checks passed. Exact cleanup confirmed zero artifacts across Auth and all six application tables; the temporary local credential file was removed. Genuine user data was not modified. Recovery remains **PARTIALLY VERIFIED**; staging deployment safeguard [issue #20](https://github.com/Santana-Co/Travel-Log/issues/20) is separate operational work.

## Product and deployed capabilities

Travel Log is an Australian work-travel, compliance and evidence web pilot. Strategy: **Build → Refine → Validate → Commercialise → Scale → Mobile → Expand**. Stage 0 is closed; commercial readiness and full managed-platform recovery are not claimed.

- Private authenticated trip create/read/edit/delete and duplication; ordered stops, round trips, saved locations, per-trip vehicle details and device-local calendar defaults.
- Explicit Work / Personal / Unclassified intent, classification/search/date/client filters and conservative Work-only estimates.
- Route-calculated, manual and odometer distance; persisted current distance provenance and constrained manual reason with optional short supporting note.
- Essential-first trip entry, inline recovery and expandable route-first trip/evidence cards.
- Employer/general, ATO cents-per-kilometre and representative-logbook modes; year-aware calculations and annual odometer records.
- All-date/Australian FY/custom-date reporting shared across dashboard, CSV and printable reports, including provenance/manual evidence; full JSON account download remains unfiltered. Account privacy, settings and deletion workflows remain available.

## Architecture and contract

Static HTML/CSS/JavaScript on GitHub Pages; no application server or framework. `app.js` orchestrates browser workflows and exports, `logic.js` owns reusable calculations/validation, and `report.js` renders print output. Supabase supplies Auth, PostgreSQL, PostgREST and RPCs. A separately maintained authenticated Cloudflare Worker calculates routes. Staging/previews use separate configured services.

Six private application tables: `profiles`, `trips`, `saved_locations`, `logbook_periods`, `logbook_income_years`, `vehicles`. Supabase RLS and caller ownership—not browser filtering—form the tenant security boundary. Privileged credentials never belong in browser code or fixtures.

Task #15 adds the now-deployed private table `vehicles` with description, optional registration, archive state and server timestamps. Its frontend is deployed and user-confirmed manual production UI verification passed. No trip FK: explicit selection copies existing historical snapshot fields. Profile edits never rewrite trips/logbooks; duplicate/edit keeps recorded values. Full JSON includes active/archived profiles; CSV/print/FY/ATO calculations keep reading trip snapshots.

Startup calls `get_app_schema_version()`. The deployed browser accepts integer versions **>= 6**. Missing/invalid/error/older responses block normal loading before vehicle/profile/trip reads. Repository schema and browser minimum are separate concepts. Deployment details belong in [RELEASE_STATE.md](RELEASE_STATE.md).

## Product/data invariants

- Never infer historical classification: pre-classification records remain Unclassified unless deliberately changed. Work is user intent, not automatic tax deductibility or reimbursement eligibility.
- Never infer historical provenance: pre-provenance records remain `unknown`, displayed as **Not recorded**. An unrelated edit must not fabricate a distance source.
- Provenance (`route_calculated`, `manual`, `odometer`, `unknown`) is independent of classification. Unknown provenance does not disqualify an otherwise included Work record.
- Manual distance requires a valid reason; its optional note is bounded. Duplicate distance is conservatively manual / `copied_from_trip`, not a fresh route calculation. New/duplicate dates are device-local; edit preserves stored dates; duplication resets odometers.
- Current provenance is **not immutable edit history**. Changes still overwrite the current row.
- Calendar days use local `YYYY-MM-DD`/database `date`, never UTC ISO slicing for defaults. Actual timestamps remain UTC ISO/`timestamptz`.
- Ordered stops are JSONB string arrays. Ownership, RLS and same-owner relationships remain intact.
- Personal/Unclassified trips remain visible/exportable but are excluded from Work estimates. Keep rates, caps and recording-mode semantics unchanged unless explicitly in scope and verified.
- Outputs are estimates/evidence support, not personal tax advice. Full JSON account download is not a filtered report.

## Meaningful test baseline

- Task #18 local rebrand candidate: 44 unit/static and 15 synthetic browser checks passed, including filenames, print title, trips, vehicles and FY reporting. A baseline comparison verified identical Auth handler code. The Pages static deployment is verified. Task #21B records user-verified authenticated routing on both origins. Live transactional email remains unverified.

- Task #15 candidate local gate: **44 unit/static passed**, **15 browser passed**, **44 disposable PostgreSQL migration/RLS assertions passed**; syntax, documentation links and diff checks passed. Subsequent accepted staging gate: **47/47 integration tests passed**. Task #15B's narrow production runner passed **83 assertions**, using exactly two normal authenticated synthetic users; admin credentials were restricted to provisioning/cleanup. Tests were not rerun for this documentation checkpoint.

- `npm test`: credential-free domain/date/classification/provenance/reporting rules, schema contracts, static assets, staging-build guards and syntax checks; deployed Task #14 baseline **40 passed**.
- `npm run test:browser`: real local assets with deterministic synthetic backend boundaries; startup/compatibility, CRUD/duplication, dates, classification, provenance and CSV/JSON/print, including FY reconciliation and representative mobile checks. Deployed Task #14 baseline **11 passed**; non-loopback service access is blocked/mocked, not live verification.
- `npm run test:integration`: explicitly configured staging-only two-user ownership/RPC suite; prior release baseline **41 passed**, no cross-user access. Never run it against production.
- PR #23 checks, including Cloudflare preview, passed; merged-main App checks/browser step, CodeQL and Pages passed. These are recorded results, not instructions to rerun them for ordinary documentation work.

## Task #15C — COMPLETE and deployed

PR #24 passed the exact-head integrity gate with one approved commit and 25 files; App checks, CodeQL and Cloudflare were green. It merged unchanged using a merge commit. Merged-main App checks, CodeQL, GitHub Pages and Cloudflare passed; public HTML/app assets returned HTTP 200 and deployed `app.js` matched merged main byte-for-byte with minimum schema 6. These are deployment checks, not an authenticated browser smoke.

On 2 November 2026, the user explicitly confirmed all 12 manual production checks PASS: vehicle create/edit/archive/restore; saved vehicle selection; unchanged trip snapshot after profile rename; duplicate snapshot; manual vehicle entry; historical trips; classification/provenance; FY reporting; ATO/logbook snapshot matching; CSV/print; JSON export; and mobile around 390 × 844. The user reported cleanup COMPLETE, no remaining test records and nothing unusual; genuine historical trips were not edited. This is manual user evidence, not a Codex browser run or a fresh database cleanup query. Task #15B retains its separate exact-identifier cleanup evidence. The temporary production Auth credential is absent. Pages deployment retry succeeded; the previous overlap is resolved.

## Task #14 — COMPLETE and deployed

- All dates / Australian FY / Custom dates share dashboard, CSV and printable-report scope. Inclusion follows journey start date; classification/search/client filters remain combined. Included/excluded counts distinguish period exclusions from other filters.
- Selected total and Work distance stay separate. CSV monetary contributions reconcile to the displayed after-cap total using chronological allocation and cent rounding; existing rates/caps are unchanged. Caps describe selected records, not remaining entitlement. Work is not an eligibility determination.
- Annual logbook results use full-year records and complete representative evidence under the established validity window; unsupported/partial/filter combinations explain unavailability. Invalid odometer records or percentages above 100% are not presented as supported annual estimates.
- Provenance/manual evidence remains in CSV and print. Full-account JSON is unchanged; filtered JSON is optional future backlog only.
- Empty states, mobile reporting and synthetic boundary/export regressions are included. No database, schema-version, Auth or routing change.
- On 22 October 2026, the user confirmed the final authenticated, read-only production smoke: normal loading without a compatibility warning, existing trips, FY choices/labels/ranges, scope changes, summaries, classification presentation and selected-scope printable totals worked, with no obvious responsive regression. No production records were created, edited or deleted.

## Refine backlog and operational risks

Task #15 implementation: saved-vehicle management and trip selection; manual entry retained; no historical inference or default preference; own-user RLS and restricted column grants; archive rather than direct deletion. Local disposable PostgreSQL and synthetic desktop/mobile browser coverage accompany the [release plan](../engineering/VEHICLE_PROFILES_RELEASE.md). Six-table staging isolation and narrow production vehicle isolation have passed; frontend deployment and final user-confirmed manual verification are complete.

Completed: first-trip simplification (#14 PR), trip clarity/evidence presentation (#15 PR), classification (Task #12 / PR #16), persisted provenance/manual evidence (Task #13 / PR #17), financial-year reporting (Task #14 / PR #23), reusable vehicles (Task #15 / PR #24). Task numbers and PR numbers are distinct.

Task #15 is complete. Branding preparation does not reopen the release gates. Later possibilities remain immutable corrections/audit history and focused onboarding/accessibility/mobile polish; none is authorised by Task #15.

Operational risks: **PARTIALLY VERIFIED** recovery (application restore exercised, complete managed Auth/Storage/Vault runtime not reproduced); staging Worker deployment guard [#20](https://github.com/Santana-Co/Travel-Log/issues/20); production Auth/signup diagnostics; missing central monitoring/health checks; incomplete rule-source/version metadata. Do not fold them into unrelated product work.

Use [technical debt](../engineering/TECHNICAL_DEBT.md), [roadmap](../product/PRODUCT_ROADMAP.md), [architecture](../engineering/ARCHITECTURE.md) and [decisions](../decisions/DECISIONS.md) only when relevant. Some deeper documents retain schema-v5 **candidate** wording; this handover records its completed release. Do not re-audit the release to resolve that known editorial lag.
