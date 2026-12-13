# Screely documentation

**Created:** 2026-12-12 15:12 (Asia/Manila) · **Last updated:** 2026-12-13 22:04 (Asia/Manila)

[Phase 3B implementation plan for sponsorship operations](3-architecture/TDD_PHASE_3B_2026-12-13.md), [acceptance checklist](08-testing/PHASE_3B_QA_2026-12-13.md) and [review record](12-change-records/2026-12-13_2036_phase3b-plan.md). Approved for simulated payments only.

[Pricing card benefits and responsive checks](12-change-records/2026-12-13_2204_pricing-benefits.md)

[B1 implementation and verification](12-change-records/2026-12-13_2143_phase3b-simulation.md) · [Proposed ADR-014 and future provider checklist](11-decisions/ADR-014_sponsorship-payments_2026-12-13.md) · [Checkout controls and inventory](01-project/development.md#run-sponsorship-pricing-locally)

[Phase 3A release checks and pricing](12-change-records/2026-12-13_2002_phase3a-release.md)

[Private Worker registration](12-change-records/2026-12-13_1946_core-handler.md)

[Clean Python Worker builds](12-change-records/2026-12-13_1940_pywrangler.md)

[Cold reads and pricing implementation](12-change-records/2026-12-13_1934_api-entrypoint.md)

[Phase 3A cold reads and pricing visibility](3-architecture/TDD_PHASE_3A_COLD_READS_2026-12-13.md)

[Local scheduled handler verification](12-change-records/2026-12-13_1912_local-schedule.md)

[Phase 3A deployment and performance results](12-change-records/2026-12-13_1910_phase3a-verification.md)

[Phase 3A Worker route preparation](12-change-records/2026-12-13_1858_phase3a-routing.md)

[Phase 3A staging payment, quotas and release checks](12-change-records/2026-12-13_1853_phase3a-staging.md)

[Phase 3A tax handling and staging checks](12-change-records/2026-12-13_1828_phase3a-checkout.md)

[Phase 3A shared limits, read performance and Polar sandbox](12-change-records/2026-12-13_1758_phase3a-reliability.md)

[Phase 3A reliability and Polar sandbox design](3-architecture/TDD_PHASE_3A_RELIABILITY_2026-12-13.md)

[Phase 3A local plan review and verification](12-change-records/2026-12-13_1701_phase3a-local-review.md)

[Sponsored-event validation and staging burst check](12-change-records/2026-12-13_1558_burst-limit-verification.md)

[Phase 3A release rehearsal](12-change-records/2026-12-13_1417_rehearsal.md)

[Sponsorship notifications and delivery](12-change-records/2026-12-13_1407_notices.md)

[Private sponsor reporting](12-change-records/2026-12-13_1400_reports.md)

[Catalog sponsorship rotation](12-change-records/2026-12-13_1355_rotation.md)

[Isolated sponsorship checkout](12-change-records/2026-12-13_1350_simulation.md)

[Sponsorship dates and allocation](12-change-records/2026-12-13_1343_reservations.md)

[Sponsorship pricing and campaign review](12-change-records/2026-12-13_1336_campaigns.md)

[Phase 3A design](3-architecture/TDD_PHASE_3A_2026-12-13.md) · [Sponsorship QA](08-testing/PHASE_3A_QA_2026-12-13.md)

[Ownership and claim verification](12-change-records/2026-12-13_1329_app-ownership.md)

| Document                                                                           | Status                |
| ---------------------------------------------------------------------------------- | --------------------- |
| [Master Enterprise Architecture](3-architecture/MASTER-ENTERPRISE-ARCHITECTURE.md) | Architecture baseline |
| [Local development](01-project/development.md)                                     | Current               |
| [Database development](04-database/development.md)                                 | Current               |
| [Frontend Worker configuration](../infrastructure/cloudflare/frontend/README.md)   | Current               |
| [Backend Worker and Hyperdrive](../infrastructure/cloudflare/backend/README.md)    | Current               |

The [Phase 0 initialization report](12-change-records/2026-12-12-phase-0-initialization.md) records what was installed, how the workspace was verified, and which external resources still need configuration.

The [local database verification record](12-change-records/2026-12-12_1511_local-database-readiness.md) covers Supabase startup, pgTAP, and the Worker readiness probe.

The [hosted staging verification record](12-change-records/2026-12-12_1654_hosted-staging-readiness.md) covers the deployed API and its connection to Supabase through Cloudflare Hyperdrive.

The numbered directories follow the architecture's documentation structure. The original master document is linked from `03-architecture/` and continues to live at its original path.

[Phase 1 identity technical design](3-architecture/TDD_IDENTITY_PROFILE_2026-12-12.md) � [Identity verification checklist](08-testing/IDENTITY_PROFILE_QA_2026-12-12.md).

[Phase 1 identity profile change record](12-change-records/2026-12-12_1535_identity-profile.md).

The [staging identity rollout record](12-change-records/2026-12-12_1717_staging-identity.md) covers the foundation merge, deployed Worker versions, and two-account browser verification.

The [identity CI record](12-change-records/2026-12-12_1726_identity-ci.md) covers the automated Supabase sign-in and profile-isolation check in GitHub Actions.

The [persistent identity session record](12-change-records/2026-12-12_1750_identity-session.md) covers profile refresh, session renewal, sign-out, and browser verification.

The [staging identity session rollout](12-change-records/2026-12-12_1806_staging-identity-session.md) records the CI gate, live frontend version, and staging smoke checks.

The [authenticated staging verification](12-change-records/2026-12-12_1820_staging-session-verification.md) records the successful browser reload, session renewal, and sign-out checks.

The [Phase 2 catalog design](3-architecture/TDD_PUBLIC_CATALOG_2026-12-12.md) defines the published-app read paths. The [catalog QA checklist](08-testing/PUBLIC_CATALOG_QA_2026-12-12.md) covers anonymous browsing, pagination, and unpublished records.

The [public catalog change record](12-change-records/2026-12-12_1850_public-catalog.md) records the Phase 2 implementation and local verification.

The [public catalog staging rollout](12-change-records/2026-12-12_2121_staging-public-catalog.md) records the database migration, Worker versions, and signed-out browser verification.

[Developer profiles and submissions design](3-architecture/TDD_DEVELOPER_SUBMISSIONS_2026-12-12.md) · [Submission QA](08-testing/DEVELOPER_SUBMISSIONS_QA_2026-12-12.md).

[Developer profiles and submission verification](12-change-records/2026-12-12_2143_developer-submissions.md).

[Staging developer submissions rollout](12-change-records/2026-12-12_2154_staging-developer-submissions.md) covers the migration, Worker versions, two-account review and cleanup.

[Phase 2 discovery and media design](3-architecture/TDD_DISCOVERY_2026-12-12.md) · [Discovery QA](08-testing/DISCOVERY_QA_2026-12-12.md).

[Developer submissions merge and post-merge checks](12-change-records/2026-12-12_2206_merge-developer-submissions.md).

[Phase 2 discovery implementation and verification](12-change-records/2026-12-12_2229_discovery.md).

[Phase 2 discovery staging rollout](12-change-records/2026-12-12_2250_staging-discovery.md) covers private R2, Worker versions and hosted checks.

[Phase 2 Worker reliability](12-change-records/2026-12-12_2309_worker-reliability.md) documents the CPU and concurrency fixes.

[Worker staging verification](12-change-records/2026-12-12_2330_staging-worker-verification.md) covers the reliability regression and both browser runs.

[Screely landing page](12-change-records/2026-12-12_2357_landing-page.md) covers the homepage gallery and its verification.

[Landing page staging release](12-change-records/2026-12-13_0033_landing-release.md) records architecture alignment, browser checks and rollback for PR #7.

[Reduced-motion footer artwork](12-change-records/2026-12-13_0048_reduced-motion-footer.md) records the static artwork and motion preference checks.

[Reduced-motion staging verification](12-change-records/2026-12-13_0057_reduced-motion-staging.md) records the hosted browser checks and rollback for PR #8.

[Footer video](12-change-records/2026-12-13_0105_footer-video.md) records the MP4 update and motion checks.

[Footer video byte ranges](12-change-records/2026-12-13_0114_footer-video-ranges.md) records the media request handling for Safari compatibility.

[Footer video on staging](12-change-records/2026-12-13_0119_footer-video-staging.md) records the live playback and byte-range checks.

[Footer GIF](12-change-records/2026-12-13_0135_footer-gif.md) records the return to the animated GIF.

[Landing hero design](3-architecture/TDD_LANDING_HERO_2026-12-13.md) and [homepage QA](08-testing/LANDING_HERO_QA_2026-12-13.md).

[Landing hero and gallery theme](12-change-records/2026-12-13_0250_landing-hero.md) records the local implementation and verification.

[Landing zipper design](3-architecture/TDD_LANDING_ZIPPER_2026-12-13.md) covers the black introduction and khaki screen library.

[Landing zipper verification](12-change-records/2026-12-13_0348_landing-zipper.md) records the responsive layout, gesture checks and Worker results.

[Seven-section introduction](3-architecture/TDD_LANDING_STORY_2026-12-13.md) records the storyboard, interactions and image sources.

[Landing story verification](12-change-records/2026-12-13_0429_landing-story.md) covers the responsive frames, browser checks and local Worker.

[Fitted black footer](12-change-records/2026-12-13_0438_black-footer.md) records the introduction spacing and library checks.

[Transparent credits](12-change-records/2026-12-13_0447_footer-credits.md) covers the artwork overlay and mobile layout.

[Landing page icons](12-change-records/2026-12-13_0513_landing-icons.md) covers the two header logos and the favicon.

[Concealed zipper](12-change-records/2026-12-13_0542_concealed-zipper.md) covers the folding reveal and the return through the Screely logo.

[Redesigned landing page on staging](12-change-records/2026-12-13_1144_landing-staging.md) records the PR #9 rollout, catalog test correction, hosted checks and rollback version.
