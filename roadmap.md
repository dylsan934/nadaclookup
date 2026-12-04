# Roadmap

## December 2 stalled-publication repair
- [x] Diagnose the first automatic Wednesday run: download, validation, comparison and digest all completed, the final publication step failed and nothing retried it, so the site stayed on November 25
- [x] Retry the same verified publisher through the managed schedule; December 2 published with 30,157 NDCs and is live
- [x] Make the publication step write only prices that differ from searchable history (migration 0010) so it finishes well inside the job's time window
- [x] Add a six-hourly safety-net invocation of the same verified publisher so a failed Wednesday run recovers on its own
- [x] Report the real database reason for a failed publication attempt instead of "Unknown error"; 72 tests pass
- [ ] Confirm the first fully unattended run publishes December 2026-12-09 06:00 UTC (blocker: time)
- [ ] Publish so the improved failure reporting reaches the live server logs (blocker: publishing decision)

## Verified weekly scheduler cutover
- [x] Build authenticated automatic orchestration for detection, exact CMS validation, chronological comparison, preview preparation and all-or-nothing publication
- [x] Publish October 28 through November 25 in order only after each release passes every readiness, freshness and consistency safeguard
- [x] Connect the Wednesday 06:00 UTC schedule to the verified publisher and pause the unsafe legacy import/alert handoff without sending email
- [x] Run 68 tests, typecheck and production build; verify five scheduled callbacks, the live schedule, November 25 snapshot and zero email activity

## November stalled-publication diagnosis
- [x] Audit scheduler, detected releases, attempts and partial writes without changing live data
- [x] Dry-run exact October 28, November 4 and November 11 CMS snapshots chronologically and run existing invariant tests; 57 passed
- [x] Prepare root cause, proposed durable retry/timeout repair, rollback and public wording for review
- [x] Implement reviewed durable attempts, isolated validation, timeout display, sanitized failures and immutable Movers; 63 tests passed
- [x] Verify private admin table and exact CMS staging/comparison through real signed-in controls; three missing releases await review, public October 21 unchanged
- [ ] Finalize missing releases, restore corrupted October 21 derived Movers and connect scheduler orchestration (blocker: separate live finalization/deployment/scheduler authorization)

## October 21 published-release consistency
- [x] Inspect current ingestion, publication, search, drug pages and public statistics; confirmed October 28 raw data versus October 14 pointer and unlinked legacy Movers
- [x] Prepare a non-destructive release-selection repair and October 21 versus October 14 backfill plan; 30 existing safety tests passed
- [x] Implement shared published-release reads, readiness gates, rejected-count accounting and invariant report; all 57 tests pass, preview compilation OK
- [x] Finalize exact October 21 CMS snapshot versus October 14: 30,095 rows, 28,712 comparable changes; real retry idempotent, no alerts/emails queued
- [x] Verify exact homepage/Movers processing labels and signed-in search → drug → calculator prefill; all public release dates October 21
- [ ] Publish repaired price readers and cut over automatic orchestration (blocker: separate explicit publish/scheduler authorization; hosted app remains old)
- [ ] Finalize October 28 if requested (blocker: approval for subsequent release; artifact verified read-only, remains processing)
- [ ] Verify admin table presentation (blocker: existing admin page blank/redirected; authenticated repair functions and public flow verified independently)

## Agent integrations
- [x] Add OAuth-protected exact-NDC lookup and account watchlist tools, plus browser search-page tools
- [x] Verify generated two-tool catalog, 11 regression tests, signed-out consent return, invalid requests, approve/deny, already-authorized redirects and real account watchlist/exact-NDC reads; build OK
- [ ] Verify hosted login/signup return and assistant connection after republishing (blocker: publication; local OAuth provider calls require a canonical-origin test bridge, and native WebMCP is unavailable in the test browser)
- [ ] Republish agent integrations (blocker: user publishing decision; no publishing authorization given)

## Weekly data-finalization audit and repair
- [x] Inspect existing imports, schedules, available logs, Movers SQL, public labels and digest flow
- [x] Download and compare September 30, October 7 and October 14 CMS releases read-only
- [x] Run existing tests and present evidence, proposed changes, backfill and public wording
- [x] Implement durable stages, consecutive-release comparison, private digest preparation and 11 pipeline/parser regression tests
- [x] Apply additive migrations and backfill September 30 baseline, October 7 and October 14 chronologically; preserve all existing searchable pricing values
- [x] Verify corrected homepage and Movers after cache invalidation; 19 regression tests passed, preview healthy
- [ ] Activate automatic weekly orchestration and publish the public changes (blocker: explicit deployment permission; existing cron targets intentionally unchanged)
- [ ] Release accurate saved-drug email notifications (permission received; verify finalized-release safety before sending; historical preparations remain permanently preview-only)

## Email accuracy safeguards
- [x] Audit existing send paths, finalized data, duplicate prevention and recipient eligibility: legacy digest skips zero-change weeks; legacy alerts bypass finalized runs, preferences and shared sending safeguards
- [x] Pause legacy weekly digest schedule, preserving its Wednesday 14:00 UTC configuration
- [x] Add finalized-release preview, activation cutoff, private recipient eligibility, event identities, atomic queue handoff and delivery-time rechecks
- [x] Verify 29 accuracy/pipeline checks and authenticated read-only preview: seven saved drugs blocked as historical; zero events, zero queued messages, activation unset
- [ ] Verify private preview displayed in the admin page and delivery end-to-end (blocker: admin page renders blank in browser despite direct authenticated preview succeeding; live queue must stay empty until this passes)
- [ ] Retire unsafe legacy saved-drug sender (blocker: platform requires migrated app published and verified first; existing sync still invokes it)
- [ ] Activate future-release alerts and connect automatic trigger (blocker: publishing/scheduler permission; activation remains unset and no historical catch-up allowed)

## SEO architecture fix via TanStack Start migration
- [x] Audit current routing/metadata/canonical/robots/sitemap
- [x] Preflight build check (green)
- [x] Run migrate-to-tanstack (Steps 0–10) — preview only, no publish
- [x] Centralized per-route SEO (title, description, canonical, robots, OG, JSON-LD) served in initial HTML
- [x] Calculator: index,follow (remove noindex); private pages stay noindex
- [x] One H1 per page; homepage hero H1 only on homepage
- [x] Drug pages: metadata from normalized drug record (no %-encoded placeholders)
- [x] Validate initial HTML for /, /reimbursement-calculator, /movers, /blog/nadac-vs-wac-explained, one drug page, one private page (title, description, canonical, robots, H1 count, content, sitemap presence, status)
- [x] Sitemap matches canonical URLs (sitemap.xml + static + drug sitemaps preserved, served 200)
- [ ] Report results; user publishes manually (blocker: user decision to publish)
