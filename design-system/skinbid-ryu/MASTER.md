# SkinBid RYU — master design system

Status: project-specific proposed baseline; preserve currently approved brand assets. This document does not change application CSS or certify accessibility.

## Art direction
Japanese noir, editorial CS2 marketplace: restrained charcoal, warm off-white, vermilion and muted gold. Skin art is the focal point, not UI decoration. Avoid competing gradients, excessive outlines, nested boxes, detached logo layers and exaggerated neon. Use one dominant action per view.

## Tokens
Baseline colors taken from the current neutral RYU CSS in index.html:
- Background: #111214; surface: #191a1d; elevated surface: #202124.
- Text: #f4f1eb; secondary: #a9a6a2.
- Brand accent: #cd4a40; decorative gold: #c8a572.
- Accent and gold are not automatically accessible text colors; verify each actual foreground/background pair. Separate status colors from brand colors, pair color with text/icons.
- Font: Inter if actually available, then system-ui / -apple-system / Segoe UI / Arial. Verify Cyrillic glyph coverage; do not assume remote fonts load.
- Proposed scale: 12–14 px metadata, 16 px normal body and mobile input text, 20–24 px section titles, 28–48 px page titles. Use tabular numerals for prices.
- Spacing scale: 4, 8, 12, 16, 24, 32, 48 px. Radius: 10–12 controls, 16–20 cards, 24 only for major surfaces. Use whitespace and surface contrast instead of ubiquitous borders.

## Layout and interactions
- Mobile-first, responsive fluid widths; no horizontal page overflow at 320 CSS px except deliberately scrollable components. Keep text zoom and pinch zoom enabled.
- Target 44×44 CSS px touch areas, at least 8 px separation when practical. Respect safe-area insets. Keep primary mobile navigation at five or fewer destinations, group secondary actions.
- Maintain visible keyboard focus, semantic labels, meaningful image alt text, dialogs with focus management and Escape support, and minimum 4.5:1 normal-text contrast / 3:1 large-text contrast; test rather than assume.
- Motion defaults: 150–220 ms for feedback and 220–350 ms for larger transitions, transform/opacity where appropriate, respect prefers-reduced-motion. No endless distracting animations in lists.
- Reserve image space, lazy-load noncritical assets, avoid duplicating large inline assets or CSS. Maintain performance on mobile.

## Screen guidance
- Authentication: Steam is the primary entry, one clear action, explicit status and error handling; never collect Steam passwords directly.
- Marketplace/catalog: compact responsive cards, readable skin names, real rarity and prices with source/time when available, clear filters and sorting. Explicit demo labels on simulated lots.
- Auction: separate status, bid amount and rules; show confirmation, loading and error states; do not imply real funds while the backend is absent.
- Inventory: ownership from server session, large image in detail view, clear float/pattern labels and unavailable states; show real 360° inspection only if the underlying viewer supports it.
- Profile: coherent avatar, header, inventory highlights, editable preferences; keep profile themes scoped and legible, never change global design inadvertently.
- Wallet: clearly identify demo balance; do not present localStorage as secure financial storage.

## Pre-delivery gate
Check navigation, login UI, inventory loading/error/empty states, price/float availability, dialogs, mobile safe areas, keyboard navigation, contrast and reduced motion. Verify 320–430px mobile and desktop layouts; capture screenshots if tooling supports it. Run npm run check and available automated tests. Record missing checks. No unapproved production deployment.

## Soft premium gaming refinement
Approved direction: warm graphite #1c1c20, surface #28282d, muted rose #a15e59, soft copper #d4b68f, off-white #f1ede7. Prefer flat surfaces, restrained shadows, rounded 16–26px corners, clear focus indicators and original RYU artwork. No new layout or transaction behavior. Preserve personalized profile themes. Changes are made inside the existing active CSS blocks rather than adding a new global override layer.

## Selected Spotlight direction — 2026-12-03

The owner selected the third Spotlight mockup and authorized its implementation
for review. On `design/ryu-spotlight`, this supersedes the earlier Soft Premium
Gaming art direction. Reference: `references/spotlight-selected.png`.

- Cinder background `#181713`, quiet surface `#24231e`, ivory `#f3ecdf`, secondary
  text `#bcb8ae`, pale citrine action `#d2e97d` with dark text `#171a0d`.
- Manrope for UI and Unbounded for display headings/timer, locally hosted with
  Cyrillic support. Wide type, generous spacing, flat surfaces, sparse borders.
- Centered concept artwork is the focal point. Simple horizontal desktop header,
  one collection CTA, four thumbnail selectors; five mobile navigation items.
- Server demo panel always uses live server state; missing/stale data is explicit.
  The legacy local simulation stays separately labelled and collapsed by default.
- Preserve personalized profile themes and existing Steam/inventory behavior.
- Review build only. Existing release gates and production authorization still apply.

## Printstream-inspired option — 2026-12-03

Requested by the owner as an addition to Spotlight. Keep the existing composition
and offer both choices through the display selector. Printstream/Pearl is the
new default, independent of saved personal profile themes.

- After the owner reviewed the real finish, white is the main canvas (`#f7f8fa`),
  with graphite type (`#111318`), white surfaces and muted text (`#535c68`).
- Black CTA with white text, dark collection strip and mobile navigation.
  Static, near-white pink/blue/green reflections stay on the hero canvas. No
  animated rainbow surfaces or extra frames. This supersedes the first dark approximation.
- Local Manrope and Unbounded remain; small edition/count metadata is monospace.
- Preserve the genuine colors of the concept artwork; do not imply that these
  images are official Printstream items. Monochrome is the initial featured art.
- One shared token file controls the homepage and server demo. Theme selection
  is a browser display preference and never changes balances or account settings.
- Primary reference for the finish's visual vocabulary is JTPNZ's collection:
  https://steamcommunity.com/workshop/filedetails/?id=2111456167


## Real skin imagery — 2026-12-10

The owner now requests real CS2 skins in place of fictional concept artwork.
Active collection: M4A1-S, USP-S, AWP and Desert Eagle Printstream. Preserve
original Steam imagery/colors and the selected light Printstream interface.
Weapon labels distinguish items sharing the same finish. Show real metadata,
never invent instance Float, wear, ownership, market price or sale availability.
This supersedes earlier instructions to retain the fictional concept artwork.


## Extended catalogue — 2026-12-10

Keep four Printstream finishes on the hero. The full catalogue is an independent
metadata browser: 1,123 selected finishes from a 2,246-entry source snapshot,
24 cards/page with category/weapon/rarity filtering and search. Preserve the light
Printstream tokens. Hide extra filters in a disclosure on phones; categories may
scroll inside their row. Catalogue cards do not show invented market prices or
local-demo banks. A failed image retains its real item name and inspection entry.


## Printstream scale — 2026-12-11

Fit featured Steam PNGs by their visible alpha bounds, not their padded canvas.
Use the same framing on hero, selector thumbnails, catalogue and catalogue
inspector; retain original proportions and a small margin. Never enlarge by
cutting off weapon pixels or obscuring labels. Preserve real source files/colors.

## Catalogue inspect studio — 2026-12-11

Keep the light Printstream shell, compact heading, 360°/photo switch, one large
stage and quiet controls. On phones the dialog fills the viewport, with safe
areas and collapsed metadata; desktop shows metadata beside the scene. The real
external 3D scene retains its own studio lighting and watermark; never recolor
the weapon. Photos retain original Steam pixels and fitted zoom/pan. Clearly
label generated sample Float/Pattern separately from actual inventory metadata.
Unsupported WebGL, external failures and timeouts show the usable photo mode.
