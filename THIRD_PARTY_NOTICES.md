# Asset and font notices

The original website implementation is covered by `LICENSE`. Bundled assets retain their own applicable rights and terms. Inclusion in this package does not transfer the FoxHole name or brand rights.

## FoxHole materials

FoxHole logos, application screenshots and manuals are included for the project's own guide at the project author's request. They are not stock assets and are not relicensed by the website-code MIT licence.

`assets/images/foxhole-animated.gif` shows the monochrome breathing animation rendered from the approved FoxHole character art and rig. The theme variants use a garment mask to recolor coat details while retaining the original fur.

Primary project sources:

- [FoxHole VPN](https://github.com/foxhole-team/foxhole-vpn)
- [FoxHole Guard](https://github.com/foxhole-team/foxhole-guard)
- [FoxHole OpenWrt Client](https://github.com/foxhole-team/foxhole-openwrt-client)
- [FoxHole Core](https://github.com/foxhole-team/foxhole-core)
- [FoxHole DB](https://github.com/foxhole-team/foxhole-db)

`assets/screens/` contains 34 screenshot SVGs covering Russian and English views of VPN and Guard and the OpenWrt web dashboard. Each SVG embeds its original PNG. The six `vpn-router-full` views retain the full capture at 945×2048 in dark and light themes and 856×1800 in night. The dark and light VPN main screenshots supplied by the project author use a shared 1391×2925 viewport that excludes the Android system bars. The night VPN main screenshots use the full 856×1800 store images. All six VPN main views have the same aspect ratio. Viewports, source files and hashes are recorded in `assets/screens/crops.json`.

The dark and light complete router screenshots were supplied by the project author. The night originals come from the project's Android store screenshots.

- [English night main screenshot](https://github.com/foxhole-team/foxhole-vpn/blob/dadfcf60ac0522293eb5891ccda006f42cb139d4/fastlane/metadata/android/en-US/images/phoneScreenshots/00_main.png)
- [Russian night main screenshot](https://github.com/foxhole-team/foxhole-vpn/blob/dadfcf60ac0522293eb5891ccda006f42cb139d4/fastlane/metadata/android/ru-RU/images/phoneScreenshots/00_main.png)

- [English night router screenshot](https://github.com/foxhole-team/foxhole-vpn/blob/main/fastlane/metadata/android/en-US/images/phoneScreenshots/02_openwrt.png)
- [Russian night router screenshot](https://github.com/foxhole-team/foxhole-vpn/blob/main/fastlane/metadata/android/ru-RU/images/phoneScreenshots/02_openwrt.png)

Their exact Git blob and SHA256 hashes are recorded alongside the assets. Russian content uses Russian screenshots, and other translations use English screenshots. Captions and image descriptions are translated separately. The night dashboard, VPN and Guard main screens, Guard router screen and complete VPN router views use their own night captures. Other night mobile views use the dark captures in grayscale.

The colour and monochrome logos are in `assets/images/`, alongside site icons and a social-preview card composed from the project's branding and application screenshot.

## Interactive router model

The guide uses the four-port router model bundled with the FoxHole Android apps, licensed under GPL-3.0-or-later. The offline viewer embeds the model in `assets/router-tour/router-model.js`. The accompanying [model licence](assets/router-tour/MODEL-LICENSE.txt) is included with the viewer. The network readings shown in its callouts are demonstration values. The WebP previews in `assets/router-tour/posters/` are rendered from this model. The viewer adds bevels, lighting and instrument graphics at runtime.

## Fonts

Font software is served locally from `assets/fonts/`; the site does not fetch fonts from an external font service. Keep each bundled font's licence and copyright notice when redistributing the package.

| Font | Bundled web files | Licence notice and upstream |
| --- | --- | --- |
| Tiny5 | `tiny5.woff` | [Tiny5-OFL.txt](assets/fonts/Tiny5-OFL.txt); [Tiny5 Project](https://github.com/Gissio/font_tiny5) |
| JetBrains Mono | `jetbrains-mono.woff`, `jetbrains-mono-medium.woff` | [JetBrainsMono-OFL.txt](assets/fonts/JetBrainsMono-OFL.txt); [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono) |
| Noto Sans | `noto-sans.woff`, `noto-sans-bold.woff` | [NotoSans-OFL.txt](assets/fonts/NotoSans-OFL.txt); [Noto Latin, Greek and Cyrillic](https://github.com/notofonts/latin-greek-cyrillic) |
| Noto Sans Arabic | `noto-arabic.woff2`, `noto-arabic-bold.woff2` | [NotoArabic-LICENSE.txt](assets/fonts/NotoArabic-LICENSE.txt); [Noto fonts](https://github.com/notofonts/noto-fonts) |
| Noto Sans CJK JP | `noto-jp.woff2`, `noto-jp-bold.woff2` | [NotoCJK-LICENSE.txt](assets/fonts/NotoCJK-LICENSE.txt); [Noto CJK](https://github.com/notofonts/noto-cjk) |
| Noto Sans CJK SC | `noto-sc.woff2`, `noto-sc-bold.woff2` | [NotoCJK-LICENSE.txt](assets/fonts/NotoCJK-LICENSE.txt); [Noto CJK](https://github.com/notofonts/noto-cjk) |

The Japanese and Simplified Chinese subsets are derived from [Noto Sans CJK 2.004](https://github.com/notofonts/noto-cjk/tree/523d033d6cb47f4a80c58a35753646f5c3608a78/Sans/OTC), © 2014–2021 Adobe. They include characters needed for the current guide and router catalog.

The font software is distributed under the SIL Open Font License, Version 1.1. The accompanying Arabic and CJK notices are the complete notices from the installed font packages; they also describe packaging files and their separate terms. Those packaging notices do not change the OFL licence of the font software.

Web fonts were converted from the original font software to WOFF or WOFF2. The Arabic, Japanese and Simplified Chinese WOFF2 files are subsets prepared for the bundled guide. Preserve the accompanying notices. When introducing characters absent from a subset, regenerate the subset from the licensed original or supply a complete licensed font.

## External links

Links to GitHub, OpenWrt documentation and project repositories lead to external websites. Those services are not bundled with this static site.

## Omarchy palettes

The Omarchy color palettes use the MIT license. See [the bundled notice](assets/omarchy-palette-license.txt).

## HTML screen previews

The HTML previews use icon paths from [Tabler Icons](https://github.com/tabler/tabler-icons) under the [MIT licence](assets/app-screens/Tabler-MIT.txt). The globe and map use [Natural Earth](https://www.naturalearthdata.com/) [public-domain map data](assets/app-screens/NaturalEarth-PUBLIC-DOMAIN.txt). The displayed VPN connections and network readings are examples.

The site tiles use [Simple Icons 13.21.0](https://github.com/simple-icons/simple-icons/tree/13.21.0) paths distributed under CC0-1.0. Trademarks belong to their respective owners.

## OpenWrt demo panel

The guide includes the FoxHole OpenWrt panel with a local demonstration adapter. The [panel licence](assets/panel-demo/OPENWRT-LICENSE.txt) and [asset notices](assets/panel-demo/ASSET-NOTICES.txt) accompany the demo.

## VPN home star field

The Guide projects the same Yale Bright Star Catalogue sky used on the Android VPN home screen. Its stellar positions and magnitudes come from the fifth revised edition distributed by NASA HEASARC. [Catalogue description](https://heasarc.gsfc.nasa.gov/W3Browse/star-catalog/bsc5p.html)


## Hardware index

The hardware data in `assets/router-catalog.js` is adapted from the [OpenWrt Table of Hardware](https://toh.openwrt.org/) by the OpenWrt Wiki contributors. It is distributed under [Creative Commons Attribution-ShareAlike 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The index selects specification fields, separates board revisions, normalizes memory capacities and incorporates model names from the [25.12.6](https://downloads.openwrt.org/releases/25.12.6/.overview.json) and [25.12.5](https://downloads.openwrt.org/releases/25.12.5/.overview.json) firmware lists. The snapshot date, source URLs and checksums are embedded with the data. The FoxHole installer rules and estimates are maintained separately.
