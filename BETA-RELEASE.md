# RYU beta — release preparation

- The original RYU homepage, local concept gallery, Steam inventory and skin inspection remain intact. A compact entry opens the server demo at /beta.
- Free demo: no purchased points, deductions, prizes, cash or skins. Server round begins on the first offer; the deadline resets to 20 seconds on each accepted higher offer, with a five-minute round cap. These are test defaults, not approved commercial auction terms.
- Steam OpenID session is reused. Login from /beta returns to /beta; sessions and replay protection survive restart when a persistent SQLite file is configured. Never disclose Steam credentials.
- SQLite stores rounds, history and audit events. Default :memory: is temporary. Configure RYU_BETA_DB_PATH on a persistent test volume; set RYU_BETA_ADMINS to approved comma-separated Steam IDs for read-only admin access. The persistence test reopens a local file; Railway volume has not been provisioned.
- Browser preview tests include 320, 390 and 1440 pixel viewports, demo guest state, navigation and existing profile/catalog flows.
- Remaining: full visual integration across all tabs, Telegram authentication and native WebView verification, security and operational review, commercial compliance. No production deployment or real payments.

- Session tokens are stored as SHA-256 hashes, not plaintext. Expired sessions and replay nonces are removed; logout revokes the stored token. The file-backed session and nonce restart behavior is covered by a test. Keep RYU_AUTH_SECRET stable via a server-side secret for in-progress login callbacks. Production volume permissions and live Steam login remain unverified.

- Collector tools: account-scoped favorites for owned Steam inventory items, price sorting and priced-item subtotal with coverage, top three quoted items, and hourly observed USD quotes from Steam price requests (last seven days; no invented historical data or sales history). Storage requires a persistent file. No background monitoring, push alerts or other-market integrations yet.
