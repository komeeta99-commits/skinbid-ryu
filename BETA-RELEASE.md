# RYU beta — release preparation

- The original RYU homepage, local concept gallery, Steam inventory and skin inspection remain intact. A compact entry opens the server demo at /beta.
- Free demo: no purchased points, deductions, prizes, cash or skins. Server round begins on the first offer; the deadline resets to 20 seconds on each accepted higher offer, with a five-minute round cap. These are test defaults, not approved commercial auction terms.
- Steam OpenID session is reused. Login from /beta returns to /beta; sessions and replay protection survive restart when a persistent SQLite file is configured. Never disclose Steam credentials.
- SQLite stores rounds, history and audit events. Default :memory: is temporary. Configure RYU_BETA_DB_PATH on a persistent test volume; set RYU_BETA_ADMINS to approved comma-separated Steam IDs for read-only admin access. The persistence test reopens a local file; Railway volume has not been provisioned.
- Browser preview tests include 320, 390 and 1440 pixel viewports, demo guest state, navigation and existing profile/catalog flows.
- Remaining: full visual integration across all tabs, Telegram authentication and native WebView verification, security and operational review, commercial compliance. No production deployment or real payments.

- Session tokens are stored as SHA-256 hashes, not plaintext. Expired sessions and replay nonces are removed; logout revokes the stored token. The file-backed session and nonce restart behavior is covered by a test. Keep RYU_AUTH_SECRET stable via a server-side secret for in-progress login callbacks. Production volume permissions and live Steam login remain unverified.

- Collector tools: account-scoped favorites for owned Steam inventory items, price sorting and priced-item subtotal with coverage, top three quoted items, and hourly observed USD quotes from Steam price requests (last seven days; no invented historical data or sales history). Storage requires a persistent file. No background monitoring, push alerts or other-market integrations yet.

## Isolated staging runbook (2026-12-02)

Release candidate is on `beta/ryu-beta-hardening`, based on `d578b70`.
Do not merge or deploy this candidate to production without owner approval.

Use Node >=22.16 (SQLite backup API); Docker uses current Node 22. Install test
packages with `npm ci --ignore-scripts`. Run `npm run check`, install the pinned
Playwright Chromium with `npx --no-install playwright install chromium`, then
`npm run test:browser`. The Steam fixture is imported only by the HTTP test's
child process; never set `NODE_OPTIONS` to load it in staging.

For a separate staging service, configure:

- `PUBLIC_URL`: exact HTTPS origin of staging, without a path.
- `RYU_BETA_DB_PATH`: e.g. `/data/ryu-beta.sqlite` on a dedicated persistent volume.
- `RYU_AUTH_SECRET`: stable random server secret, stored in the host's secret manager.
- `RYU_BETA_ADMINS`: explicitly approved Steam IDs only; empty by default.
- `STEAM_WEB_API_KEY` and `INSPEKT_PUBLIC_KEY`: optional, configured securely.

The runtime user must own the data directory. Restrict its permissions to 0700;
the app creates/restricts the database to 0600 and fails startup on permission
errors. Do not mount the production database. Do not expose the database or backups
as web assets. `/health` confirms process readiness, not Steam connectivity.
Expired session hashes/nonces and observations older than seven days are physically
removed. Observations retain the first quote per name/hour/kind. Demo history,
user names and favorites currently have no automatic deletion policy: agree a
retention/deletion policy before inviting public testers. No background Steam
polling, payments, prizes, skin transfer or withdrawals are enabled.

### Backup, restore and rollback

Create a consistent SQLite snapshot while staging is running:

```sh
node scripts/backup.mjs /data/ryu-beta.sqlite /secure-backups/ryu-beta-YYYYMMDD.sqlite
```

The command refuses to overwrite a file and checks SQLite integrity. A backup
contains personal data and session hashes; keep it private. To test restoration,
stop the isolated staging service, point `RYU_BETA_DB_PATH` to a separate restored
copy owned by the runtime user (0600), and restart. Confirm favorites, demo history,
sessions and quotes before accepting new traffic. Never restore over a running DB.
Keep the pre-upgrade snapshot when applying the quote-kind migration. To roll back,
stop staging, restore that snapshot and the previous code image together. Restoring
sessions also restores their then-current revocation state; for an incident,
invalidate stored sessions before reopening access.

### Verification and remaining release gates

Local checks cover authenticated HTTP ownership, CSRF, invalid/oversized bodies,
admin denial, logout revocation, restart, backup restoration, schema migration,
quote retention, favorites errors, dynamic price sorting, session expiry and chart
gaps. Browser checks capture 320, 375, 390, 430 and 1440 widths; Steam responses
are fixtures, not a live-account test. Original upstream CI run 46890149718 passed.

Still required before public beta: approved staging resources and persistent volume,
live Steam login/callback and restart on that host, scheduled protected backups,
real iOS/Android QA, operational monitoring and privacy/legal review. Telegram
Mini App and price alerts remain later work, requiring bot configuration and
separate device validation. The admin interface remains read-only. This candidate
is not certified as a public beta release.

## Staging provisioned — 2026-12-02

- URL: https://skinbid-ryu-beta-staging.up.railway.app/
- Separate private Railway project: `skinbid-ryu-staging` (`0ac05882-01ad-43e9-9198-03ec7ac969d8`).
- Environment: `staging` (`59201697-1c81-4cb7-b062-e1053b39941b`).
- Service: `skinbid-ryu-beta` (`c5d1ff03-75c6-4c48-a655-13ee10b21f93`).
- Deployment: `41f85bb4-924d-4a78-81e9-6f3d14bef3e8`, observed SUCCESS.
- Source pinned to `4d0a97d3c5d3a862f69d4deb53b85289ab7ce64a`; later pushes do not automatically deploy.
- Exactly one 500 MB volume: `dc0d39e4-d6ae-4816-b7cc-017fa59c1589`, mounted at `/data` in `iad`.
- App memory limit 0.5 GB, 1 vCPU, sleeping enabled, `/health` healthcheck, bounded restart attempts.
- Fresh staging-only auth secret configured; no production secrets or data copied; admin allowlist empty.
- Railway mounts volumes as root. The staging start command sets `/data` ownership to UID/GID 1000 and mode 0700, then uses `su` to run Node as the image's `node` user. `RAILWAY_RUN_UID=0` is used only for that startup permission step. Do not remove the privilege drop.
- CI for application revision: push run 46896753464 and PR run 46896804778 both SUCCESS.
- Draft review: https://github.com/komeeta99-commits/skinbid-ryu/pull/8 (targets the existing beta preparation branch; nothing merged into main).

Production project/service/domain remain unchanged. Live Steam login, authenticated
restart persistence, remote backup/restore and real-device QA still need verification.
Provider-managed manual/scheduled backups require Pro; no plan upgrade is authorized
or performed. Do not announce public-beta readiness before these gates pass.

### Spotlight review deployment — 2026-12-03

The existing staging now serves the selected Spotlight design at
https://skinbid-ryu-beta-staging.up.railway.app/ without a ChatGPT account gate.
App source is pinned to `d11357030fed8c8da3de3fdf11abf8a8711eec8d` on
`beta/ryu-spotlight`; CI run 47043753698 and Railway deployment
`9a04332a-8fee-453f-b1ab-59e4498afe35` both succeeded. Existing volume, limits,
secret configuration and sleep setting were retained. No production changes.
The earlier `4d0a97d` build remains available as a rollback target. Do not use the
owner-only Cloud preview as the main link for phone/design review.

### Printstream display option — 2026-12-03

Existing staging now includes the requested Printstream-inspired Pearl theme and
selectable Spotlight fallback. App pinned to
`895e740e12bc3765538e01c2912aa39363cfeaa2` on `beta/ryu-printstream`; Railway
`fe52f794-7bac-4bd8-b31a-3156b9d9608a` SUCCESS, CI 47138977610 passed. Public
Chrome verification completed for theme switching/reload, beta CSS and the final
small-laptop layout. Same review URL, existing disk/limits/secrets/sleep setting;
production untouched. Display preference is at «Ещё → Оформление» and on /beta.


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


Real-skin review update (2026-12-10): staging pins 7174947, CI 48612492003
passed, Railway 198ad9c0-4180-4c99-a840-12764688f34e SUCCESS. Four genuine Steam
Printstream catalogue previews replace fictional concepts; ownership/price/Float
are not implied. Draft PR #13. Production and live-auth release gates unchanged.


Expanded catalogue review (2026-12-10): 1,123/2,246 unique finish entries,
24 per page. Staging pins 56ba2c1; Node 22 CI 48617306617 passed 8 tests and all
three browser scripts. Railway 0a1bf4c0-d377-4757-8f31-04904b00b114 SUCCESS.
Review route: /#catalog. Draft PR #14. Existing demo, production and remaining
live-auth/physical-device gates unchanged.


Printstream framing correction (2026-12-11): staging pins 26fde73, CI 48722113181
passed 8 tests and all three browser suites; Railway
b2577db5-b274-4b0a-a6b2-e91e4391a5c4 SUCCESS. Preview images fit their visible
pixels without changing original art, catalogue content or demo state. PR #15.
Production/live-auth/physical-device gates remain unchanged.

## Catalogue 360° review — 2026-12-11

Review branch `beta/ryu-inspect-360`; no infrastructure/keys changed. Uses public
ChainSkins catalogue samples with WebGL2, high-quality render, strict message
origin/source validation and a working photo fallback. Existing personal-inventory
Inspekt setup is unchanged. Four browser scripts now run in CI, including viewer
protocol/failure/cleanup checks; real provider rendering is a separate manual
browser QA step, not a fixture-backed claim. Exact CI/deployment references follow.
