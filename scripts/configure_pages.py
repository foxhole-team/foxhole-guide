#!/usr/bin/env python3
"""Resolve social-preview URLs and version guide assets for GitHub Pages.

The workflow passes the real Pages base_url, including a project path or a
custom domain. These metadata are present in the HTML that link preview bots
fetch; they do not depend on JavaScript execution.
"""

from __future__ import annotations

import argparse
from hashlib import sha256
import html
from pathlib import Path
import re
from urllib.parse import urlsplit


def configure(root: Path, base_url: str) -> None:
    parsed = urlsplit(base_url)
    if (parsed.scheme != 'https' or not parsed.hostname or parsed.username
            or parsed.password or parsed.query or parsed.fragment
            or any(c.isspace() for c in base_url)):
        raise ValueError('The public site URL must be an absolute HTTPS URL without credentials, query or fragment.')
    base_url = base_url.rstrip('/') + '/'
    index = root / 'index.html'
    source = index.read_text(encoding='utf-8')
    count = 0

    def replace_tag(match: re.Match[str]) -> str:
        nonlocal count
        tag = match.group(0)
        marker = re.search(r'data-deploy-url="([^"]*)"', tag)
        relative = html.unescape(marker.group(1))
        if relative.startswith(('/', '.')) or '..' in relative or urlsplit(relative).scheme:
            raise ValueError(f'Invalid relative deployment resource: {relative!r}')
        if relative and not (root / relative).is_file():
            raise ValueError(f'Missing social preview resource: {relative}')
        attribute = 'href' if tag.startswith('<link') else 'content'
        escaped = html.escape(base_url + relative, quote=True)
        updated, changed = re.subn(r'\b' + attribute + r'="[^"]*"',
                                   lambda _: f'{attribute}="{escaped}"', tag, count=1)
        if changed != 1:
            raise ValueError('A deployment metadata tag is missing its URL attribute.')
        count += 1
        return updated

    result = re.sub(r'<(?:meta|link)\b[^>]*\bdata-deploy-url="[^"]*"[^>]*>', replace_tag, source)
    if count != 4:
        raise ValueError(f'Expected 4 canonical/social URL tags, found {count}.')
    assets = [('styles.css', 'href'), ('app.js', 'src'), ('assets/content.js', 'src'),
              ('assets/app-screens/screen-data.js', 'src'), ('assets/router-tour/router-tour.css', 'href'),
              ('assets/router-tour/router-intro.js', 'src'), ('assets/router-tour/router-loader.js', 'src')]
    for asset, attribute in assets:
        fingerprint = sha256((root / asset).read_bytes())
        if asset.endswith('router-loader.js'):
            for path in ('router-model.js', 'router-tour.js'):
                fingerprint.update((root / 'assets/router-tour' / path).read_bytes())
        version = fingerprint.hexdigest()[:16]
        reference = rf'\b{attribute}="{re.escape(asset)}(?:\?v=[0-9a-f]+)?"'
        result, changed = re.subn(reference, f'{attribute}="{asset}?v={version}"', result)
        if changed != 1:
            raise ValueError(f'Expected one reference to {asset}, found {changed}.')
    index.write_text(result, encoding='utf-8')
    print(f'Configured {count} canonical and social-preview URLs for {base_url} and versioned guide assets.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base-url', required=True, help='Public HTTPS base URL, including the repository path if present.')
    parser.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1])
    args = parser.parse_args()
    configure(args.root.resolve(), args.base_url)
