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

## Printstream styling addition — 2026-12-03

final result: passed

This is a requested palette/detail addition to the existing code target, rather
than an exact clone of a new UI mockup. Structural source truth remains the
selected Spotlight layout (`references/spotlight-selected.png` under the design
system) and actual prior capture `artifacts/spotlight-live-1440.png`. The owner's
new brief explicitly authorizes monochrome/pearlescent styling. Finish reference:
https://steamcommunity.com/workshop/filedetails/?id=2111456167 (JTPNZ).

Comparison state: guest, inactive real demo, Glacier selected, 1440×1024 CSS px,
deviceScaleFactor 1, equal 1440×1024 source/implementation images, no chrome or
frame. Combined source-left / implementation-right evidence:
`artifacts/printstream-comparison.png`; focused typography and CTA inputs:
`artifacts/printstream-compare-type.png`, `artifacts/printstream-compare-action.png`.
New default Monochrome state is separately captured in `printstream-1440.png` and
`printstream-390.png`; it is not misrepresented as identical content to Glacier.

Resolved iterations:
- [P1] Shared beta CSS was initially denied by its CSP, producing an unstyled
  page. Added only self-hosted styles to style-src. A computed-background check
  plus beta preference/reload checks now cover this. Verified fixed screenshot:
  `artifacts/printstream-beta-phone.png`.
- [P2] Wide rifle art reached the tablet caption. Tablet layouts now place art
  above the caption/demo row. Inspected new 768/1024 captures and phone layouts;
  no text/image collision or horizontal overflow remains.
- [P2] The old warm studio asset had hard rectangular edges on the cool palette.
  A theme-scoped opacity mask integrates its edges; item pixels/colors remain
  original. This compositing is not a substitute illustration.

Required surfaces:
- Typography: existing local Cyrillic fonts/hierarchy kept; small monochrome
  edition/real item index metadata uses the system monospace stack. Main copy
  and line wrapping retain the layout. No pretend loading/BIOS/debug labels.
- Spacing: desktop composition retained; tablet captions intentionally move below
  the art. Phone controls remain usable. Layout screenshots cover 320, 390, 768,
  1024 and 1440px in addition to the existing five-size functional suite.
- Color: lime/copper UI accents become white/cool graphite; pearl CTA is subtle.
  Sample contrast: primary text/background 17.43, secondary text/background 9.22,
  dark CTA text/pale pearl stop 16.48. Profile themes remain scoped.
- Image quality: all original PNG concept artwork/library icons retained, with
  real item colors. No invented official Printstream skins or new SVG/CSS weapon
  illustrations. The small Glacier studio fringe is retained P3 polish.
- Copy: headline, free-demo boundaries and honest server state unchanged. Theme
  selectors say «Поток информации» and «Spotlight»; selection persists separately
  from profile and demo data. The real current index is the small edition count.

Verification: Node 22 `npm run check` passed 7 tests; `npm run test:browser` passed
both scripts at 320/375/390/430/1440. Added default/invalid preference fallback,
Spotlight/Printstream switching, reload persistence, beta palette/CSP loading and
beta switching/reload coverage. Local capture sweep reported no page errors or
horizontal overflow. Existing authenticated inventory and quote journeys remain
in the suite. No live Steam login or physical-device claim is made.

Hosted inspection found one additional P2 at the managed browser's 1212px width:
wide rifle artwork reached the caption before the tablet breakpoint. Expanded
the below-art caption layout through 1400px and recaptured 1212/1366 as well as
all prior capture widths. The revised images `printstream-1212.png` and
`printstream-1366.png` were opened and reviewed; caption/art are now separate.
1440px retains the original side-by-side Spotlight composition. This finding
was fixed before final hosted handoff.

Final hosted Printstream verification: application 895e740, CI 47138977610 passed,
Railway fe52f794-7bac-4bd8-b31a-3156b9d9608a observed SUCCESS. Managed Chrome at
1180px verified the corrected below-art caption placement (250px image, caption
top 248px; actual visible artwork stays clear), no page overflow and loaded art.
Spotlight selection persisted after reload; returning to Printstream also applied
to /beta with computed background rgb(14,16,19). Application console errors: none
in the inspected log (browser-extension metadata messages excluded). Hosted
screenshot `/workspace/shared/ryu-printstream-live.jpg` was recaptured after the
fix. No actionable P0/P1/P2 remains. Production and live account testing unchanged.


## White Printstream correction — 2026-12-04

Result: passed local review, no actionable P0/P1/P2. Intentional palette change
authorized after the owner viewed the real white/black Printstream reference.
Comparison: `artifacts/printstream-light-comparison.png`, normalized 1440x1024
Monochrome state, before/after plus enlarged typography and CTA crops.

- Typography: existing local Cyrillic Manrope/Unbounded preserved; charcoal type
  and muted slate copy remain readable on the white and pearl canvas.
- Layout: same composition, thumbnail strip and mobile navigation. 1440,1212,390
  and 320 captures inspected for Monochrome/Glacier; no horizontal overflow.
- Color: white base #f7f8fa, black controls, restrained static pearl reflections.
  Icons, focus, forms, errors and menus use shared surface-aware tokens.
- Imagery: genuine original PNG concept colors retained. Glacier's opaque studio
  photo intentionally stays in a black image band with readable local labels.
  This is a themed interface, not a claim that the concept items are Printstream.
- Copy: real server state and free-demo labels preserved. Chart legend describes
  solid/dashed series rather than the obsolete copper/white palette.

Iterations: enclosed the personalized profile in its selected dark surface after
identifying white headings on the new canvas; isolated its tokens. Kept white
arrows over Glacier's black studio panel. Updated chart colors for light surfaces,
retaining separate profile colors and visible solid/dashed series. Inspected full
login modal, profile, history, hero and tablet captures. Both browser scripts pass.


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


## Real Printstream catalogue — 2026-12-10

Intentional owner-requested content replacement: four fictional concept images
become genuine Steam previews of M4A1-S/USP-S/AWP/Desert Eagle Printstream.
Typography, white/black/pearl palette, hero layout and navigation stay. Thumbnail
and hero framing adapt to transparent 4:3 source images; original pixel colors
are preserved. Removed obsolete Glacier studio cropping and photo-only styles.

Inspected `artifacts/real-skins-review.png` (four desktop states), mobile overview,
catalogue and real-skin inspector, plus modal bottom `real-skins-inspect-bottom.png`.
Additional capture sweep: all four skins at 1440/1212/390/320, no overflow.
Readability issue found in old inspector hard-coded pale text on white: corrected
within existing inspector CSS; heading/data/copy and modal close header now use
surface-aware tokens. Link is full width in the catalogue inspector. Real rarity,
collection and paint index are distinguished from absent instance Float/price.
No actionable P0/P1/P2 remains. Both existing browser suites passed locally;
remote Node 22 CI and hosted verification follow before staging delivery.

Hosted final review: CI 48612492003 passed for 7174947; Railway
198ad9c0-4180-4c99-a840-12764688f34e observed SUCCESS. Managed Chrome at
1165px rendered the light theme, four original 1024px Steam images, correct AWP
collection/paint index and working modal close. No overflow or app console errors.
Opened the final saved screenshot `ryu-real-skins-live.png` and confirmed it
matches the rendered page. Production unchanged.


## Expanded real catalogue — 2026-12-10

Owner-authorized content expansion to 1,123/2,246 finishes; existing Printstream
hero, fonts and white/black/pearl palette retained. Component-scoped catalogue
styles replace the four-lot catalogue renderer, with no global theme layer.
24 cards per page; no demo bank/threshold or invented prices on catalogue cards.
Original Steam preview colors and item/rarity/collection names are retained.

Inspected actual-image captures `expanded-catalog-1440.png`,
`expanded-catalog-390.png`, `expanded-gloves-320.png`, and glove inspection.
Iteration: mobile filters initially consumed the first screen; categories now
scroll horizontally inside their row and extra selects collapse by default.
No horizontal document overflow at 320/390/1440. Missing-image, empty, retry and
selected favorite states are explicit. Touch buttons remain at least 44px tall.
The 320px rarity label wraps rather than overflowing. No actionable P0/P1/P2.

Functional coverage includes metadata validation (including original vanilla knife
IDs), filters/search/pages, persisted stable-ID favorites, account-change race
guard and unchanged local demo values. Eight local tests and browser journeys
passed; exact-commit remote CI/hosted evidence follows before delivery.

Final hosted catalogue verification: app 56ba2c1, CI 48617306617 passed, Railway
0a1bf4c0-d377-4757-8f31-04904b00b114 observed SUCCESS. Actual public /#catalog
showed 1,123 entries with 24 cards, 47 gloves and 37 AK-47 search results. Four
visible glove previews loaded directly from Steam CDN; page/reset interactions
worked. No document overflow or application console errors observed.
Final screenshots: public viewport `ryu-expanded-catalog-live.png`; wider local
QA overview `ryu-expanded-catalog-overview.png`, both saved under /workspace/shared.
Production unchanged. Live Steam login and physical-device gates remain open.


## Larger Printstream previews — 2026-12-11

Requested correction: the four genuine Printstream previews were visually small
because Steam's PNG canvas contains wide transparent margins. Original files
remain byte-for-byte unchanged. Rendering now fits their visible alpha bounds
inside the art frame with a 4% margin per limiting axis, preserving proportions.
No generated replacement artwork, recoloring or new UI theme.

Inspected normalized before/after `artifacts/printstream-scale-comparison.png`,
all four hero states at 1440/1212/390/320, catalogue and inspector captures.
Typography, spacing hierarchy and labels retained; hero art remains separate
from captions/demo panel. On narrow phones the pistol fits vertically and rifles
fit horizontally. No clipped weapon pixels or horizontal overflow found.
Inspector enlargement/reset work on the fitted layer. Existing shared colors
and copy unchanged. No actionable P0/P1/P2 remains.

Eight local tests and all three browser suites pass. Added meaningful pixel-bound
coverage using Canvas on original PNG alpha (not only image element rectangles),
plus inspector zoom/reset assertions at the existing five viewport sizes.

Hosted final framing verification: app 26fde73; CI 48722113181 passed; Railway
b2577db5-b274-4b0a-a6b2-e91e4391a5c4 SUCCESS. Managed Chrome confirmed fitted
hero/thumbnails/catalogue, loaded originals, no document overflow, inspector
zoom/reset, no app console errors. Opened final hosted screenshot
`/workspace/shared/ryu-printstream-large-live.png`; weapon is clearly larger,
complete and separate from captions. Production unchanged.

## Catalogue inspect studio — 2026-12-11

Light responsive shell with actual WebGL model, fitted photo fallback, concise
camera controls and collapsible phone metadata. Fixed inherited grid `align-items:
start` so the scene fills available height. Corrected a numeric data-attribute
CSS selector so loaded 3D status uses light text on the dark provider scene.
Five-viewport existing browser suite and new protocol/failure/cleanup tests pass;
real provider loaded M4A1-S, USP-S, AWP and Desert Eagle Printstream. Screenshots
in artifacts/studio-real-* are real WebGL, not fixture frames. High-quality render
and mouse-drag/mobile screenshots are reviewed separately from protocol tests.
Physical iOS/Android gestures and all 1,123 provider mappings are not certified.
