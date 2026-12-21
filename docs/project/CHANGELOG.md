# Travel Log — Milestone Index

Newest first. Significant completed work only, not a commit/session diary. Read only the relevant entry when history is needed; [CURRENT_STATE.md](CURRENT_STATE.md) is the consolidated handover and [RELEASE_STATE.md](RELEASE_STATE.md) is the operational snapshot.

## Task #23 — Australian domain deployment COMPLETE (21 December 2026)

`kaywise.com.au` is Active/SSL enabled on the existing cache-safe KayWise Pages deployment. Registry delegation, HTTPS, 18 assets/entry points, connected Chrome startup/console, all approved CORS origins and access rejection checks passed. The operator confirmed the exact two additive Supabase redirect URLs and all three authenticated unsaved routing checks PASS, with no trip records saved. Worker version `b79785fd-8098-4b02-8f7b-91ac1e7ab13b` is the accepted configuration deployment. Existing `.site` and GitHub Pages remain available. SMTP and the commercial canonical-domain redirect decision remain separate. Pages actions v5 upgrades in PRs #33 and #32 also merged with green merged-main CI; no production publishing workflow was dispatched for maintenance. [Deployment handover](KAYWISE_DEPLOYMENT.md#task-23--complete-21-december-2026-aest).

## Task #15 — Reusable Vehicle Profiles COMPLETE (2 November 2026)

Task #15A/#15B/#15C are complete. PR #24 merged as `f0b98b5f36a4946d8b4622a8b831ba47ebfb5994`; production/staging schema and deployed frontend minimum are 6. App checks, CodeQL and Pages passed; the checkpoint Pages overlap was resolved. The user confirmed all 12 final manual production checks PASS, including vehicle/trip snapshot semantics, historical behaviour, classification/provenance, FY/ATO, CSV/print/JSON and mobile. Cleanup COMPLETE and no remaining test records were user-confirmed, with no unusual behaviour or edits to genuine historical trips. This manual evidence complements Task #15B's independently verified exact cleanup; no new production query or automated browser run was performed for closure. Temporary Auth credentials remain absent. Recovery remains PARTIALLY VERIFIED. Task #16 not started.

## Task #15C — Frontend deployed; verification pending (1 November 2026)

PR #24 merged unchanged as `f0b98b5f36a4946d8b4622a8b831ba47ebfb5994`. App checks, CodeQL, GitHub Pages and Cloudflare passed; public deployed `app.js` matches the merge and requires schema 6. Production/staging databases were already schema 6; no migration was rerun. Authenticated vehicle/trip/reporting/mobile verification is paused because Chrome automation and native browser access timed out. No synthetic artifacts were created or genuine data modified. Task #15 remains INCOMPLETE.

## Task #15B — Production verification COMPLETE (1 November 2026)

Accepted Task #15A staging and production schema-6 migration/recovery gates were retained without rerunning them. The final production Auth gate passed: exactly two synthetic users authenticated normally; 83 scoped assertions covered profiles, schema-5 trip CRUD/duplicate-equivalent compatibility and schema-6 vehicle ownership/protected fields/archive/restore. Exact cleanup confirmed zero synthetic artifacts across Auth and all six application tables. The temporary local credential copy was removed; genuine user data was not modified. Manual deployed-frontend compatibility smoke had already passed.

At the Task #15B gate, PR #24 was frozen at `2cb95fcfa6d2def7e2bc47231cb99116589e411c`, open and unmerged; production/staging databases were schema 6 and production frontend minimum was 5. Task #15B returned GO for Task #15C, without declaring Task #15 COMPLETE. Recovery remains PARTIALLY VERIFIED.

## Task #15 — Reusable vehicles (implementation candidate, 24 October 2026; release pending)

Implemented caller-owned saved vehicles with add/edit/archive/restore and explicit trip snapshot copying. No historical inference or mutable trip/profile link; edit/duplication preserves recorded vehicle values and existing date/provenance/odometer rules. CSV/print/ATO/FY remain snapshot-based; full JSON includes saved vehicles. Schema/browser target 6 is additive and database-first; deployed environments remain 5. Disposable SQL/RLS and isolated browser regressions accompany the candidate. Extended live vehicle isolation and all live release gates remain pending. Task #15 is not COMPLETE; no later task started.

Local validation: 44 unit/static tests, 15 browser tests and 44 disposable PostgreSQL migration/RLS assertions passed. Syntax, documentation-link and whitespace checks passed; no production/staging service was contacted.

## Task #14 — Financial-year reporting (COMPLETE, 22 October 2026)

Resumed the preserved draft: explicit Australian FY/custom/all-date scope, classification and exclusion transparency, shared dashboard/CSV/print calculations, capped monetary reconciliation, supported annual logbook summaries and mobile/empty-state coverage. Provenance retained; full-account JSON unchanged. [PR #23](https://github.com/Santana-Co/Travel-Log/pull/23) merged as `daa1655129dc42d07c9815b15c2ae31205ca9383` and deployed. Established validation: 40 unit/static and 11 browser tests passed; merged-main App checks, CodeQL and Pages passed. The user manually completed the final authenticated read-only production smoke, confirming FY scope, summaries, classification, printable totals and layout without creating, editing or deleting production records. Schema remains 5. Next recommended task: Task #15 — Reusable Vehicle Profiles, not yet started.

## Task #13C — Credit-efficient handover (merged PR #21)

Consolidated project/release state, a short checkpoint and relevance-based context/test rules replace routine historical rediscovery. Documentation only; no deployed behaviour changed. [PR #21](https://github.com/Santana-Co/Travel-Log/pull/21) merged as `08fe632d36130c0a2023649efd502a0a8c96b479`; merged-main checks passed. The unfinished Task #14 draft was preserved separately for continuation.

## Task #13 — Distance provenance / schema 5

Persisted `route_calculated`, `manual`, `odometer`, `unknown` and manual evidence. Historical records became unknown without inference; unrelated edits preserve it; copied distances use manual / copied_from_trip. Staging and production gates, real routing, old-client compatibility, deployed smoke and exact cleanup completed. [PR #17](https://github.com/Santana-Co/Travel-Log/pull/17), merge `c65b1c86ed1db2c7df7e242207837297ecd39536`. Recovery remains PARTIALLY VERIFIED; staging deployment safeguard is separate [issue #20](https://github.com/Santana-Co/Travel-Log/issues/20).

## Task #12 — Classification / schema 4

Work / Personal / Unclassified deployed with conservative Work-only estimates and export/filter support. Historical records became Unclassified without inference. [PR #16](https://github.com/Santana-Co/Travel-Log/pull/16), merge `d17e550f9f325e8dc7a4b70cd6bc40e08292e900`.

## Trip clarity and evidence presentation

Route-first cards clarify From/Destination, recorded total, journey type and expandable supporting details. [PR #15](https://github.com/Santana-Co/Travel-Log/pull/15); current persisted provenance subsequently replaced inferred/placeholder presentation in Task #13.

## Task #11 — First-trip simplification

Essential-first trip entry, progressive optional fields, inline validation/recovery, clearer manual-distance fallback and duplication messaging. [PR #14](https://github.com/Santana-Co/Travel-Log/pull/14).

## Stage 0 closure / Task #9 browser baseline

Isolated real-asset browser critical-flow tests run locally and in CI with synthetic backend data and no live production/staging access. [PR #13](https://github.com/Santana-Co/Travel-Log/pull/13) closed the last Stage 0 blocker after the formal exit review. **Stage 0 COMPLETE; Refine began.**

## Tasks #6–7 — Local dates and repository documentation

Device-local new/duplicate trip dates, preserved edit dates and Australian boundary regressions ([PR #11](https://github.com/Santana-Co/Travel-Log/pull/11)); repository-owned strategy, architecture, debt and engineering guidance restored ([PR #12](https://github.com/Santana-Co/Travel-Log/pull/12)).

## Tasks #3–5 — Isolation, production reconciliation and schema 3

Two-user tenant-isolation tests and corrected account deletion ([PR #8](https://github.com/Santana-Co/Travel-Log/pull/8)); separate production drift reconciliation established ordered JSONB stops and canonical schema structure ([PR #9](https://github.com/Santana-Co/Travel-Log/pull/9)). Schema 3 was released database-first, then browser minimum enforcement deployed ([PR #10](https://github.com/Santana-Co/Travel-Log/pull/10)). Logical backup/disposable application restore established **PARTIALLY VERIFIED**, not full managed-platform, recovery.
