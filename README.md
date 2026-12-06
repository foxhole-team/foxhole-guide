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

## 🖥️ Minimum hardware requirements

Two ARM64 / MediaTek Filogic installation profiles for release 1.1.0. The figures show the device’s total memory and storage capacity.

| Installation profile | RAM | Flash storage | OpenWrt version |
|:---|---:|---:|:---|
| 💾 Installation in FLASH | 256 MiB | 128 MiB NAND | **25.12.5+** |
| 🧠 Installation in RAM | 256 MiB | 16 MiB NOR | **25.12.5+** |

## 📦 FoxHole OpenWrt component sizes

| Component | FLASH · APK download, MB | FLASH · Files in flash, MB | RAM · APK download, MB | RAM · Package files, MB | RAM · Network component in RAM, MB |
|:---|---:|---:|---:|---:|---:|
| 📦 **FoxHole OpenWrt** · Base package | 2.78 | 6.17 | 2.78 | 6.17 | — |
| ⚡ **Hysteria2** · VPN client | 4.52 | 11.39 | 0.28 | 2.87 | 8.52 |
| 🔗 **VLESS** · VPN client | 5.13 | 12.72 | 0.29 | 3.02 | 9.70 |
| 🛡️ **WireGuard** · VPN client | 4.49 | 11.33 | 0.28 | 2.87 | 8.46 |
| 🏠 **Hysteria2** · Home VPN server | 7.90 | 21.86 | 0.08 | 0.37 | 21.50 |

## 📊 Minimum free space for installation

### 🛡️ FLASH · VPN client only

**65 MB** of free flash space. Installation requires 265 MB of available RAM plus space for a backup.

### 🏠 FLASH · Client + home VPN server

**75 MB** of free flash space after installing the client. Adding the server requires 235 MB of available RAM.

### 🛡️ RAM · VPN client only

**210 MB** of available RAM for an isolated installation.

**10 MB of flash space** for the Hysteria2 database and loader if stored permanently in flash.

### 🏠 RAM · Client + home VPN server

**230 MB** of available RAM after installing the client.

**35 MB of free flash space** to add the server. Its files are loaded into RAM.

## Repository

| Path | Contents |
| --- | --- |
| `index.html`, `styles.css`, `app.js` | Website and interface |
| `content/` | Guide text in eight languages |
| `assets/` | Brand assets, HTML app previews, router model, reference screenshots and fonts |
| `scripts/`, `.github/` | Project utilities and workflows |

[Code licence](LICENSE) · [Asset and font notices](THIRD_PARTY_NOTICES.md)
