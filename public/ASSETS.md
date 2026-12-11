# RYU assets

- `skins/*.png`: unmodified 1024×768 transparent Steam economy images of real M4A1-S, USP-S, AWP and Desert Eagle Printstream finishes. Exact source URLs, catalogue IDs, metadata and SHA-256 checksums are recorded in `skins/sources.json`. Metadata sourced from ByMykel/CSGO-API; artwork belongs to Valve and its respective creators. These are catalogue previews, not owned inventory or sale offers.
- `spotlight/*.png` (legacy, no longer used by the catalogue): original generated game-concept artwork created for this project's selected Spotlight direction. Fictional cosmetics, not official Steam item images. The Glacier thumbnail is a CSS crop of its studio artwork.
- `icons/*.svg` except Steam: Phosphor Icons Core 2.1.1, regular weight. MIT license included as `icons/LICENSE.txt`; https://github.com/phosphor-icons/core.
- `icons/steam.svg`: Steam mark from Simple Icons, https://github.com/simple-icons/simple-icons/blob/develop/icons/steam.svg. Used to identify the Steam sign-in provider.
- `fonts/manrope.ttf`: Manrope variable font, Google Fonts distribution. SIL Open Font License included.
- `fonts/unbounded.ttf`: Unbounded variable font, Google Fonts distribution. SIL Open Font License included.

Fonts, icons and the four featured Printstream images are served locally. The extended catalogue loads Steam economy preview images lazily from the Steam CDN, with an explicit unavailable-image state. No font or icon CDN is needed.

`skins/catalog.json` is a committed snapshot: 1,123 of 2,246 unique CS2 weapon/finish entries from the linked ByMykel/CSGO-API source. `scripts/import-catalog.mjs` deterministically selects half of each category while retaining the four featured Printstream finishes. Wear, StatTrak and souvenir variants are not counted separately. Catalogue metadata does not assert ownership, prices or sale availability.

Catalogue 360° inspection embeds the public ChainSkins viewer:
https://3d.chainskins.net/ — API/source documentation:
https://github.com/ChainSkins/cs2-3d-viewer (MIT viewer code; game assets belong to
Valve/their creators). No viewer source or 3D assets are copied into this repo.
The embedded service receives public definition/paint indices and a clearly
labelled sample Float/Pattern, without Steam account, session or inventory data.
Its visible watermark and attribution link are retained. The high quality mode
requests `quality=max`; WebGL2 and provider availability are required. Photos
remain available if unsupported, loading fails or times out.
