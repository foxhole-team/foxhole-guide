<p align="center">
  <img src="assets/images/foxhole-animated.gif" alt="Animated FoxHole fox" width="180" height="180">
</p>

<h1 align="center">📖 FoxHole Guide</h1>
<p align="center">Set up FoxHole VPN and Guard on Android, pair an OpenWrt router and explore the controls in interactive demos.</p>

<p align="center">
  <a href="https://foxhole-team.github.io/foxhole-guide/"><img src="assets/readme/open-guide.svg" alt="Open FoxHole Guide" width="272" height="48"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/languages-8-f68b3d?style=flat-square" alt="8 languages">
  <img src="https://img.shields.io/badge/Guide_appearances-14-f68b3d?style=flat-square" alt="14 Guide appearances">
</p>

## What's new

**Next update · in review**

- Look up a router by model and hardware revision in the [compatibility checker](https://foxhole-team.github.io/foxhole-guide/#router-check).
- Jump to the compatibility checker from the introduction or use the memory calculator below it.

- Learn how to use ANTI DPI with selected sites, set FoxHole AI preferences and read the VPN traffic charts in the local Android builds.
- Find paired devices and add-ons in the router web panel. The Android app keeps a separate list of saved routers.
- Check the owner-signed public keys and all three signatures for releases using the new format.
- The router memory planner separates the RAM budget from package file sizes and identifies components whose memory use is still unknown.

**In the [published Guide](https://foxhole-team.github.io/foxhole-guide/)**

- Scroll down for a quick tour of the router displays, antennas and ports. Scrolling back up skips the tour. Drag the model to turn it, tap a part for details or use the arrows. Reduced motion keeps camera changes manual.
- Estimate RAM and storage costs in the [memory planner](https://foxhole-team.github.io/foxhole-guide/#router-memory).

See the [changelog](CHANGELOG.md) for the full list of changes.

## Android controls under review

**ANTI DPI** works on selected sites in Guard and VPN. Without a VPN, your public IP address stays visible. OpenWrt support is still being tested. The router needs a verified ANTI DPI module.

Tap **ANTI DPI** below your location. Select a site or use **+ → Web address** to add one. The seven built-in tiles and custom entries share a limit of 64 active hostnames. Add subdomains separately unless they are covered by **Media domains**. Hold a tile and confirm to remove it.

Tap **Connect**. A dim heart means a check is underway. A beating accent-colored heart means the check succeeded. A broken heart indicates an inactive or unresponsive site. **Disconnect** becomes available after the first success. After 60 seconds, use Refresh to retry unresponsive sites. The Guide uses simulated responses and never contacts your sites.

In **ANTI DPI settings**, choose 1, 2, 4 or 8 concurrent HTTPS checks and a per-site timeout of 15, 30, 45 or 60 seconds. Follow the system address order or try IPv4 or IPv6 first. Manual mode can try another preset on failure. For direct connections, choose where to split the first ClientHello. The four options are the TLS header and the middle, start or end of the server name (SNI).

Stop ANTI DPI to change either of these Android options. Media domains are on by default. HTTP/3 observation is off.

- **Media domains** extends a selection of `www.youtube.com` or `discord.com` to a limited set of YouTube video hosts or Discord attachment hosts. An exact selection takes precedence.
- **Observe HTTP/3** can detect an h3 offer in the first QUIC v1 Initial packet for a matching host. It leaves UDP traffic unchanged. The indicator does not confirm an HTTP/3 connection, voice call or video stream.

Under **About**, select [ANTI DPI](https://foxhole-team.github.io/foxhole-guide/#android) to open the Android instructions.

In **FoxHole AI → Learning settings**, site checks are selected by default. You can also enable VPN profiles, DNS lookups, connection options, updates, subscriptions, IPv4 or IPv6 and server sessions. The selected profile and connection option stay unchanged.

Open **Learning history** to review attempts, success rate and average time for a task. VPN profiles, connection options and server sessions also show stability. **Network status** shows connectivity indicators and, when available, the stages of the last site check. The Guide uses local examples. It reads no device data and sends no network probes.

Choose **Auto** or **Ask first**. The Android cache defaults to **Month** (30 days). Guard and VPN remember your choice of **Session**, **Week** or **Month**. Switching to **Session** clears the saved cache. The site preset file takes 1184 bytes. Learning history uses additional storage. End-to-end testing is still in progress.

On Android 12 or later, **Settings → Traffic statistics** in FoxHole VPN shows sent and received data by profile. Compare 24 hourly, 7 daily or 30 daily columns. To add ANTI DPI as a separate source, enable **Include traffic in statistics** in **ANTI DPI settings**.

### Starting a VPN while ANTI DPI is active

The app checks whether the selected profile supports ANTI DPI. With verified TLS, VLESS, VMess and Trojan support TCP, WebSocket, HTTP Upgrade, gRPC, HTTP/2 and XHTTP stream-one. Compatible VLESS profiles can also use REALITY. Vision requires raw TCP, XUDP and either REALITY or TLS 1.3. ECH, insecure TLS and VLESS Encryption are excluded. A subscription URL only downloads the profile.

Only compatible profiles offer **Don’t show again**. Others always show a warning and start without ANTI DPI if you continue. Site checks pause during the VPN session. A normal disconnect triggers a fresh check of previously active sites that are still selected.

### Router controls under review

In the web panel, **Settings → Paired devices → Hide the top icon** hides the shortcut and keeps the pairings. Android has a separate list of saved routers. **Settings → Add-ons** in the web panel lists ANTI DPI and FoxHole AI. Router integration is still being tested.

## Appearance

The Guide’s **Appearance** menu has **14 choices**. Three are FoxHole Original White, Dark and Night. The other 11 are named palettes, including Mint Arcade Day, Mint Arcade Night and Nord.

| Where | How to choose an appearance |
| --- | --- |
| Guide and live HTML app previews | Choose any of the 14 appearances. The previews follow the site selection. |
| Guard and VPN on Android | Choose System, FoxHole Original Theme or one of the same 11 palettes. Under Original, choose Light, Dark or Night. |
| OpenWrt panel and its Guide demo | Choose FoxHole Original Theme or one of the 11 palettes. Under Original, choose Light, Dark or Night. |

Reference screenshots and router preview images use the three base modes. The live viewer follows the selected palette and accent.

## FoxHole ecosystem

<p align="center">
  <a href="https://github.com/foxhole-team/foxhole-vpn"><img src="assets/readme/repo-vpn.svg" alt="FoxHole VPN" width="144" height="40"></a>
  <a href="https://github.com/foxhole-team/foxhole-guard"><img src="assets/readme/repo-guard.svg" alt="FoxHole Guard" width="144" height="40"></a>
  <a href="https://github.com/foxhole-team/foxhole-core"><img src="assets/readme/repo-core.svg" alt="FoxHole Core" width="144" height="40"></a>
  <a href="https://github.com/foxhole-team/foxhole-openwrt-client"><img src="assets/readme/repo-openwrt.svg" alt="FoxHole OpenWrt" width="144" height="40"></a>
  <a href="https://github.com/foxhole-team/foxhole-db"><img src="assets/readme/repo-db.svg" alt="FoxHole DB" width="144" height="40"></a>
</p>

## 🖥️ Router compatibility

[Look up the router and hardware revision](https://foxhole-team.github.io/foxhole-guide/#router-check) by model or manufacturer. The Guide searches an offline snapshot of the OpenWrt Table of Hardware and release profiles. It checks the selected board against FoxHole installation rules separately. A matching platform alone cannot confirm an installation.

The calculator shows estimated costs for the chosen features. The installer checks the exact firmware, storage layout, available memory, recovery space and signed package catalog.

RAM and flash show total capacity. ANTI DPI and FoxHole AI integration on OpenWrt is in progress. The optional AI beta requires at least 24 MiB of available RAM at runtime. The threshold includes an 8 MiB worker budget and a 16 MiB reserve. AI remains unavailable without a verified module, engine and catalog.

The planner estimates memory use in MiB. In RAM mode, the package files already count toward the RAM total. The installer checks free space for the selected packages, dependencies and backup.

## 📦 FoxHole OpenWrt 1.1.0 reference figures

These historical tables use decimal MB. Use the installer’s current checks to decide whether a new release fits. The APK files here are OpenWrt packages for the router.

| Component | FLASH · APK download, MB | FLASH · Files in flash, MB | RAM · APK download, MB | RAM · Package files, MB | RAM · Network component in RAM, MB |
|:---|---:|---:|---:|---:|---:|
| 📦 **FoxHole OpenWrt** · Base package | 2.78 | 6.17 | 2.78 | 6.17 | — |
| ⚡ **Hysteria2** · VPN client | 4.52 | 11.39 | 0.28 | 2.87 | 8.52 |
| 🔗 **VLESS** · VPN client | 5.13 | 12.72 | 0.29 | 3.02 | 9.70 |
| 🛡️ **WireGuard** · VPN client | 4.49 | 11.33 | 0.28 | 2.87 | 8.46 |
| 🏠 **Hysteria2** · Home VPN server | 7.90 | 21.86 | 0.08 | 0.37 | 21.50 |

### Installation space recorded for 1.1.0

| Installation | Available RAM | Free flash |
| --- | ---: | --- |
| FLASH · VPN client | 265 MB plus backup space | 65 MB |
| FLASH · Add a home VPN server after installing the client | 235 MB | 75 MB |
| RAM · VPN client in isolation | 210 MB | 10 MB if the Hysteria2 database and loader are stored in flash |
| RAM · Add a home VPN server after installing the client | 230 MB | 35 MB |

The historical 35 MB flash requirement exceeds the capacity of a 16 MiB device. Support for the base package does not guarantee that every optional component will fit.

## 🔏 Release signatures

<!-- foxhole-release-verification-v2 -->
Use the procedure for the intended repository, release tag and channel. The new format requires an independently trusted copy of [FoxHole Core](https://github.com/foxhole-team/foxhole-core) containing `scripts/verify_release_v2.py`. Check `docs/RELEASE-SIGNATURES.md` in that copy. This section describes the format and does not announce a release.

The owner’s Ed25519 signing key authenticates `config/release-keys-v1.json` through `config/release-keys-v1.json.asc`. The verifier pins generation 1 and the SHA-256 of that list, `7de528d8527fd1d9e76a0459763228228874c2683ae72ef4f7baf8441bffc858`.

| Public key | Signing subkey fingerprint or public key SHA-256 | Signature over `SHA256SUMS` |
| --- | --- | --- |
| Ed25519 · OpenPGP | `0B954B66780BDA4F5FC995224C80DC5BBBB25151` | `SHA256SUMS.asc` |
| ECDSA P-521 · OpenPGP | `A24E6491925AE45CB2FD0FBDE6A23D605C163E4D` | `SHA256SUMS.p521.asc` |
| ML-DSA-65 · SHA-256 of DER | `d3d73b508ac9a78e0294ef01a7635e7215e8ab94a8e8273852ca3e641b6cb739` | `SHA256SUMS.mldsa65` |

Run from the trusted Core root with Python 3.11+, GnuPG and OpenSSL 3.5+ supporting ML-DSA-65. Replace `/path/to/release` with the complete release directory, including all assets, the unchanged checksum list and its three signatures. Keep unrelated files outside that directory.

```sh
python3 scripts/verify_release_v2.py keys
python3 scripts/verify_release_v2.py release /path/to/release
```

For a partial download, append `--asset FILE` to the second command for each exact filename. All three signatures must verify the same bytes in both modes. Stop if a signature or checksum is missing or invalid. Older releases follow their documented procedure. A verification failure never authorizes a switch to an older format.

The Ed25519 owner key on the YubiKey also authorizes the release commit and annotated tag. The password-protected P-521 software key signs both Git objects. ML-DSA-65 covers the checksum list. Android app certificates and F-Droid and OpenWrt package keys stay unchanged. FoxHole DB manifests still use ECDSA P-256. No key installation on phones or routers is required.

For official Guard and VPN APKs signed by the project, run `apksigner verify --print-certs FILE.apk` from Android SDK Build Tools with the exact APK filename. Compare the signing certificate SHA-256 with `e59de2486084c38f3c77e9df0eb5eff9a4559f3c68024f1208e0e9c04b0df665`. F-Droid builds follow their own signing policy.

## Repository

| Path | Contents |
| --- | --- |
| `index.html`, `styles.css`, `app.js` | Website and interface |
| `content/`, `assets/content.js` | Guide text in eight languages and the generated browser bundle |
| `assets/` | Brand assets, HTML app previews, router model, reference screenshots and fonts |
| `scripts/`, `.github/` | Content and preview generators, offline HTML export, site checks and the Pages workflow |

[Code licence](LICENSE) · [Asset and font notices](THIRD_PARTY_NOTICES.md)
