# KayWise deployment approval plan

Prepared 10 November 2026. The release candidate changes the app name and download filenames. The operator owns `kaywise.site`. Production accounts, trip IDs, schema 6, Auth handlers and data formats use the existing backend. Task #17 external email verification is paused. All service changes below require separate approval.

## Current evidence

- The GitHub Pages production site's public config returned HTTP 200 and selected the existing production Supabase project. The handover identifies `travel-log-staging.pages.dev` as the separate Cloudflare Pages staging/PR project. Its staging build uses `TRAVEL_LOG_SUPABASE_URL`, `TRAVEL_LOG_SUPABASE_PUBLISHABLE_KEY` and `TRAVEL_LOG_DISTANCE_API_URL` and writes `dist-staging`. Its branch named “production” within Pages still serves staging. Its public config could not be independently retrieved during this review.
- The Cloudflare account dashboard required sign-in. Production Pages project existence, custom-domain bindings, assigned Pages hostname, zone/account ownership and registrar access remain unverified.
- Public DNS returned NS `ns1.nameserver.net.au`, `ns2.nameserver.net.au`, `ns3.nameserver.net.au` and apex A `103.42.108.46` (TTL 14400). No apex AAAA, MX, TXT or CAA answer was returned. The existing `_dmarc` TXT is `v=DMARC1; p=none;`. These lookups are a snapshot, not an inventory of the zone.
- The production Supabase dashboard showed Site URL `https://santana-co.github.io/Travel-Log/` and one allowed redirect, `https://santana-co.github.io/Travel-Log/**`. On 3 November, Task #17 verified confirmation required, custom SMTP disabled, no configured email hook and a two-emails/hour limit. Receipt and resets by an ordinary external user remain unverified.
- Signup, password reset and change-email request the current page URL minus query/fragment. Sign-in uses email/password. A recovery session opens the password form and updates the signed-in user's password. Logout uses Supabase sign-out. No server-side application callback is required. Local storage, sessions, theme preferences and the print-report handoff belong to their browser origin. Expect a fresh sign-in on KayWise. Legacy browser-only trips should be synced/checked on the original site before moving users. Never transfer sessions in a URL.

## Proposed sequence and approval points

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
