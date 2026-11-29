#!/usr/bin/env python3
"""Build the browser content bundle from the editable UTF-8 locale files."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LOCALES = ('en', 'ru', 'de', 'fr', 'es', 'ja', 'zh-CN', 'ar')


def main():
    content = {locale: json.loads((ROOT / 'content' / f'{locale}.json').read_text(encoding='utf-8')) for locale in LOCALES}
    reference_ids = [section['id'] for section in content['ru']['sections']]
    reference_ui = set(content['ru']['ui'])
    for locale, value in content.items():
        if [section['id'] for section in value['sections']] != reference_ids:
            raise ValueError(f'{locale}: section IDs differ from the Russian source')
        if set(value['ui']) != reference_ui:
            raise ValueError(f'{locale}: UI keys differ from the Russian source')
    (ROOT / 'assets' / 'content.js').write_text('window.FH_CONTENT = ' + json.dumps(content, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    print(f'Built {len(content)} languages, {len(reference_ids)} sections each.')


if __name__ == '__main__':
    main()
