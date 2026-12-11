# SkinBid RYU — Codex handoff (2026-12-02)

## Project
Existing CS2 skin collection and marketplace prototype. Production: https://skinbid-ryu-production.up.railway.app/ ; repository: komeeta99-commits/skinbid-ryu. Continue from beta/ryu-release-prep (draft PR #7), not main. Vanilla HTML/CSS/JS and Node 22 + SQLite, Docker deployment on Railway. No new framework needed.

## Product and approved design
Russian-first interface; mobile-first, desktop responsive. Preserve original RYU Japanese/noir identity, integrated logo and illustrations. Approved Soft Premium Gaming: warm graphite #1c1c20, surface #28282d, muted rose #a15e59, copper #d4b68f, off-white #f1ede7. Rounded controls, calm flat surfaces, restrained borders and motion; preserve profile customization. Read AGENTS.md, .agents/skills/ryu-ui-ux/SKILL.md and design-system/skinbid-ryu/MASTER.md before editing UI.

## Implemented and status
- Steam OpenID session, inventory, market price lookup, float and pattern when Steam provides them, 2D zoom and optional external Inspekt 3D viewer.
- Free, nonredeemable demo auction: server-owned timer, history and read-only admin panel in beta.mjs and /beta. No payments, prizes, skin transfer or withdrawals.
- SQLite session token hashes and nonce replay protection; persisted sessions require a mounted database file.
- Soft redesign implemented; automated checks for commit d72e5c6ca33ef96fff7b61c65a0c84d3b0b47ae5 passed (run 46888516171).
- Latest functional commit 67a419657e3fb319465a134ce0f5ab6dfbf0cba3 adds server-scoped favorites for owned inventory, estimated subtotal with coverage, top quoted items, sorting and seven-day observations of actual Steam quotes. CI run 46890149718 was still running when this handoff was written. Verify current results; do not assume pass.
- Existing homepage still contains browser-local concept/demo features. Do not present them as real transactions.
- Production has not been updated with beta. Railway persistent volume and admin allowlist not configured.

## Next tasks (in order)
1. Review current branch, CI failures and existing frontend/backend code. Run npm run check and browser smoke tests (tests/ryu-preview.mjs with Playwright). Add targeted tests for authenticated favorites, error states, price sorting, ownership isolation and price history. Fix defects before merging. Review security and database retention; keep secrets out of repo.
2. Prepare isolated staging deployment and durable SQLite file via RYU_BETA_DB_PATH. Verify file permissions, persistence after restart, session handling, backup/restore and admin allowlist. Do not create billable resources or change production without owner approval.
3. Improve quote analytics: display a real chart from stored observations, source/time/coverage, handle gaps and comparable quote types. Never fabricate sales data, history, prices, or 3D availability. Add opt-in price alerts with controlled upstream polling later.
4. Refine mobile and desktop profile, inventory and catalog; achievements may be cosmetic and nonmonetary. Build admin moderation and operational logs with role checks.
5. Telegram Mini App: use shared backend, validate Telegram initData server-side, account linking and native WebView testing. Owner must configure bot token securely, never commit it.
6. Release checklist: functional and security review, real device QA, rollback, privacy and legal review. Keep real funds, prizes and trading disabled pending separate approval and compliance assessment.

## Workflow
Node >=22. npm run check; npm start. Inspect workflow .github/workflows/ryu-preview.yml. Browser tests at 320, 390 and 1440 widths; use more real-device/viewport checks as needed. Work from beta, commit in separate branch/PR, report exact files, tests, screenshots and known blockers in Russian. Do not deploy or merge into main until explicitly approved. See BETA-RELEASE.md for environment details.

## Continuation: beta hardening (2026-12-02)

Work branch: `beta/ryu-beta-hardening`, based on `d578b70`. Original pending CI
46890149718 is now confirmed successful. Priority 1 fixes cover expired-session UI,
dynamic quote sorting, retrying price checks, seven-day physical quote cleanup,
quote-kind schema migration, private DB permissions and bounded inventory cache.
Added a real observation chart with gaps, separate median/lowest series and an
accessible data table. Fixed inherited mobile hero height specificity conflict.

`npm run check` now also checks inline homepage JS and runs HTTP integration tests.
Playwright is pinned in the lockfile; CI handles beta branches and pull requests.
`scripts/backup.mjs` creates an exclusive, integrity-checked SQLite snapshot.
See BETA-RELEASE.md for restore/rollback and outstanding public-beta gates. No
production deploy, main merge, paid staging resource or real Steam trade performed.

Verified continuation: 7 checks pass on Node 22.23.5; Playwright passes at all five
viewport sizes. Screenshots reviewed for desktop and 320/375/390px mobile. Full
verification and unresolved release gates: BETA-VERIFICATION.md.

Follow-up site audit: production guest flows checked at 320/390/1440px. Mobile hero
text still overlaps on production; local fix is not deployed. Local follow-up
hardens corrupted demo storage, escapes history text, handles beta connection
recovery/admin denial and supports HEAD for static routes. `npm run test:browser`
now includes edge-preview.mjs. `npm run test:live` is an opt-in guest-only audit.
See the appended section of BETA-VERIFICATION.md for evidence and limitations.

Staging now exists: https://skinbid-ryu-beta-staging.up.railway.app/ — separate
Railway project, one 500 MB `/data` volume, app pinned to verified `4d0a97d`.
Deployment SUCCESS and health 200 observed. Both remote CI runs for that revision
passed. Draft PR #8 is open against beta/ryu-release-prep. See BETA-RELEASE.md for
IDs and the volume-permission bootstrap. Still no main merge/production deploy.
Next: owner Steam login on staging, then authenticated restart/persistence test,
remote backups/restore, real-device QA and release review. Admin allowlist empty.

## Selected Spotlight implementation (2026-12-03)

The owner explicitly replaced the previous art direction and selected the third
Spotlight concept. Branch `design/ryu-spotlight` starts at `3945174`; source visual
is saved at `design-system/skinbid-ryu/references/spotlight-selected.png`. This
selection supersedes Soft Premium Gaming for this design branch. Homepage,
navigation and catalog now use cinder, ivory, pale citrine, local Manrope and
Unbounded fonts. Existing personalized profile themes and Steam journeys remain.

One local CSS foundation replaces the stacked global themes. Raster concept art,
fonts and library icons are in `public/`; `/assets/` serves only startup-indexed
regular files and is packaged in Docker. Homepage timer/points read the actual
`/api/beta/state`; unavailable data clears stale values. The old browser-local
simulation is preserved in a labelled disclosure. No economic values were reset.

Node 22: `npm run check` passed 7 tests; `npm run test:browser` passed both scripts
at 320/375/390/430/1440 widths. Additional 768/1024 screenshots checked. Tested
carousel/focus, inspect, catalog, Steam dialog, mocked authenticated inventory,
favorites, prices/history, expired session, corrupt storage, demo offline recovery,
asset HEAD/MIME and traversal rejection. See `design-qa.md` for visual iterations.
Current screenshots are in ignored `artifacts/`. Live Steam login and physical
mobile devices remain unverified. `/beta` retains its existing functional design.

Owner-only Cloud preview runs on configured HTTP port 3000 with an in-memory demo
database. This is a review build, not a durable staging deployment. Existing
Railway staging and production remain unchanged; no main merge or deployment.

## Reliable design review URL (2026-12-03)

The owner could not open the owner-only Cloud preview (503 / ChatGPT sign-in).
Do not send that temporary URL again for design review. The verified Spotlight
build is now deployed to the **existing isolated Railway staging**:
https://skinbid-ryu-beta-staging.up.railway.app/

- Source: remote `beta/ryu-spotlight`, pinned app commit
  `d11357030fed8c8da3de3fdf11abf8a8711eec8d`.
- GitHub CI 47043753698: SUCCESS, all checks and browser journeys passed.
- Railway deployment `9a04332a-8fee-453f-b1ab-59e4498afe35`: SUCCESS.
- Same service, /data volume, resource caps, secrets and sleep setting. No new
  service/volume and no change to production. Draft design PR #10 targets the
  hardening branch: https://github.com/komeeta99-commits/skinbid-ryu/pull/10.
- External HTTPS homepage and /health returned 200 using the configured trusted
  HTTP client. Managed Chrome opened the public URL without ChatGPT login and
  verified carousel, collection, Steam dialog and loaded /beta data. All visible
  art/icons completed loading. Screenshot: /workspace/shared/ryu-staging-live.jpg.
- Standalone Playwright's external attempt stopped on ERR_CERT_AUTHORITY_INVALID
  in the Cloud test browser; no certificate bypass was used. Hosted interactions
  were verified in managed Chrome instead; the five-size browser suite passed CI.
- Production deployment remains `728a3be3-f487-46ca-b9dc-87d8ca08f211` on main.
  Real Steam login and authenticated persistence/device release gates remain.

## Printstream-inspired display option — 2026-12-03

The owner requested a style inspired by CS2 «Поток информации» (Printstream).
Branch `beta/ryu-printstream` adds a cool graphite/white Pearl palette, restrained
iridescent CTA fill and monospace editorial details. Existing composition, item
artwork, account data and economic settings are retained. First-time Pearl users
see Monochrome; saved account selections are preserved.

Shared palette/fonts now live in `public/theme-tokens.css`. The tiny external
`public/site-theme.js` validates two preferences (`printstream` and `spotlight`),
sets the theme before paint, and safely persists only `ryu-site-theme`. Main menu
«Ещё → Оформление» and /beta have a labelled selector. Profile customization stays
separate. Public JS has a nosniff-compatible MIME; /beta CSP permits self-hosted
CSS so the shared palette loads while scripts/forms/frames remain self-scoped.

Local Node 22 checks (7 tests) and both browser scripts passed. Browser coverage
now includes default/invalid theme fallback, preference persistence, shared beta
palette and beta theme switching after reload. Desktop and 320/390/768/1024
captures were inspected; tablet hero captions were moved below artwork to avoid
overlap. See the latest `design-qa.md` section for comparison and evidence.
Use the existing public Railway staging for review after remote CI passes and
this branch is deployed; do not send the owner-only Cloud preview. No production
rollout or new paid resources is authorized by this styling task.

Printstream rollout completed on existing staging: pinned application commit
`895e740e12bc3765538e01c2912aa39363cfeaa2`, Railway deployment
`fe52f794-7bac-4bd8-b31a-3156b9d9608a` observed SUCCESS. GitHub CI runs
47137751493 (initial theme) and 47138977610 (laptop fix) both passed. Draft PR #11
is stacked on beta/ryu-spotlight. No production config/deployment change.
Managed Chrome verified both theme choices, Spotlight persistence after reload,
Printstream on /beta with loaded self-hosted CSS, and the final 1180px hero fix.
All inspected images loaded; no app console errors or page overflow observed.
Latest hosted screenshot: `/workspace/shared/ryu-printstream-live.jpg`.
Review link remains https://skinbid-ryu-beta-staging.up.railway.app/ — choose
«Ещё → Оформление → Поток информации» if a previous Spotlight preference is saved.


## Light Printstream correction — 2026-12-04

The owner requested matching the real white/black pearlescent finish after seeing
the USP-S reference. `beta/ryu-printstream-light` corrects the earlier dark
approximation: white ceramic canvas, graphite text/buttons, subtle static pearl
hero reflections and small plus mark. Original skin artwork and composition stay.
Spotlight remains a saved display option. Shared tokens cover /beta, forms and
icons; personalized profile themes are isolated inside their own dark surface.
Price charts adapt to the surface and distinguish series by solid/dashed lines
as well as color. Original observation data and gaps remain intact.

Local Node 22 browser suite passed both scripts (320/375/390/430/1440). Additional
1440/1212/390/320 captures cover the Monochrome and Glacier hero variants.
Reviewed login, profile and chart captures; no overflow or actionable visual
issue remains. No Steam/auth/inventory/API or balance behavior was changed.
Hosted rollout and CI evidence follow after completion. Production remains gated.


Light Printstream hosted verification (2026-12-04): application commit
`c328749d50cf97eff88854b7ad07af402db683d7`, draft PR #12, CI
https://github.com/komeeta99-commits/skinbid-ryu/actions/runs/47279734351
observed success. Node 22 check passed all 7 tests; both browser scripts passed.
Railway staging deployment `4eb9a2bc-a12b-441d-9bb2-19c3aab371c7` observed
SUCCESS. Only the existing staging source branch and pinned commit were changed;
its one volume, limits, secrets and mount configuration were retained.

Managed Chrome verified the public homepage, loaded art, no horizontal overflow,
white background rgb(247,248,250), Spotlight preference after reload, and the
same light theme on /beta with loaded server state. No application console error
was observed (extension metadata errors excluded). Final screenshot:
`/workspace/shared/ryu-printstream-light-live.png`. Permanent review URL:
https://skinbid-ryu-beta-staging.up.railway.app/

Production remains main, deployment `728a3be3-f487-46ca-b9dc-87d8ca08f211`,
with no staged changes. Live Steam login and physical-device validation remain
release gates; this styling task does not claim either was completed.


## Real CS2 catalogue — 2026-12-10

The owner requested replacing fictional concepts with real skins. Branch
`beta/ryu-real-skins` replaces all four active images and names with M4A1-S,
USP-S, AWP and Desert Eagle Printstream. Original transparent 1024x768 Steam
economy images are cached under `public/skins`; source URLs, catalogue IDs,
paint indices, collections and SHA-256 hashes are in `skins/sources.json`.
Metadata was checked against ByMykel/CSGO-API. No generated replacement art.

Hero labels distinguish the four weapons, catalogue filters include pistols,
Russian finish search works, and inspection shows real collection/rarity/paint
index with a Steam Market search link. Float/wear/price are unspecified because
these are catalogue previews, not specific inventory items or sale offers.
Legacy studio-image cropping was removed. Light inspection headings/data/link
contrast and close-button header were fixed using existing shared palette tokens.

Local check: 7 tests passed. Both browser scripts passed, including all five
existing viewports, real image loading, pistol/rifle filters, Russian search,
inspection metadata/link, and restored legacy demo settings without changing
wallet/bank/spent. Additional four-image sweeps at 1440/1212/390/320 passed;
inspected desktop/mobile catalogue and modal top/bottom captures. CI/hosted
verification will be recorded after deployment. No production authorization.

Real-skin staging rollout completed: app `7174947b9a09f3b49ad7cab30abfcf096b703e1c`,
draft PR #13, Node 22 CI 48612492003 observed success. Railway deployment
`198ad9c0-4180-4c99-a840-12764688f34e` observed SUCCESS. Only staged source
branch/commit changed; no new resources, volume or variable edits. Managed Chrome
verified all four 1024px images, AWP metadata/Steam link, no overflow and no
application console errors. Hosted screenshot:
`/workspace/shared/ryu-real-skins-live.png`. Permanent review URL unchanged:
https://skinbid-ryu-beta-staging.up.railway.app/
Production read-back: main, deployment `728a3be3-f487-46ca-b9dc-87d8ca08f211`,
no staged changes. Live Steam login/physical-device release gates remain open.


## Half catalogue expansion — 2026-12-10

Owner clarified: add half of the full CS2 skin catalogue, not personal inventory.
Branch `beta/ryu-expanded-catalog` adds a deterministic offline snapshot of 1,123
of 2,246 unique weapon/finish entries (no separate wear/StatTrak/souvenir variants).
Per category: rifles 245, pistols 220, knives 348, gloves 47, SMGs 152, heavy 108,
equipment 3. Four existing Printstream finishes remain featured on the homepage.
Source/selection/source SHA-256 are in `public/skins/catalog.json`; reproduce via
`node scripts/import-catalog.mjs INPUT_JSON`. Categories interleave in the default
order after the four featured finishes. No invented prices or sale availability.

`public/catalog.js` lazily fetches the 616KB metadata only when a catalogue/saved
view opens. Pages contain at most 24 cards. Search, category/weapon/rarity filters,
alphabetical sort, reset, pagination and account-scoped browser favorites use
stable catalogue IDs. Extra filters collapse on phones; category chips scroll
inside their row. Direct review route: /#catalog, including signed-in reload.
The full catalogue opens metadata inspection rather than simulated lots. Existing
four local demo lots, balances and server demo remain separate and preserved.

Four featured images stay local; other Steam images load lazily from the verified
Steam CDN path, with an unavailable-preview fallback. No arbitrary image proxy,
third-party executable scripts or live upstream metadata dependency. API strings
are rendered as text and inspect URLs are constructed/allowlisted. JSON MIME added
to public static assets. Async owner/mount guards discard a late old-account load.

Local check: 8 tests; original five-size browser smoke/edge checks and new catalogue
journey passed. New coverage: half/unique/source data, page limit, search/filters,
retry, invalid image URL rejection, image failure, favorites reload, no duplicate
IDs, unchanged demo values and logout during metadata loading. Additional actual
Steam image QA at 1440/390/320 includes gloves/inspection; screenshots reviewed.
Remote Node 22 CI and existing staging rollout evidence follow after completion.
Production and live-auth release gates remain unchanged.

Expanded catalogue hosted release complete: app commit
`56ba2c1a75603a504073feb360fef9367c955740`, draft PR #14, Node 22 CI
48617306617 observed success (8 tests and all three browser scripts). Railway
`0a1bf4c0-d377-4757-8f31-04904b00b114` observed SUCCESS. Only existing staging
source branch/commit changed; no resource, variable or volume changes.

Managed Chrome verified /#catalog after reload: count 1,123, bounded 24-card DOM,
47 gloves, original remote Steam glove previews loaded, second page 25–47 and
AK-47 search (37 results), reset, no overflow and no app console errors.
Public review: https://skinbid-ryu-beta-staging.up.railway.app/#catalog
Hosted viewport evidence: `/workspace/shared/ryu-expanded-catalog-live.png`.
Desktop QA overview with original Steam images (same application version):
`/workspace/shared/ryu-expanded-catalog-overview.png`.
Production read-back stayed main / 728a3be3-f487-46ca-b9dc-87d8ca08f211, no patch.


## Printstream image framing — 2026-12-11

Owner reported that Printstream images looked too small. The original 1024x768
Steam PNGs contain substantial transparent padding (visible weapon width about
35–48% of the source). `public/skin-art.js` frames the four unchanged original
images using their measured alpha bounds, fitted with a small margin. Resize
observation keeps the framing correct on viewport/layout changes and releases
removed frames. Main hero, selector thumbnails, catalogue and catalogue inspector
share the framing. Other catalogue images and owned-inventory rendering stay.

Hero art has its own responsive area with captions separate. Inspector zoom/pan
applies to the fitted layer; initial fit and user zoom are independent. Source
files, names, prices/absence, favorites and demo values are unchanged.

Local check passed 8 tests; all three browser scripts passed. Browser smoke now
measures the actual nontransparent PNG pixels through Canvas: they must remain
inside their frame and fill more than 88% of one frame axis (target 92%). Checks
cover hero/thumbnails/catalogue at five viewports and inspect zoom/reset. Additional
all-four hero sweep at 1440/1212/390/320 passed; screenshots and normalized
before/after `artifacts/printstream-scale-comparison.png` were opened/reviewed.
Exact-commit CI and hosted rollout follow. Production remains unchanged/gated.

Printstream framing rollout completed: app
`26fde736b95cc61ecc62b80da1cbc13880c0568b`, draft PR #15, Node 22 CI
48722113181 observed success (8 tests and all three browser scripts). Railway
`b2577db5-b274-4b0a-a6b2-e91e4391a5c4` observed SUCCESS. Only the existing staging
source branch/pinned commit changed. No infrastructure, volume or variable edits.

Managed Chrome verified five fitted homepage images, fitted catalogue's four
Printstream items within the 1,123-entry catalogue, loaded original images, no
overflow, inspector zoom 1.4x/reset 1x and no app console errors. Final hosted
screenshot opened/verified: `/workspace/shared/ryu-printstream-large-live.png`.
Review link: https://skinbid-ryu-beta-staging.up.railway.app/
Production read-back stayed main / 728a3be3-f487-46ca-b9dc-87d8ca08f211, no patch.

## Real catalogue 360° studio — 2026-12-11

Branch `beta/ryu-inspect-360` builds on the verified Printstream framing branch.
`public/inspect-studio.js/css` own a light responsive catalogue dialog: real
ChainSkins WebGL2 embed by definition/paint index, max render quality, camera
reset/autospin, full-screen control, explicit sample Float/Pattern, fitted Steam
photo mode and timeout/error/WebGL-unavailable recovery. Only the public sample
metadata goes to the provider, never Steam sessions/inventory. Origin AND source
of every provider message are checked; stale iframe windows are discarded;
closing/replacing the dialog removes the viewer and listeners. Personal inventory
inspection/auth/prices/demo remain separate and unchanged.

Importer/snapshot now include original weapon definition indices for all 1,123
entries. No selection/order/count change. Provider coverage is not guaranteed
for every finish: the photo fallback is intentional. All four featured Printstream
models emitted real `cs3d:loaded` events in WebGL browser QA. Separate protocol
fixtures test controls, untrusted messages, timeout, errors, retries and cleanup;
these fixtures are not visual/3D evidence. Shared Chrome lacks WebGL, so its live
review checks photo fallback. Genuine 3D screenshots use headless Chromium and
TLS-validating curl transport for the provider's public assets (browser CA trust
in this Cloud image differs). No certificate verification was disabled. Physical
phones, live Steam login and exact owned-item 3D remain unverified.

Local validation: 8 Node tests and all four browser scripts passed. Additional
real-scene quality/rotation review and exact-commit CI/staging rollout follow.
Production remains unchanged; do not merge/deploy main without authorization.
