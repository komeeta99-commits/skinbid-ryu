# SkinBid RYU — repository instructions

## UI/UX work
For any change that affects UI, layout, interaction, motion, typography, navigation, or accessibility:
1. Read `.agents/skills/ryu-ui-ux/SKILL.md` and `design-system/skinbid-ryu/MASTER.md`.
2. Read the actual current HTML, CSS and JavaScript for the affected component. Existing approved branding and explicit user requests take precedence over these defaults.
3. Identify the affected user journey, mobile behavior and component states. Propose a design direction before broad redesigns; implement approved directions consistently.
4. Consolidate conflicting CSS within the affected scope. Do not append another global theme or stack unnecessary borders, cards, gradients or overlays.
5. Verify functionality and appearance at mobile and desktop sizes. If browser testing or screenshots are unavailable, explicitly report this and do not claim visual verification.
6. Run `npm run check` and existing tests where available. Do not publish unverified changes directly to production; use a separate branch and review.

## Stack and safety
The current app is vanilla HTML/CSS/JavaScript served by Node.js (server.mjs). Do not introduce a framework merely for styling.
Preserve Steam OpenID, inventory and pricing APIs, session safeguards, accessibility, and existing functionality.
The wallet and auction simulations are browser-local demos. Never present them as real money or server-backed transactions. Label missing data and unavailable 3D assets honestly.
Do not expose secrets, bypass authorization, alter user balances, or grant new third-party access for UI work.
No real payments or production deployment without explicit authorization.

## Current development handoff
Read `CODEX-HANDOFF.md` before continuing the beta release. Treat the handoff's test status as a snapshot and verify current CI. Preserve approved Soft Premium Gaming design and free demo boundaries.
