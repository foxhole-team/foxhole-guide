<p align="center">
  <img src="assets/images/foxhole-animated.gif" alt="Animated FoxHole fox" width="180" height="180">
</p>

<h1 align="center">📖 FoxHole Guide</h1>
<p align="center">A guide website for FoxHole VPN, FoxHole Guard and OpenWrt.</p>

<p align="center">
  <a href="https://foxhole-team.github.io/foxhole-guide/"><img src="assets/readme/open-guide.svg" alt="Open FoxHole Guide" width="272" height="48"></a>
</p>
<p align="center"><a href="https://foxhole-team.github.io/foxhole-guide/">foxhole-team.github.io/foxhole-guide</a></p>

<p align="center">
  <img src="https://img.shields.io/badge/languages-8-f68b3d?style=flat-square" alt="8 languages">
  <img src="https://img.shields.io/badge/themes-3-f68b3d?style=flat-square" alt="3 themes">
</p>

## FoxHole ecosystem

<p align="center">
  <a href="https://github.com/foxhole-team/foxhole-vpn"><img src="assets/readme/repo-vpn.svg" alt="FoxHole VPN" width="144" height="40"></a>
  <a href="https://github.com/foxhole-team/foxhole-guard"><img src="assets/readme/repo-guard.svg" alt="FoxHole Guard" width="144" height="40"></a>
  <a href="https://github.com/foxhole-team/foxhole-core"><img src="assets/readme/repo-core.svg" alt="FoxHole Core" width="144" height="40"></a>
  <a href="https://github.com/foxhole-team/foxhole-openwrt-client"><img src="assets/readme/repo-openwrt.svg" alt="FoxHole OpenWrt" width="144" height="40"></a>
  <a href="https://github.com/foxhole-team/foxhole-db"><img src="assets/readme/repo-db.svg" alt="FoxHole DB" width="144" height="40"></a>
</p>

## App screens in READMEs

The guide renders the Guard, VPN and OpenWrt examples from HTML, with shared language and palette settings. Update the matching components under `assets/app-screens/` along with visible app changes. To refresh the labels, map geometry and artwork from the source checkouts, run:

```sh
python3 scripts/build_screen_data.py --vpn /path/to/vpn --guard /path/to/guard --openwrt /path/to/openwrt --output assets/app-screens
```

Export a PNG from the same component when a repository README needs an image. Node.js 22+ and local Chromium, Brave or Google Chrome are required.

```sh
node scripts/export_screen.mjs --screen vpn-main --lang ru --theme dark --out vpn-ru.png
```

Available screens are `vpn-main`, `vpn-router-full`, `guard-main`, `guard-router` and `dashboard`. Use `--help` for palette, accent and browser options. Keep approved exports in the Guide repository and link each consuming README to the image at a published Guide commit. Link the image to the interactive guide. Store screenshots supplied by the owner remain independent of these generated examples.

Guard and VPN load the published Guide over HTTPS from GitHub Pages and reuse its public resources for up to seven days. Their only local Guide UI is the themed preloader. When the device is offline, it shows an offline message until internet access returns. Site changes can be reviewed locally before publication.

The interactive demo reuses the OpenWrt web panel with an in-memory data adapter. Rebuild its pack from the matching OpenWrt source checkout:

```sh
python3 scripts/build_panel_demo.py --openwrt /path/to/openwrt --output assets/panel-demo --qr-svg scripts/panel-demo-qr.svg
```

To share the entire guide as a single offline HTML file, run `python3 scripts/export_html.py /path/outside/the/checkout/guide.html`.

## Repository

| Path | Contents |
| --- | --- |
| `index.html`, `styles.css`, `app.js` | Website and interface |
| `content/` | Guide text in eight languages |
| `assets/` | Brand assets, HTML app previews, router model, reference screenshots and fonts |
| `scripts/`, `.github/` | Project utilities and workflows |

[Code licence](LICENSE) · [Asset and font notices](THIRD_PARTY_NOTICES.md)
