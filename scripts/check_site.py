#!/usr/bin/env python3
"""Validate this buildless site and, optionally, its distributable ZIP.

Uses only Python's standard library. This does not contact external services
or replace a browser check of responsive layout and interaction.
"""

from __future__ import annotations

import argparse
import base64
import hashlib
import html
from html.parser import HTMLParser
import json
from pathlib import Path, PurePosixPath
import re
import stat
import sys
from urllib.parse import unquote, urlsplit
import xml.etree.ElementTree as ET
import zipfile


LOCALES = ('en', 'ru', 'de', 'fr', 'es', 'ja', 'zh-CN', 'ar')
OLD_DPI_COPY = re.compile(r'zapret[\s-]*2|запрет[\s-]*2|nfqws|github\.com/bol-van/', re.I)
THEMES = ('dark', 'light', 'night')
SCREEN_ROLES = ('vpn-main', 'vpn-router', 'vpn-router-full', 'guard-main', 'guard-router', 'dashboard')
SECTION_IDS = (
    'overview', 'requirements', 'install', 'web', 'android', 'pairing', 'routing',
    'games', 'home', 'updates', 'troubleshooting', 'verification',
)
REQUIRED_UI_KEYS = frozenset({"documentTitle", "contents", "settingsTitle", "chooseLanguage", "appearance", "search", "preferencesSession"})
STARTUP_UI_KEYS = {'settingsTitle', 'saveSettings'}
CODE_ELEMENTS = re.compile(r'<code\b[^>]*>.*?</code>', re.S)

FORBIDDEN_PARTS = {
    '.git', '.openai', '.codex', '.idea', '.vscode', '__pycache__',
    '__MACOSX', 'node_modules', '.DS_Store', '.pytest_cache',
}
FORBIDDEN_NAMES = {
    '.env', '.env.local', '.env.production', '.npmrc', '.pypirc',
    'id_rsa', 'id_ed25519', 'credentials.json', 'library_upload_request.json',
    'library_download_request.json',
}
TEXT_SUFFIXES = {'.html', '.css', '.js', '.json', '.yml', '.yaml', '.md', '.py', '.txt'}
SECRET_PATTERNS = {
    'private key': re.compile(r'-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----'),
    'GitHub personal token': re.compile(r'\bgh[pousr]_[A-Za-z0-9]{30,}\b'),
    'GitHub fine-grained token': re.compile(r'\bgithub_pat_[A-Za-z0-9_]{40,}\b'),
    'AWS access key': re.compile(r'\b(?:AKIA|ASIA)[A-Z0-9]{16}\b'),
}


class DocumentLinks(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.refs: list[str] = []
        self.ids: set[str] = set()
        self.issues: list[str] = []
        self.ui_keys: set[str] = set()
        self.images: list[dict[str, str | None]] = []
        self.elements_by_id: dict[str, tuple[str, dict[str, str | None]]] = {}
        self.deployment_urls: list[tuple[str, dict[str, str | None]]] = []
        self.viewport = False
        self.router_tours = 0
        self.addon_demos = 0
        self.app_screens = []
        self.panel_demos = 0

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        data = dict(attrs)
        if tag == 'fh-panel-demo':
            self.panel_demos += 1
        if tag == 'fh-app-screen':
            self.app_screens.append(data.get('variant'))
        if tag == 'fh-router-tour':
            self.router_tours += 1
        if tag == 'fh-addon-demo':
            self.addon_demos += 1
        for key in ('data-i18n', 'data-i18n-aria', 'data-i18n-alt', 'data-i18n-placeholder'):
            if data.get(key):
                self.ui_keys.add(data[key])
        if data.get('id'):
            self.ids.add(data['id'])
            self.elements_by_id[data['id']] = (tag, data)
        if 'data-deploy-url' in data:
            self.deployment_urls.append((tag, data))
        if tag == 'meta' and data.get('name', '').lower() == 'viewport':
            self.viewport = 'width=device-width' in data.get('content', '').replace(' ', '')
        for key in ('src', 'href', 'poster'):
            if data.get(key):
                self.refs.append(data[key])
        if tag == 'meta' and (data.get('property') in ('og:url', 'og:image') or data.get('name') == 'twitter:image'):
            if data.get('content'):
                self.refs.append(data['content'])
        if data.get('srcset'):
            for part in data['srcset'].split(','):
                value = part.strip().split()
                if value:
                    self.refs.append(value[0])
        if tag == 'img' and 'alt' not in data:
            self.issues.append('An image is missing its alt attribute')
        if tag == 'img':
            self.images.append(data)
        if tag == 'a' and data.get('target') == '_blank':
            rel = set(data.get('rel', '').split())
            if 'noopener' not in rel:
                self.issues.append('A target=_blank link is missing rel=noopener')


def load_content(path: Path) -> dict:
    value = path.read_text(encoding='utf-8')
    start = re.search(r'window\.FH_CONTENT\s*=\s*', value)
    if not start:
        raise ValueError('Expected window.FH_CONTENT = { ...JSON... };')
    decoder = json.JSONDecoder()
    content, end = decoder.raw_decode(value[start.end():])
    remainder = value[start.end() + end:].strip()
    if remainder not in ('', ';'):
        raise ValueError('Content must be a JSON object assignment, without executable trailing code')
    if not isinstance(content, dict):
        raise ValueError('FH_CONTENT must be an object')
    return content


def portable_path(value: str) -> str | None:
    """Return a reason if a distributed path contains unsafe/private material."""
    path = PurePosixPath(value)
    if path.is_absolute() or '..' in path.parts or '\\' in value or re.match(r'^[A-Za-z]:', value):
        return 'absolute path, parent traversal or backslash path'
    for part in path.parts:
        if part in FORBIDDEN_PARTS or part in FORBIDDEN_NAMES:
            return f'private or generated entry {part!r}'
        if part.startswith('._') or (part.startswith('.env.') and part != '.env.example'):
            return f'private or platform metadata entry {part!r}'
    return None


def inspect_secrets(name: str, data: bytes, errors: list[str]) -> None:
    if Path(name).suffix.lower() not in TEXT_SUFFIXES and Path(name).name != 'LICENSE':
        return
    try:
        text = data.decode('utf-8')
    except UnicodeDecodeError:
        return
    for label, pattern in SECRET_PATTERNS.items():
        if pattern.search(text):
            errors.append(f'{name}: looks like a {label}; review it before distribution')


def check_reference(value: str, base: Path, root: Path, ids: set[str],
                    origin: str, errors: list[str]) -> bool:
    value = html.unescape(value.strip())
    if not value or '${' in value or '{{' in value:
        return False
    if value.startswith(('data:', 'blob:')):
        return False
    try:
        url = urlsplit(value)
    except ValueError:
        errors.append(f'{origin}: malformed URL {value!r}')
        return False
    if url.scheme in ('http', 'https', 'mailto', 'tel', 'data', 'blob') or url.netloc:
        return False
    if url.scheme:
        errors.append(f'{origin}: unsupported resource URL scheme {url.scheme!r}')
        return False
    if not url.path:
        if url.fragment and unquote(url.fragment) not in ids:
            errors.append(f'{origin}: unknown page anchor #{url.fragment}')
        return False
    if url.path.startswith('/'):
        errors.append(f'{origin}: root-relative URL breaks repository Pages paths: {value}')
        return False
    target = (base / unquote(url.path)).resolve()
    try:
        target.relative_to(root)
    except ValueError:
        errors.append(f'{origin}: local URL leaves the site directory: {value}')
        return False
    if not target.exists():
        errors.append(f'{origin}: missing local resource {value}')
    elif target.is_dir() and not (target / 'index.html').is_file():
        errors.append(f'{origin}: local link points to a folder without index.html: {value}')
    return True


def validate_zip(path: Path, root: Path, errors: list[str]) -> int:
    if not path.is_file():
        errors.append(f'ZIP not found: {path}')
        return 0
    count = 0
    with zipfile.ZipFile(path) as archive:
        seen: set[str] = set()
        files: dict[str, zipfile.ZipInfo] = {}
        for entry in archive.infolist():
            if entry.filename in seen:
                errors.append(f'ZIP has duplicate entry: {entry.filename}')
            seen.add(entry.filename)
            problem = portable_path(entry.filename)
            if problem:
                errors.append(f'ZIP {entry.filename}: {problem}')
            if stat.S_ISLNK(entry.external_attr >> 16):
                errors.append(f'ZIP contains a symlink: {entry.filename}')
            if not entry.is_dir():
                count += 1
                files[entry.filename] = entry
                inspect_secrets(entry.filename, archive.read(entry), errors)
        index_candidates = [name for name in files if name == 'index.html' or name.endswith('/index.html')]
        if len(index_candidates) != 1:
            errors.append('ZIP must contain exactly one site index.html')
            return count
        prefix = index_candidates[0][:-len('index.html')]
        expected: set[str] = set()
        for local in root.rglob('*'):
            if not local.is_file() or local.resolve() == path.resolve():
                continue
            relative = local.relative_to(root).as_posix()
            if portable_path(relative):
                continue
            member = prefix + relative
            expected.add(member)
            if member not in files:
                errors.append(f'ZIP is missing {relative}')
            elif archive.read(files[member]) != local.read_bytes():
                errors.append(f'ZIP has stale or altered bytes for {relative}')
        for member in files.keys() - expected:
            errors.append(f'ZIP contains an unexpected file: {member}')
    return count


def screen_path(locale: str, theme: str, role: str) -> str:
    """Mirror the website's local, theme-specific screenshot selection."""
    screen_locale = 'ru' if locale == 'ru' else 'en'
    theme_suffix = role in ('dashboard', 'vpn-router-full') or (
        theme == 'night' and role in ('vpn-main', 'guard-main', 'guard-router'))
    ending = f'-{theme}' if theme_suffix else '-light' if theme == 'light' else ''
    return f'assets/screens/{screen_locale}-{role}{ending}.svg'


def validate_screens(root: Path, expected: set[str], errors: list[str]) -> dict:
    path = root / 'assets/screens/crops.json'
    if not path.is_file():
        return {}
    try:
        crops = json.loads(path.read_text(encoding='utf-8'))
        if not isinstance(crops, dict):
            raise ValueError('Expected an object keyed by screenshot filename stem')
    except (ValueError, UnicodeError) as exc:
        errors.append(f'assets/screens/crops.json: {exc}')
        return {}
    expected_names = {Path(name).stem for name in expected}
    if set(crops) != expected_names:
        errors.append('assets/screens/crops.json: entries must match the expected screenshot SVGs')
    common_crops: dict[str, tuple] = {}
    for name in sorted(expected):
        file = root / name
        if not file.is_file() or file.stem not in crops:
            continue
        try:
            crop = crops[file.stem]
            rect = crop['crop']
            if (not isinstance(rect, list) or len(rect) != 4
                    or any(type(v) is not int for v in rect)):
                raise ValueError('Crop must contain four integer coordinates')
            left, top, right, bottom = rect
            width, height = right - left, bottom - top
            if min(left, top) < 0 or min(width, height) <= 0:
                raise ValueError('Crop rectangle has invalid dimensions')
            if (crop['width'], crop['height']) != (width, height):
                raise ValueError('Crop dimensions do not match its rectangle')
            svg = ET.fromstring(file.read_bytes())
            if (float(svg.get('width', '0')), float(svg.get('height', '0'))) != (width, height):
                raise ValueError('SVG dimensions do not match the recorded crop')
            if [float(v) for v in svg.get('viewBox', '').replace(',', ' ').split()] != [0, 0, width, height]:
                raise ValueError('SVG viewBox does not match the cropped viewport')
            images = [el for el in svg.iter() if el.tag.rsplit('}', 1)[-1] == 'image']
            if len(images) != 1:
                raise ValueError('Screenshot SVG must contain exactly one supplied image')
            image = images[0]
            href = image.get('{http://www.w3.org/1999/xlink}href', image.get('href', ''))
            if not href.startswith('data:image/png;base64,'):
                raise ValueError('Screenshot must embed its original PNG without external dependencies')
            png = base64.b64decode(href.split(',', 1)[1], validate=True)
            if png[:8] != b'\x89PNG\r\n\x1a\n' or png[12:16] != b'IHDR':
                raise ValueError('Embedded screenshot is not a valid PNG')
            source_width = int.from_bytes(png[16:20], 'big')
            source_height = int.from_bytes(png[20:24], 'big')
            if right > source_width or bottom > source_height:
                raise ValueError('Crop extends beyond the supplied screenshot')
            if (float(image.get('x', '0')), float(image.get('y', '0'))) != (-left, -top):
                raise ValueError('Embedded PNG position does not match the crop rectangle')
            if (float(image.get('width', '0')), float(image.get('height', '0'))) != (source_width, source_height):
                raise ValueError('Embedded screenshot has been stretched or resized')
            role = next(role for role in sorted(SCREEN_ROLES, key=len, reverse=True) if f'-{role}' in file.stem)
            comparison_key = role
            if role in ('guard-main', 'guard-router') and file.stem.endswith('-night'):
                comparison_key = file.stem
                asset = '00_main.png' if role == 'guard-main' else '04_openwrt.png'
                image_locale = 'ru-RU' if file.stem.startswith('ru-') else 'en-US'
                source = ('https://github.com/foxhole-team/foxhole-guard/blob/'
                          '398f5007c0101d4a7888ae9f5f4ee762ba2ab689/'
                          f'fastlane/metadata/android/{image_locale}/images/phoneScreenshots/{asset}')
                blob_hash = hashlib.sha1(f'blob {len(png)}\0'.encode('ascii') + png).hexdigest()
                if (rect != [0, 0, source_width, source_height] or crop.get('source') != source
                        or crop.get('git_blob_sha') != blob_hash
                        or crop.get('source_sha256') != hashlib.sha256(png).hexdigest()):
                    raise ValueError('Night Guard screenshot must retain the complete GitHub image')
            if role == 'vpn-main':
                if width * 1800 != height * 856:
                    raise ValueError('VPN main screenshots must share the same aspect ratio')
                if crop.get('source_sha256') != hashlib.sha256(png).hexdigest():
                    raise ValueError('VPN main screenshot differs from the original source')
                if file.stem.endswith('-night'):
                    comparison_key += '-night'
                    if rect != [0, 0, 856, 1800] or (source_width, source_height) != (856, 1800):
                        raise ValueError('The night VPN main screenshot must retain the complete GitHub image')
                    image_locale = 'ru-RU' if file.stem.startswith('ru-') else 'en-US'
                    source_url = ('https://github.com/foxhole-team/foxhole-vpn/blob/'
                                  'dadfcf60ac0522293eb5891ccda006f42cb139d4/'
                                  f'fastlane/metadata/android/{image_locale}/images/phoneScreenshots/00_main.png')
                    blob_hash = hashlib.sha1(b'blob ' + str(len(png)).encode('ascii') + b'\0' + png).hexdigest()
                    if crop.get('source') != source_url or crop.get('git_blob_sha') != blob_hash:
                        raise ValueError('VPN main screenshot does not match the recorded GitHub source')
                elif rect != [24, 136, 1415, 3061] or (source_width, source_height) != (1440, 3120):
                    raise ValueError('VPN main crop must retain the app UI and remove the Android bars')
            if role == 'vpn-router-full':
                night = file.stem.endswith('-night')
                expected_crop = [0, 0, 856, 1800] if night else [25, 107, 919, 1987]
                if rect != expected_crop:
                    raise ValueError('The overview router screenshot crop must exclude the Android bars')
                comparison_key += '-' + file.stem.rsplit('-', 1)[-1]
                expected_size = (856, 1800) if night else (945, 2048)
                if (source_width, source_height) != expected_size:
                    raise ValueError(f'Unexpected full screenshot size: expected {expected_size}')
                if crop.get('source_sha256') != hashlib.sha256(png).hexdigest():
                    raise ValueError('Full screenshot bytes differ from the recorded source SHA256')
                if file.stem.endswith('-night'):
                    image_locale = 'ru-RU' if file.stem.startswith('ru-') else 'en-US'
                    source_url = ('https://github.com/foxhole-team/foxhole-vpn/blob/main/'
                                  f'fastlane/metadata/android/{image_locale}/images/phoneScreenshots/02_openwrt.png')
                    if crop.get('source') != source_url:
                        raise ValueError('Night full screenshot is missing its project-source attribution')
                    blob_hash = hashlib.sha1(b'blob ' + str(len(png)).encode('ascii') + b'\0' + png).hexdigest()
                    if crop.get('git_blob_sha') != blob_hash:
                        raise ValueError('Night full screenshot bytes differ from the recorded Git blob')
            if comparison_key in common_crops and common_crops[comparison_key] != tuple(rect):
                raise ValueError(f'{comparison_key} crops differ between corresponding screenshots')
            common_crops[comparison_key] = tuple(rect)
        except (ValueError, TypeError, KeyError, ET.ParseError, StopIteration) as exc:
            errors.append(f'{name}: {exc}')
    for locale in LOCALES:
        for theme in THEMES:
            for role in SCREEN_ROLES:
                target = screen_path(locale, theme, role)
                if target not in expected or not (root / target).is_file():
                    errors.append(f'{locale}/{theme}/{role}: missing selected screenshot {target}')
    return crops


def validate_branding(root: Path, errors: list[str]) -> list[str]:
    """Check deployable icon and social-card assets without image libraries."""
    expected_pngs = {
        'apple-touch-icon.png': (180, 180),
        'icon-192.png': (192, 192),
        'icon-512.png': (512, 512),
        'social-card.png': (1200, 630),
    }
    for name, dimensions in expected_pngs.items():
        path = root / 'assets/images' / name
        if not path.is_file():
            continue
        data = path.read_bytes()
        if data[:8] != b'\x89PNG\r\n\x1a\n' or data[12:16] != b'IHDR':
            errors.append(f'assets/images/{name}: invalid PNG header')
        elif (int.from_bytes(data[16:20], 'big'), int.from_bytes(data[20:24], 'big')) != dimensions:
            errors.append(f'assets/images/{name}: expected dimensions {dimensions}')
    ico = root / 'favicon.ico'
    if ico.is_file():
        data = ico.read_bytes()
        count = int.from_bytes(data[4:6], 'little')
        if data[:4] != b'\x00\x00\x01\x00' or count != 3 or len(data) < 6 + 16 * count:
            errors.append('favicon.ico: expected a valid ICO with three sizes')
        else:
            sizes = set()
            for i in range(count):
                entry = data[6 + 16 * i:22 + 16 * i]
                sizes.add((entry[0] or 256, entry[1] or 256))
                length, offset = int.from_bytes(entry[8:12], 'little'), int.from_bytes(entry[12:16], 'little')
                if not length or offset < 6 + 16 * count or offset + length > len(data):
                    errors.append('favicon.ico: invalid embedded icon bounds')
            if sizes != {(16, 16), (32, 32), (48, 48)}:
                errors.append('favicon.ico: expected 16, 32 and 48 pixel icons')
    manifest_file = root / 'site.webmanifest'
    if not manifest_file.is_file():
        return []
    try:
        manifest = json.loads(manifest_file.read_text(encoding='utf-8'))
        if manifest.get('start_url') != './' or manifest.get('scope') != './':
            raise ValueError('start_url and scope must remain relative to the site folder')
        icons = manifest['icons']
        expected_icons = {
            ('assets/images/icon-192.png', '192x192', 'image/png'),
            ('assets/images/icon-512.png', '512x512', 'image/png'),
        }
        if {(item['src'], item['sizes'], item['type']) for item in icons} != expected_icons:
            raise ValueError('Expected the local 192 and 512 pixel PNG icons')
        return [item['src'] for item in icons]
    except (ValueError, TypeError, KeyError, UnicodeError) as exc:
        errors.append(f'site.webmanifest: {exc}')
        return []


def validate_page_controls(doc: DocumentLinks, errors: list[str]) -> None:
    for control, menu in (
        ('language-button', 'language-menu'),
        ('appearance-button', 'appearance-menu'),
        ('startup-language-trigger', 'startup-language-menu'),
        ('startup-theme-trigger', 'startup-theme-menu'),
    ):
        tag, attrs = doc.elements_by_id.get(control, ('', {}))
        if tag != 'button' or attrs.get('data-dropdown') != menu or attrs.get('aria-controls') != menu:
            errors.append(f'index.html: missing or disconnected dropdown control {control}')
        menu_tag, menu_attrs = doc.elements_by_id.get(menu, ('', {}))
        if (menu_tag == 'dialog' or menu_attrs.get('role') != 'menu'
                or menu_attrs.get('aria-labelledby') != control or 'hidden' not in menu_attrs):
            errors.append(f'index.html: {menu} must be an initially hidden labelled dropdown menu')
    if {'language-dialog', 'theme-dialog', 'appearance-dialog'} & doc.ids:
        errors.append('index.html: obsolete language/theme dialogs remain')
    _, loader_attrs = doc.elements_by_id.get('startup-preloader', ('', {}))
    if loader_attrs.get('role') != 'status':
        errors.append('index.html: startup-preloader must be an accessible loading status')
    settings_tag, settings_attrs = doc.elements_by_id.get('startup-settings', ('', {}))
    if (settings_tag != 'dialog' or 'open' in settings_attrs
            or settings_attrs.get('aria-labelledby') != 'startup-settings-title'):
        errors.append('index.html: startup-settings must be an initially closed labelled native dialog')
    _, settings_title = doc.elements_by_id.get('startup-settings-title', ('', {}))
    if settings_title.get('data-i18n') != 'settingsTitle':
        errors.append('index.html: startup settings title must use its shared translation')
    save_tag, _ = doc.elements_by_id.get('startup-save', ('', {}))
    if save_tag != 'button' or 'saveSettings' not in doc.ui_keys:
        errors.append('index.html: startup settings need a translated Save button')
    if 'site-shell' not in doc.ids:
        errors.append('index.html: site-shell is required for the startup reveal')
    expected = {
        'canonical': '', 'og:url': '',
        'og:image': 'assets/images/social-card.png',
        'twitter:image': 'assets/images/social-card.png',
    }
    actual = {}
    values = {}
    for tag, attrs in doc.deployment_urls:
        key = 'canonical' if tag == 'link' and attrs.get('rel') == 'canonical' else attrs.get('property', attrs.get('name'))
        actual[key] = attrs.get('data-deploy-url')
        values[key] = attrs.get('href') if tag == 'link' else attrs.get('content')
    if len(doc.deployment_urls) != 4 or actual != expected:
        errors.append('index.html: expected four canonical/social URL markers for configure_pages.py')
        return
    base = values['canonical']
    if base == './':
        resolved = {key: relative or './' for key, relative in expected.items()}
    elif isinstance(base, str) and base.startswith('https://') and base.endswith('/'):
        resolved = {key: base + relative for key, relative in expected.items()}
    else:
        errors.append('index.html: canonical URL must be ./ or the configured public HTTPS base URL')
        return
    if values != resolved:
        errors.append('index.html: canonical and social-image URLs do not share the configured deployment base')



def validate_locales(root: Path, errors: list[str]) -> tuple[dict, list[tuple[str, DocumentLinks]], set[str]]:
    hardware = (root / 'assets/router-catalog.js').read_text(encoding='utf-8')
    catalog = json.loads(hardware.removeprefix('window.FH_ROUTER_CATALOG=').strip().removesuffix(';'))
    records = catalog['devices']
    if len(records) < 3000 or any(len(row) != 10 or not all(row[:2]) for row in records):
        errors.append('Hardware catalog is incomplete')
    for ident, model, flash in [('cudy:cudy_wr3000_v1', 'WR3000', 16), ('cudy:cudy_wr3000s_v1', 'WR3000S', 128)]:
        matching = [row for row in records if row[9] == ident]
        if len(matching)!=1 or matching[0][:3]!=['Cudy',model,'v1'] or matching[0][4:8]!=['mediatek/filogic','aarch64_cortex-a53',256,flash]:
            errors.append(f'{ident}: missing or ambiguous hardware revision')
    reference = json.loads((root / 'content/en.json').read_text(encoding='utf-8'))['routerCheck']
    if not {'search','brand','model','general','ram','flash','legacyLabel','otherTarget','otherBoard','wrongVersion','serverNote','limits'} <= reference.keys():
        errors.append('Missing hardware compatibility labels')
    """Validate editable locale files and their ready-to-serve browser bundle."""
    locales: dict[str, dict] = {}
    documents: list[tuple[str, DocumentLinks]] = []
    ids: set[str] = set(SECTION_IDS) | {f'heading-{sid}' for sid in SECTION_IDS}
    actual = {p.stem for p in (root / 'content').glob('*.json')}
    if actual != set(LOCALES):
        errors.append(f'content/: expected exactly these locales: {", ".join(LOCALES)}')
    for locale in LOCALES:
        file = root / 'content' / f'{locale}.json'
        if not file.is_file():
            continue  # Reported with the other required files below.
        try:
            value = json.loads(file.read_text(encoding='utf-8'))
            if not isinstance(value, dict):
                raise ValueError('The locale must be a JSON object')
            for key in ('title', 'description'):
                if not isinstance(value.get(key), str) or not value[key].strip():
                    raise ValueError(f'Missing {key}')
            ui = value.get('ui')
            if not isinstance(ui, dict) or not REQUIRED_UI_KEYS.issubset(ui):
                raise ValueError('Missing required guide navigation or preference strings')
            if any(not isinstance(v, str) or not v.strip() for v in ui.values()):
                raise ValueError('UI values must be nonempty strings')
            if missing_startup := STARTUP_UI_KEYS - set(ui):
                raise ValueError(f'Missing startup UI keys: {", ".join(sorted(missing_startup))}')
            sections = value.get('sections')
            if not isinstance(sections, list) or any(not isinstance(s, dict) for s in sections):
                raise ValueError('sections must be an array of objects')
            if [s.get('id') for s in sections] != list(SECTION_IDS):
                raise ValueError('Expected the same section IDs in canonical order')
            picker = value.get('routerCheck', {})
            if (picker.keys() != reference.keys() or any(not isinstance(v,str) or not v.strip() for v in picker.values())
                    or ui.get('checkRouter') != picker.get('action')):
                raise ValueError('Missing router lookup translation')
            hardware = next(s['html'] for s in sections if s['id']=='requirements')
            if (hardware.count('id="router-check"') != 1 or 'class="mem-planner"' not in hardware
                    or picker['general'] not in hardware or re.search('fh-boards|wr3000|cudy', hardware, re.I)):
                raise ValueError('Expected a hardware lookup plus model-neutral requirements')
            for section in sections:
                sid = section['id']
                for key in ('nav', 'title', 'intro', 'html'):
                    if not isinstance(section.get(key), str) or not section[key].strip():
                        raise ValueError(f'{sid}: missing {key}')
                body = section['html']
                if re.search(r'<\s*script\b|\son[a-z]+\s*=', body, re.I):
                    raise ValueError(f'{sid}: executable code inside guide HTML')
                doc = DocumentLinks()
                doc.feed(body)
                documents.append((f'content/{locale}.json ({sid})', doc))
                ids.update(doc.ids)
                expected_screen_language = 'ru' if locale == 'ru' else 'en'
                for ref in doc.refs:
                    if ref.startswith('assets/screens/') and not ref.startswith(f'assets/screens/{expected_screen_language}-'):
                        errors.append(f'content/{locale}.json ({sid}): expected {expected_screen_language} application screenshot: {ref}')
                for image in doc.images:
                    role = image.get('data-screen')
                    if role not in SCREEN_ROLES:
                        errors.append(f'content/{locale}.json ({sid}): screenshot is missing a valid data-screen role')
                    elif image.get('src') != screen_path(locale, 'dark', role):
                        errors.append(f'content/{locale}.json ({sid}): incorrect default screenshot for {role}')
                if sid == 'overview':
                    overview_roles = doc.app_screens
                    if overview_roles != ['guard-main', 'guard-router', 'vpn-main', 'vpn-router-full']:
                        errors.append(f'content/{locale}.json (overview): expected four HTML screen previews in order: Guard main, Guard router, VPN main, full VPN router')
                if sid == 'web' and (doc.app_screens != ['dashboard'] or doc.panel_demos != 1):
                    errors.append(f'content/{locale}.json (web): expected HTML dashboard preview')
                if sid == 'android':
                    if doc.addon_demos or 'addons' in value:
                        errors.append(f'content/{locale}.json: removed Android add-on demo is present')
                    if doc.app_screens or doc.router_tours != 1 or 'router-tour' not in doc.ids or any(img.get('data-screen') == 'vpn-router' for img in doc.images):
                        errors.append(f'content/{locale}.json (android): expected the router tour in the interactive management section')
                    tour = value.get('routerTour', {})
                    steps = tour.get('steps', [])
                    if len(steps) != 4 or not all(step.get('title') and step.get('body') for step in steps):
                        errors.append(f'content/{locale}.json: expected localized display, radio, WAN and LAN descriptions')
                    if not all(tour.get(key) for key in ('label', 'previous', 'next', 'demo', 'replay', 'skip')):
                        errors.append(f'content/{locale}.json: missing router tour labels')
                    captions = tour.get('showcase', {})
                    if not all(isinstance(captions.get(key), str) and captions[key].strip()
                               for key in ('lcd', 'radio0', 'lan1', 'wan', 'clock', 'body')):
                        errors.append(f'content/{locale}.json: missing router showcase captions')
            locales[locale] = value
        except (ValueError, TypeError, KeyError, UnicodeError) as exc:
            errors.append(f'content/{locale}.json: {exc}')

    reference = locales.get('ru')
    if reference:
        for locale, value in locales.items():
            if set(value['ui']) != set(reference['ui']):
                errors.append(f'content/{locale}.json: UI keys differ from Russian source')
            for source, translated in zip(reference['sections'], value['sections']):
                sid = source['id']
                if CODE_ELEMENTS.findall(source['html']) != CODE_ELEMENTS.findall(translated['html']):
                    errors.append(f'content/{locale}.json ({sid}): command/inline code differs from Russian source')
                source_links = re.findall(r'\bhref="([^"]*)"', source['html'])
                translated_links = re.findall(r'\bhref="([^"]*)"', translated['html'])
                if source_links != translated_links:
                    errors.append(f'content/{locale}.json ({sid}): links differ from Russian source')
                source_tags = re.findall(r'</?([a-zA-Z][\w:-]*)\b', source['html'])
                translated_tags = re.findall(r'</?([a-zA-Z][\w:-]*)\b', translated['html'])
                if source_tags != translated_tags:
                    errors.append(f'content/{locale}.json ({sid}): HTML structure differs from Russian source')
    bundle = root / 'assets/content.js'
    if bundle.is_file():
        try:
            generated = load_content(bundle)
            if set(generated) != set(LOCALES):
                errors.append('assets/content.js: expected all eight locales')
            for locale, value in locales.items():
                if generated.get(locale) != value:
                    errors.append(f'assets/content.js is stale for {locale}; run python3 scripts/build_content.py')
        except (ValueError, TypeError, UnicodeError) as exc:
            errors.append(f'assets/content.js: {exc}')
    return locales, documents, ids


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument('--zip', type=Path, dest='zip_path')
    args = parser.parse_args()
    root = args.root.resolve()
    errors: list[str] = []
    expected_screens = {screen_path(locale, theme, role)
                        for locale in ('ru', 'en') for theme in THEMES for role in SCREEN_ROLES}
    font_files = (
        'tiny5.woff', 'jetbrains-mono.woff', 'jetbrains-mono-medium.woff',
        'noto-sans.woff', 'noto-sans-bold.woff',
        'noto-arabic.woff2', 'noto-arabic-bold.woff2',
        'noto-jp.woff2', 'noto-jp-bold.woff2', 'noto-sc.woff2', 'noto-sc-bold.woff2',
        'Tiny5-OFL.txt', 'JetBrainsMono-OFL.txt', 'NotoSans-OFL.txt',
        'NotoArabic-LICENSE.txt', 'NotoCJK-LICENSE.txt',
    )
    required = {
        'assets/router-tour/router-tour.js', 'assets/router-tour/router-tour.css',
        'assets/router-tour/router-model.js', 'assets/router-tour/MODEL-LICENSE.txt',
        'assets/router-tour/router-loader.js', 'assets/router-tour/router-intro.js',
        *(f'assets/router-tour/posters/front-{theme}.webp' for theme in ('dark', 'light', 'night')),
        'index.html', 'styles.css', 'app.js', 'assets/content.js', 'README.md', 'CHANGELOG.md',
        'assets/router-check.js', 'assets/router-check.css', 'assets/router-catalog.js',
        'assets/app-screens/readme-views.js', 'assets/app-screens/readme-views.css',
        'scripts/build_router_catalog.py', 'scripts/build_content.py', 'scripts/check_site.py', 'scripts/configure_pages.py', 'scripts/export_screen.mjs', 'scripts/export_html.py', 'scripts/build_screen_data.py', 'scripts/build_panel_demo.py', 'scripts/panel-demo-qr.svg',
        '.github/workflows/pages.yml', '.nojekyll', 'LICENSE', 'THIRD_PARTY_NOTICES.md',
        '.github/workflows/labels.yml', '.github/labels.json',
        '.github/ISSUE_TEMPLATE/bug_report.yml', '.github/ISSUE_TEMPLATE/documentation.yml',
        '.github/ISSUE_TEMPLATE/translation.yml', '.github/ISSUE_TEMPLATE/feature_request.yml',
        '.github/ISSUE_TEMPLATE/question.yml', '.github/ISSUE_TEMPLATE/config.yml',
        'assets/screens/crops.json',
        'assets/images/logo-color.webp', 'assets/images/logo-mono.png',
        'assets/images/foxhole-animated.gif', 'assets/readme/open-guide.svg',
        'favicon.ico', 'site.webmanifest', 'assets/images/favicon.svg',
        'assets/omarchy-palette-license.txt',
        'assets/images/fox-foxhole-mint-arcade-night.webp',
        'assets/images/fox-foxhole-mint-arcade-day.webp',
        'assets/images/fox-omarchy-catppuccin-mocha.webp',
        'assets/images/fox-omarchy-everforest.webp',
        'assets/images/fox-omarchy-white.webp',
        'assets/images/fox-omarchy-flexoki-light.webp',
        'assets/images/fox-omarchy-catppuccin-latte.webp',
        'assets/images/fox-omarchy-rose-pine-dawn.webp',
        'assets/images/fox-omarchy-tokyo-night.webp',
        'assets/images/fox-omarchy-nord.webp',
        'assets/images/fox-omarchy-gruvbox.webp',
        'assets/images/apple-touch-icon.png', 'assets/images/icon-192.png',
        'assets/images/icon-512.png', 'assets/images/social-card.png',
    } | expected_screens
    coat_style = root/'assets/fox-coat.css'
    required.add('assets/fox-coat.css')
    if coat_style.is_file():
        required.update('assets/'+x for x in re.findall(r'images/(?:coat-[0-9a-fA-F]{6}|fox-night-natural)\.webp', coat_style.read_text()))
    required.update('assets/panel-demo/' + name for name in (
        'panel-pack.js', 'panel-demo.js', 'panel-demo.css', 'OPENWRT-LICENSE.txt', 'ASSET-NOTICES.txt',
    ))
    required.update('assets/app-screens/' + name for name in (
        'app-screens.css', 'app-screens.js', 'screen-data.js', 'fox-brand.webp',
        'hero-poster-dark.webp', 'hero-poster-night.webp', 'hero-poster-light.webp', 'Tabler-MIT.txt', 'NaturalEarth-PUBLIC-DOMAIN.txt',
    ))
    required.update(f'content/{locale}.json' for locale in LOCALES)
    required.update(f'assets/fonts/{name}' for name in font_files)
    required.update(f'assets/readme/repo-{name}.svg' for name in ('vpn', 'guard', 'core', 'openwrt', 'db'))
    for name in sorted(required):
        if not (root / name).is_file():
            errors.append(f'Missing required file: {name}')

    for old_name in ('ru-main.png', 'en-main.png', 'ru-router.png', 'en-router.png',
                     'dashboard.png'):
        if (root / 'assets/images' / old_name).exists():
            errors.append(f'Obsolete asset remains: assets/images/{old_name}')

    crops = validate_screens(root, expected_screens, errors)
    manifest_refs = validate_branding(root, errors)
    locales, documents, all_ids = validate_locales(root, errors)
    index = root / 'index.html'
    if index.is_file():
        doc = DocumentLinks()
        doc.feed(index.read_text(encoding='utf-8'))
        documents.append(('index.html', doc))
        all_ids.update(doc.ids)
        if not doc.viewport:
            errors.append('index.html: responsive viewport meta tag is missing')
        validate_page_controls(doc, errors)

    reference_count = 0
    for ref in manifest_refs:
        reference_count += check_reference(ref, root, root, all_ids, 'site.webmanifest', errors)
    used_ui_keys: set[str] = set()
    panel_keys: set[str] = set()
    for origin, doc in documents:
        used_ui_keys.update(doc.ui_keys)
        errors.extend(f'{origin}: {issue}' for issue in doc.issues)
        for value in doc.refs:
            reference_count += check_reference(value, root, root, all_ids, origin, errors)
        for image in doc.images:
            if not image.get('data-screen'):
                continue
            crop = crops.get(Path(image.get('src') or '').stem)
            if crop and (image.get('width'), image.get('height')) != (str(crop['width']), str(crop['height'])):
                errors.append(f'{origin}: screenshot dimensions differ from its crop: {image.get("src")}')

    css_urls = re.compile(r'url\(\s*[\'"]?([^\)\'"\s]+)[\'"]?\s*\)', re.I)
    css_imports = re.compile(r'@import\s+[\'"]([^\'"]+)[\'"]', re.I)
    js_resources = re.compile(
        r'([\'"`])((?:\.?\.?/)?(?:assets|content)/[^\'"`\r\n]*?'
        r'\.(?:png|jpe?g|webp|svg|gif|ico|woff2?|ttf|otf|json|js|css)'
        r'(?:[?#][^\'"`\r\n]*)?)\1', re.I)
    markdown_links = re.compile(r'\[[^\]]*\]\(([^\s)]+)\)')
    for item in root.rglob('*'):
        if not item.is_file() or (args.zip_path and item.resolve() == args.zip_path.resolve()):
            continue
        relative = item.relative_to(root).as_posix()
        # Git metadata belongs to the working checkout, never to a release ZIP.
        if relative == '.git' or relative.startswith('.git/'):
            continue
        if relative not in required:
            errors.append(f'{relative}: unexpected file; keep only the published site and its source/support files')
        problem = portable_path(relative)
        if problem:
            errors.append(f'{relative}: {problem}')
            continue
        if item.is_symlink():
            errors.append(f'{relative}: symlinks are not portable in the distribution')
        data = item.read_bytes()
        inspect_secrets(relative, data, errors)
        if relative in ('README.md', 'index.html') and OLD_DPI_COPY.search(data.decode('utf-8')):
            errors.append(f'{relative}: use ANTI DPI in public copy')
        suffix = item.suffix.lower()
        if suffix == '.webp':
            if len(data) < 12 or data[:4] != b'RIFF' or data[8:12] != b'WEBP':
                errors.append(f'{relative}: invalid WebP header')
            elif int.from_bytes(data[4:8], 'little') + 8 != len(data):
                errors.append(f'{relative}: incomplete or unexpected WebP file length')
        if suffix == '.css':
            text = data.decode('utf-8')
            for value in css_urls.findall(text) + css_imports.findall(text):
                reference_count += check_reference(value, item.parent, root, all_ids, relative, errors)
        if suffix == '.js' and item.name != 'content.js':
            text = data.decode('utf-8')
            if item.name in ('app.js', 'app-screens.js', 'readme-views.js', 'panel-demo.js'):
                if OLD_DPI_COPY.search(text):
                    errors.append(f'{relative}: old ANTI DPI label or upstream link in the renderer')
            target_keys = panel_keys if relative.startswith('assets/panel-demo/') else used_ui_keys
            target_keys.update(re.findall(r'''(?<![\w$])t\(\s*['"]([^'"]+)['"]''', text))
            for _, value in js_resources.findall(text):
                reference_count += check_reference(value, root, root, all_ids, relative, errors)
        if suffix == '.md':
            markdown = data.decode('utf-8')
            embedded_html = DocumentLinks()
            embedded_html.feed(markdown)
            errors.extend(f'{relative}: {issue}' for issue in embedded_html.issues)
            for value in markdown_links.findall(markdown) + embedded_html.refs:
                reference_count += check_reference(value, item.parent, root, all_ids, relative, errors)
        if suffix == '.svg':
            try:
                svg = ET.fromstring(data)
                svg_ids = {el.attrib['id'] for el in svg.iter() if 'id' in el.attrib}
                for el in svg.iter():
                    for attr, value in el.attrib.items():
                        if attr in ('href', '{http://www.w3.org/1999/xlink}href'):
                            reference_count += check_reference(value, item.parent, root, svg_ids, relative, errors)
            except ET.ParseError as exc:
                errors.append(f'{relative}: invalid SVG: {exc}')

    try:
        screens = (root/'assets/app-screens/screen-data.js').read_text()
        data, _ = json.JSONDecoder().raw_decode(screens.split('window.FH_APP_SCREEN_DATA = ', 1)[1])
        if data.get('androidDefaults') != {'days': 30, 'media': True, 'http3': False}:
            errors.append('Android must default to a 30-day AI cache, media domains on and HTTP/3 observation off')
        expected_sites = ['discord.com', 'www.youtube.com', 'www.instagram.com', 'github.com',
                          'www.torproject.org', 'www.linkedin.com', 'www.tiktok.com']
        if [item['domain'] for item in data['sites']] != expected_sites or not all(
                data['icons'].get(item['icon']) for item in data['sites']):
            errors.append('ANTI DPI needs the seven built-in sites and their local icons')
        if not all(data['icons'].get(k) for k in ('heart','heart_broken','refresh','plus','clock')):
            errors.append('Missing ANTI DPI or statistics preview icons')
        areas = data['aiAreas']
        expected_areas = ('SITE','PROFILE','DNS','BACKUP','UPDATE','SUBSCRIPTION','FAMILY','SERVER')
        if (tuple(area['id'] for area in areas) != expected_areas
                or any(area['selected'] is not (area['id'] == 'SITE')
                       or area['sessions'] is not (area['id'] in ('PROFILE','BACKUP','SERVER'))
                       or not data['icons'].get(area['icon']) for area in areas)):
            errors.append('Check Android AI task order, initial selection, stability and icons')
        renderer = (root/'assets/app-screens/app-screens.js').read_text()
        if any(term in renderer for term in ('fh-addon-demo','AddonDemo','data-fd-area','fd-fw-stats','fd-dns-stats')):
            errors.append('Removed standalone demo remains in the Guide bundle')
        if not all(data[group].get(key) for group in ('icons','guardIcons') for key in ('dns','fire')):
            errors.append('Missing native Android artwork')
        names = {locale: data['strings'][locale]['zapretName'] for locale in LOCALES}
        for locale, name in names.items():
            strings = data['strings'][locale]
            fw_keys = ('apps_now','blocked','policy','kill','unattributed','no_data','partial')
            if not strings.get('cli_stats_firewall_title') or not all(
                    strings.get('fw_stats_'+key) for key in fw_keys):
                errors.append(f'{locale}: missing Guard firewall counts or coverage labels')
            dns_keys = ('ads','trackers','telemetry','malicious','no_category','no_app','other_apps',
                        'unavailable','partial','categories','apps')
            if not all(strings.get('dns_stats_'+key) for key in dns_keys):
                errors.append(f'{locale}: missing Guard DNS measurement or coverage labels')
            if not all(strings.get(k) for k in ('zapret_create_title','zapret_website','zapret_choose','zapret_remove',
                                               'zapret_profile_help','dpix_address','dpix_settings','dpix_period',
                                               'dpix_count','dpix_profiles','router_dpi_refresh','router_connect','router_disconnect',
                                               'site_http3','site_h3_note','site_h3_seen','site_media','site_media_note','about_zapret_scope')):
                errors.append(f'{locale}: incomplete preset selection or compatibility information')
            modes = [strings.get('direct_'+key) for key in ('header','sni','sni_start','sni_end')]
            if not all(modes) or len(set(modes)) != 4:
                errors.append(f'{locale}: expected four distinct direct TLS options')
            if not all(strings.get('router_dpi_'+key) for key in ('mode','ask','auto','auto_note','ask_note','proposal','parameters')):
                errors.append(f'{locale}: missing router policy or notification copy')
            sections = {s['id']:s['html'] for s in locales[locale]['sections']}
            android = sections['android']
            intro = android
            labels = {strings.get(area['label']) for area in areas}
            adaptive = [v for k,v in strings.items() if k.startswith('adapt_')]
            if (len(labels) != 8 or not all(labels) or len(adaptive) != 36 or not all(adaptive)
                    or '%1$d' not in strings['adapt_ms']
                    or not all(strings[k] in intro for k in ('adapt_scopes','adapt_learning','adapt_network','adapt_weighted'))
                    ):
                errors.append(f'{locale}: incomplete Android AI settings, examples or network details')
            retention = [strings.get('ml_'+key, '') for key in ('session', 'week', 'month')]
            if (not all(retention) or len(set(retention)) != 3 or ' · '.join(retention) not in intro
                    or f'<strong>{retention[-1]}</strong>' not in intro or '30' not in intro
                    or 'ml_custom' in strings):
                errors.append(f'{locale}: expected three Android AI cache choices with Month selected by default')
            for term in (*modes, strings.get('site_media'), strings.get('site_http3'), '1184', 'QUIC v1',
                         'www.youtube.com', 'discord.com', 'REALITY', 'Vision', 'XUDP', 'ECH'):
                if not term or term not in android:
                    errors.append(f'{locale}: missing Android option or scope note: {term}')
            if '1184' not in sections['requirements']:
                errors.append(f'{locale}: memory planner must use the current cache size')
            if (name != 'ANTI DPI' or strings['zapret_choose'] != name
                    or strings['about_zapret_scope'] not in html.unescape(re.sub('<[^>]+>', '', intro))
                    or not all(name in strings[key] for key in ('dpix_settings','zapret_start','zapret_stop'))
                    or 'FoxHole AI' not in strings['ml_ai_scope']
                    ):
                errors.append(f'{locale}: Guide, widget, AI and ANTI DPI labels or scope differ')
            if (OLD_DPI_COPY.search(json.dumps(locales[locale], ensure_ascii=False))
                    or any(OLD_DPI_COPY.search(value) for value in strings.values() if isinstance(value, str))):
                errors.append(f'{locale}: old name or implementation reference in ANTI DPI copy')
    except (OSError, IndexError, KeyError, ValueError, TypeError) as exc:
        names = {}
        errors.append(f'Android preview labels: {exc}')
    try:
        pack = (root/'assets/panel-demo/panel-pack.js').read_text()
        payload = pack.split('window.FH_PANEL_PACK=', 1)[1]
        panel, _ = json.JSONDecoder().raw_decode(payload)
        for locale in LOCALES:
            table = panel['locales']['zh' if locale == 'zh-CN' else locale]
            name = names.get(locale)
            if (name != 'ANTI DPI' or table.get('antidpi.title') != name
                    or not all(table.get(k) for k in ('antidpi.extras','addons.module','addons.ai','addons.enable'))
                    or name not in table.get('antidpi.module', '')
                    or any(OLD_DPI_COPY.search(value) for value in table.values())):
                errors.append(f'Panel {locale}: check ANTI DPI title, settings entry and status')
            missing = panel_keys - set(table)
            if missing:
                errors.append(f'Panel {locale}: missing UI keys: {", ".join(sorted(missing))}')
    except (OSError, IndexError, KeyError, ValueError, TypeError) as exc:
        errors.append(f'Panel pack: {exc}')
    for locale, value in locales.items():
        missing_ui_keys = used_ui_keys - set(value['ui'])
        if missing_ui_keys:
            errors.append(f'content/{locale}.json: UI keys used by the page are missing: {", ".join(sorted(missing_ui_keys))}')

    zip_count = None
    if args.zip_path:
        try:
            zip_count = validate_zip(args.zip_path.resolve(), root, errors)
        except (zipfile.BadZipFile, OSError, RuntimeError) as exc:
            errors.append(f'Unable to validate ZIP: {exc}')
    if errors:
        for issue in sorted(set(errors)):
            print(f'ERROR: {issue}', file=sys.stderr)
        print(f'FAILED: {len(set(errors))} issue(s).', file=sys.stderr)
        return 1
    ui_count = len(locales['ru']['ui'])
    print(f'PASS: {len(locales)} locales, {ui_count} shared UI keys, {len(SECTION_IDS)} sections per locale, identical commands.')
    print(f'PASS: content JSON matches the browser bundle; {reference_count} local references exist.')
    print(f'PASS: {len(crops)} screenshot SVGs and local font licences.')
    print('PASS: 144 language/theme/screen selections resolve; crops and full-image source hashes match.')
    print('PASS: startup settings, preference dropdowns, relative web manifest, icons and canonical/social preview metadata.')
    print('PASS: only required site/source/support files; no private/tool entries or recognizable credentials (checkout .git ignored).')
    if zip_count is not None:
        print(f'PASS: ZIP has {zip_count} files and exactly matches the checked local files.')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
