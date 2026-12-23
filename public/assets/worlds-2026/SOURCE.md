# Worlds 2026 visual source record

## Riot Data Dragon map asset

The Worlds 2026 banner uses the official League of Legends Data Dragon Summoner's Rift minimap as a low-contrast background visual.

- Local file: `summoners-rift-map.png`
- Riot Data Dragon version: `16.19.1`
- Upstream: https://ddragon.leagueoflegends.com/cdn/16.19.1/img/map/map11.png
- Riot Data Dragon documentation: https://developer.riotgames.com/docs/lol
- Riot Developer Policy: https://developer.riotgames.com/policies/general
- Retrieved: 2026-10-03
- Upstream response: HTTP 200, `image/png`, 70,985 bytes, last-modified 2026-09-23.

Riot's Developer Policy explicitly lists Data Dragon among the assets that may be used in the development and marketing of a product. The page keeps the required Riot third-party-product disclaimer visible.

This asset is used only as subdued in-game visual context. It is not a Riot Games, League of Legends or Worlds logo, and the page does not imply Riot endorsement.

## Riot client color reference

During visual research, the League client champion-select position icons were reviewed from CommunityDragon's extracted Riot client assets:
https://raw.communitydragon.org/16.1/plugins/rcp-fe-lol-champ-select/global/default/svg/

Those SVGs directly encode the client gold pair `#785a28` (secondary/inactive geometry) and `#c8aa6e` (active geometry). The values are kept only as an observed League client UI color reference, not as a Worlds 2026 brand palette.

The five position SVG files were initially vendored for the Hero, but were removed from the repository after the Banner was simplified on 2026-10-03. They are no longer runtime assets and are not rendered by the Event Hub.

## League / Worlds trademark review

A downloaded third-party SVG labeled `League of Legends World Championship logo` was inspected earlier and intentionally not copied into this repository. A downloadable logo file does not itself grant trademark rights.

The page therefore does not embed Riot / League / Worlds logos or the Worlds trophy emblem. It uses descriptive event text (`Worlds 2026`, `S16`) plus subdued Data Dragon game context under the applicable Riot third-party/fan-project policies.

## Design-reference notes

Tencent's public LOL frontend reconstruction documentation was reviewed at:
- https://lol.qq.com/doc/frontend/dist/
- https://lol.qq.com/doc/frontend/dist/lolpc/template/
- https://lol.qq.com/doc/frontend/dist/lolpc/sell/
- https://lol.qq.com/doc/frontend/dist/lolpc/special/

The material confirms the long-standing black event-page baseline and Tencent's official League web templates. Its sell/template examples were used only as design reference; they are not treated as a current Worlds 2026 brand guide.

The user also supplied:
- https://codepen.io/davidsonaguiar/pen/zYEOZXe
- https://codepen.io/kqt/pen/zYdMovy

Both CodePen pages and their raw `.css/.html` endpoints were blocked by CodePen/Cloudflare in the available automated environment. No source code or assets from those Pens were copied or inferred.

## Palette

The page does not claim an official Worlds 2026 brand palette.

Two gold values were observed directly in the League client position-icon SVGs reviewed during design research:

- secondary / inactive gold: `#785a28`
- active gold: `#c8aa6e`

The surrounding dark/cream surface colors remain site-authored League-style UI choices:

- ink: `#010a13`
- panel ink: `#101621`
- cream: `#f0e6d2`

Only the two gold values above are described as directly observed Riot client-asset colors; the reviewed position icons are no longer shipped by this project, and none of these values are presented as a Worlds 2026 brand guide.

## BLG S16 World Championship celebration hero assets (2026-11-21)

After Bilibili Gaming (BLG) won the 2026 League of Legends World Championship (S16) in Brooklyn on November 14, 2026—completing a historic four-series gauntlet over LCK seeds (`BLG 2–0 HLE` in Swiss Round 5, `BLG 3–0 DK` in Quarterfinals, `BLG 3–1 T1` in Semifinals breaking T1/Faker's Worlds BO5 undefeated streak against LPL, and `BLG 3–1 GEN` in the Grand Final)—the Worlds 2026 Event Hub Hero was updated with the user-prepared championship celebration crops:

- Upstream editorial reference:
  - Article: https://lol.qq.com/news/detail.shtml?docid=2073746607360656592
  - Cover image: https://k6.tgl.qq.com/lol/cover/20261115/667b6df083d5536beb84fa808102c079_1794698082.jpg
- Bundled derivatives (prepared and cropped for PC and mobile viewports in `www.wpzyh.com`):
  - `blg-championship-hero-desktop.webp`: `1920 × 768`, `222,174` bytes, SHA-256 `d6669a1d4e71bb39ab31d8b51630ede41e0df60b3e434cbd970e8c2931b184e2` (PC `object-fit: contain` with 3.5% horizontal / 3% vertical edge-feathering mask and sampled royal-blue edge-extension fallback `#0933fd` / `#304eeb` / `#3753ee` / `#546ef0`).
  - `blg-championship-hero-mobile.webp`: `1104 × 768`, `150,736` bytes, SHA-256 `e494a9aeaa634cdcf63edb3a6d1a6587663924d04d1dda155128333a93448f42` (mobile `<= 767px` responsive crop).
  - `blg-championship-hero.webp`: `1920 × 1080`, `294,262` bytes, SHA-256 `cbd5d3f5a4f19dd644c365117d0cd1851ea7ecec60c58e65895c7fed7de63f1f` (full-frame high-DPI fallback).
  - `blg-logo.png`: `22,151` bytes, SHA-256 `86bec7c42ffac90feac3555e2e15741660d734f1168715e88cbc8cbd2404dfe1` (official LoL Esports BLG team crest from `https://static.lolesports.com/teams/1682322954525_Bilibili_Gaming_logo_20211.png`).
- Championship roster depicted: `ON / VIPER / KNIGHT / BIN / XUN / FLANDRE`.
