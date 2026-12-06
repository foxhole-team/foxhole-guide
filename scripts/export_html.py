#!/usr/bin/env python3
"""Export the complete, offline FoxHole Guide as a single HTML document."""
import argparse
import base64
from functools import cache
import json
import mimetypes
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]

@cache
def data_uri(path):
    path = path.resolve()
    if not path.is_relative_to(ROOT) or not path.is_file():
        raise ValueError(f'Missing Guide resource: {path.name}')
    mime = mimetypes.guess_type(path.name)[0] or 'application/octet-stream'
    return 'data:'+mime+';base64,'+base64.b64encode(path.read_bytes()).decode()

def inline_style(path):
    css = path.read_text()
    def replace(match):
        target = match.group(2)
        if target.startswith(('data:', '#')):
            return match.group()
        return "url('"+data_uri(path.parent/target)+"')"
    return re.sub(r'''url\(\s*(['"]?)([^)'"]+)\1\s*\)''', replace, css)

def export(target):
    if target.resolve().is_relative_to(ROOT):
        raise ValueError('Choose an output outside the site source tree')
    page=(ROOT/'index.html').read_text()
    scripts=[]
    def collect(match):
        src=(ROOT/match.group(1)).read_text()
        scripts.append('<script>'+src.replace('</script',r'<\/script')+'</script>')
        return ''
    page=re.sub(r'<script\s+src="([^"]+)"\s+defer\s*></script>',collect,page)
    page=re.sub(r'<link\s+rel="stylesheet"\s+href="([^"]+)"\s*>',
                lambda m:'<style>'+inline_style(ROOT/m.group(1))+'</style>',page)
    page=re.sub(r'<link\s+rel="manifest"[^>]*>','',page)
    # Inline only HTML resource attributes. Fragment links and the guide's ordinary links stay navigable.
    page=re.sub(r'(?<![\w-])(src|href|content)="(assets/(?:images|fonts)/[^"]+|favicon\.ico)"',
                lambda m:m[1]+'="'+data_uri(ROOT/m[2])+'"',page)
    blocks=[]
    router=ROOT/'assets/router-tour'
    for name in ('router-model', 'router-tour'):
        source=(router/(name+'.js')).read_text().replace('</script',r'<\/script')
        blocks.append(f'<script id="fh-embedded-{name}" type="text/plain">{source}</script>')
    for theme in ('dark', 'light', 'night'):
        video=base64.b64encode((router/'posters'/f'turn-{theme}.mp4').read_bytes()).decode()
        blocks.append(f'<script id="fh-router-turn-{theme}" type="application/octet-stream">{video}</script>')
    packed=base64.b64encode((ROOT/'assets/panel-demo/panel-pack.js').read_bytes()).decode()
    blocks.append('<script id="fh-panel-pack-data" type="application/octet-stream">'+packed+'</script>')
    notices=[ROOT/'LICENSE',ROOT/'THIRD_PARTY_NOTICES.md']
    for group in ('fonts','router-tour','app-screens','panel-demo'):
        notices.extend(sorted((ROOT/'assets'/group).glob('*.txt')))
    notices.append(ROOT/'assets/omarchy-palette-license.txt')
    text='\n\n'.join(p.name+'\n'+p.read_text() for p in notices).replace('</script',r'<\/script')
    blocks.append('<script type="text/plain" id="fh-asset-notices">'+text+'</script>')
    target.write_text(page.replace('</body>', '\n'.join(blocks+scripts)+'\n</body>'))
    print(f'{target} ({target.stat().st_size / 1024**2:.1f} MiB)')

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('out',type=Path)
    export(parser.parse_args().out)
