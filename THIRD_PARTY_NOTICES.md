# Asset and font notices

The original website implementation is covered by `LICENSE`. Bundled assets retain their own applicable rights and terms. Inclusion in this package does not transfer the FoxHole name or brand rights.

## FoxHole materials

FoxHole logos, application screenshots and manuals are included for the project's own guide at the project author's request. They are not stock assets and are not relicensed by the website-code MIT licence.

`assets/images/foxhole-animated.gif` is the unmodified animated mascot from the [FoxHole Guard README](https://github.com/foxhole-team/foxhole-guard/blob/main/media/fhg.gif), Git blob `90da6b94618ab313cc3019d568178a840fc9f4ac`.

Primary project sources:

- [FoxHole VPN](https://github.com/foxhole-team/foxhole-vpn)
- [FoxHole Guard](https://github.com/foxhole-team/foxhole-guard)
- [FoxHole OpenWrt Client](https://github.com/foxhole-team/foxhole-openwrt-client)
- [FoxHole Core](https://github.com/foxhole-team/foxhole-core)
- [FoxHole DB](https://github.com/foxhole-team/foxhole-db)

`assets/screens/` contains 30 screenshot SVGs covering Russian and English views of VPN and Guard and the OpenWrt web dashboard. Each SVG embeds its original PNG. The six `vpn-router-full` views retain the full capture at 945×2048 in dark and light themes and 856×1800 in night. The dark and light VPN main screenshots supplied by the project author use a shared 1391×2925 viewport that excludes the Android system bars. The night VPN main screenshots use the full 856×1800 store images. All six VPN main views have the same aspect ratio. Viewports, source files and hashes are recorded in `assets/screens/crops.json`.

The dark and light complete router screenshots were supplied by the project author. The night originals come from the project's Android store screenshots.

- [English night main screenshot](https://github.com/foxhole-team/foxhole-vpn/blob/dadfcf60ac0522293eb5891ccda006f42cb139d4/fastlane/metadata/android/en-US/images/phoneScreenshots/00_main.png)
- [Russian night main screenshot](https://github.com/foxhole-team/foxhole-vpn/blob/dadfcf60ac0522293eb5891ccda006f42cb139d4/fastlane/metadata/android/ru-RU/images/phoneScreenshots/00_main.png)

- [English night router screenshot](https://github.com/foxhole-team/foxhole-vpn/blob/main/fastlane/metadata/android/en-US/images/phoneScreenshots/02_openwrt.png)
- [Russian night router screenshot](https://github.com/foxhole-team/foxhole-vpn/blob/main/fastlane/metadata/android/ru-RU/images/phoneScreenshots/02_openwrt.png)

Their exact Git blob and SHA256 hashes are recorded alongside the assets. Russian content uses Russian screenshots, and other translations use English screenshots. Captions and image descriptions are translated separately. The night dashboard, VPN main and complete VPN router views use their own night captures. Other night mobile views use the dark captures in grayscale.

The colour and monochrome logos are in `assets/images/`, alongside site icons and a social-preview card composed from the project's branding and application screenshot. The 24 manuals in `downloads/` cover eight languages and the dark, light and night themes. Their preview covers are in `assets/previews/`.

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

The font software is distributed under the SIL Open Font License, Version 1.1. The accompanying Arabic and CJK notices are the complete notices from the installed font packages; they also describe packaging files and their separate terms. Those packaging notices do not change the OFL licence of the font software.

Web fonts were converted from the original font software to WOFF or WOFF2. The Arabic, Japanese and Simplified Chinese WOFF2 files are subsets prepared for the bundled guide. Preserve the accompanying notices. When introducing characters absent from a subset, regenerate the subset from the licensed original or supply a complete licensed font. PDF files embed the fonts used for their text.

## External links

Links to GitHub, OpenWrt documentation and project repositories lead to external websites. Those services are not bundled with this static site.
