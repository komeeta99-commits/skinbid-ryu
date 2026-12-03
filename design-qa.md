# Spotlight design QA — 2026-12-03

final result: passed

## Evidence and normalization

- Source visual truth: `design-system/skinbid-ryu/references/spotlight-selected.png`
  (third Spotlight concept chosen by the owner), original 1487 × 1058 pixels.
- Implementation: `http://127.0.0.1:3000/`, branch `design/ryu-spotlight`.
- CSS viewport: 1440 × 1024, deviceScaleFactor 1. Source downsampled to 1440 × 1024;
  implementation viewport screenshot is 1440 × 1024, without browser chrome.
- State: guest, Glacier selected, dark theme. Visual comparison uses a deterministic
  intercepted demo response (20 seconds, 120 points) to match the mock. These
  values are **not** hardcoded into the app. Actual review build shows its server's
  inactive round and zero points. Network failures display unavailable values.
- Browser-rendered capture: `artifacts/spotlight-desktop-final.png`.
- Full-view combined input: `artifacts/spotlight-comparison-final.png`
  (source left, implementation right; 2880 × 1064 including labels).
- Focused combined comparisons, opened and reviewed:
  `artifacts/spotlight-compare-type-final.png`,
  `artifacts/spotlight-compare-stage-final.png`,
  `artifacts/spotlight-compare-selectors-final.png`.
- Actual, unmocked review captures: `artifacts/spotlight-live-1440.png`,
  `artifacts/spotlight-live-390.png`; browser smoke captures `*-overview.png`,
  `*-catalog.png`, `*-profile.png`, `*-steam-dialog.png`, `*-price-history.png`.
  Evidence files remain in the workspace's ignored artifacts directory.

## Comparison history and resolved findings

1. Initial full comparison: `artifacts/spotlight-comparison-1.png`. Result blocked.
   - [P2] Hero and lower selector region sat roughly 40–60px too low. Adjusted
     introduction spacing, hero placement, stage height and selector padding.
   - [P2] CTA and secondary copy were noticeably undersized. Enlarged CTA to the
     reference proportions; tuned heading weight, kicker, subtitle and nav type.
   - [P2] Glacier selector showed a small whole scene inside a dark rectangle.
     Replaced the miniature scene framing with a larger CSS crop of real artwork.
2. Revised full and focused comparisons: `spotlight-comparison-2.png`. Result blocked.
   - [P2] The shifted hero's opaque background covered the subtitle. Grouped the
     feature in one stacking context, placed introduction above art and blended
     the raster's dark edges into the cinder background.
3. `spotlight-comparison-3.png` plus responsive captures. Result blocked.
   - [P2] An accidentally duplicated desktop image rule overrode the phone crop.
     Removed the duplicate; phone image stays 250px tall, clear of the captions.
   - [P2] Catalog sorting shrank to a caret on narrow phones. Made mobile chips
     and sort control occupy separate full rows, preserving their labels.
4. Final recapture and combined comparison listed above. Resolved findings checked;
   no actionable P0/P1/P2 findings remain. 320/390/768/1024 captures checked in
   addition to the five viewport smoke suite. No horizontal overflow or broken
   runtime images was found in the additional capture sweep.

## Required fidelity surfaces

- **Fonts and typography:** Local Manrope/Unbounded loaded before capture. Cyrillic
  renders correctly. Heading keeps a wide geometric silhouette and one desktop
  line, wraps to two on phones. Body text, labels and timer remain legible. Exact
  raster-generated letterforms have no supplied font; small optical differences
  from the mock are P3, not missing fonts or fallback rendering.
- **Spacing and layout rhythm:** Desktop hierarchy, central Glacier, side caption
  and timer, primary CTA and four selectors correspond to the reference. Phone
  captions move below the artwork and selectors use two columns. No caption/timer
  collision at tested phone widths. Mobile bottom nav is fixed and content scrolls
  above it, with bottom clearance and visible keyboard focus.
- **Colors/tokens:** Cinder/ivory/citrine foundation replaces the former global
  themes. Text/background contrast samples: primary and secondary text, footer,
  and CTA dark text exceed WCAG AA. Palette is flat; studio lighting belongs to
  the raster art. Existing personalized profile themes remain scoped.
- **Image quality:** Real generated PNG artwork, local library SVG icons, local
  font files. Central icy cyan Karambit and stone plinth preserve the reference
  subject and visual emphasis. Other art has clean transparency. No drawn SVG,
  CSS illustration or placeholder substitutes were used. Glacier selector uses
  a cropped studio asset; its tiny remaining ground edge is P3 follow-up polish.
- **Copy/content:** Main headline, subtitle, skin names, CTA and free-demo note
  match the concept. Status text accurately distinguishes live, inactive and
  unavailable rounds. The footer describes actual concept content. Secondary
  navigation and the preserved local demo disclosure are intentional functional
  additions, rather than decorative sections.

## Functional and accessibility verification

- Node 22 `npm run check`: 7 tests passed, including HTTP auth/ownership/CSRF,
  restart, backup restore, public asset MIME/HEAD and traversal rejection.
- Node 22 `npm run test:browser`: both scripts passed; 320×740, 375×812, 390×844,
  430×932 and 1440×900. Carousel selection/arrows/focus, inspection, catalog search,
  Steam dialog, mocked profile/inventory, favorites failures and retry, sort,
  observation chart/table, session expiry, corrupt local data, escaping, homepage
  countdown and network recovery, beta admin denial/recovery checked.
- Visible Chrome: collection CTA and Steam dialog open/close verified; homepage
  marked as deliverable. Dev logs showed browser-extension metadata errors only;
  no application error was observed. Headless captures checked page/console errors.
- Icons have accessible control labels, carousel buttons keep focus after render,
  active selectors expose pressed state, modal closes with Escape, reduced motion
  supported. Main action targets and mobile primary nav meet the 44px target.
- Real Steam authentication, physical mobile devices, assistive-technology testing
  and a production rollout remain outside this verification. No release claim.

## Follow-up polish (P3)

- Dedicated transparent Glacier thumbnail could eliminate its tiny studio ground
  fringe. Current crop is usable and uses the same artwork as the hero.
- The mock's generated glyph shapes and other item silhouettes differ slightly
  from the production-ready local fonts and separate generated assets.

## Implementation checklist

- [x] Consolidate global styling and preserve functional/profile scopes.
- [x] Package local artwork, fonts and icon assets in the Node/Docker app.
- [x] Use genuine server demo state and clear stale values on errors.
- [x] Recheck visual fixes against the source in combined images.
- [x] Pass Node 22 checks and browser journeys before review handoff.
- [x] Leave Railway staging and production unchanged.

## Hosted review verification — 2026-12-03

Reliable review URL: https://skinbid-ryu-beta-staging.up.railway.app/
Pinned application revision d113570, Railway deployment
9a04332a-8fee-453f-b1ab-59e4498afe35 observed SUCCESS. GitHub CI 47043753698
passed the Node 22 checks and five-size browser suite for the exact revision.
Managed Chrome loaded the public homepage without ChatGPT authentication;
carousel, collection CTA, Steam dialog and /beta data verified. Images completed
loading, desktop page had no horizontal overflow. Only browser-extension
metadata errors appeared in the inspected console log. Hosted screenshot:
`/workspace/shared/ryu-staging-live.jpg` (1212px browser viewport, full page).

The standalone external Playwright run was blocked by the test browser's CA trust
(ERR_CERT_AUTHORITY_INVALID); TLS validation was not disabled. Hosted interaction
checks were performed in managed Chrome, rather than claiming that external
script passed. Physical phone/Steam authentication remain unverified. Production
was not changed. The previous owner-only Cloud preview is superseded for review.
