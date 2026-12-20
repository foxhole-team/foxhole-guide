from pathlib import Path
import re,json,base64,mimetypes,shutil
import argparse
parser=argparse.ArgumentParser(description='Build the local-only FoxHole OpenWrt Guide demo packet')
parser.add_argument('--openwrt',required=True,type=Path)
parser.add_argument('--output',required=True,type=Path)
parser.add_argument('--qr-svg',type=Path,default=Path(__file__).with_name('panel-demo-qr.svg'))
args=parser.parse_args()
repo=args.openwrt
out=args.output
out.mkdir(parents=True,exist_ok=True)
root=repo/'package/foxhole-openwrt-client/htdocs/luci-static/resources/foxhole'
def data_uri(p):
 typ=mimetypes.guess_type(p)[0] or 'application/octet-stream'
 return f'data:{typ};base64,'+base64.b64encode(p.read_bytes()).decode('ascii')
def emb(m):
 name=m.group(1).split('?')[0]
 return data_uri(root/'assets'/name)
css='\n'.join((root/x).read_text() for x in ['loading.css','app.css','palettes.css'])
css=re.sub(r'\./assets/([^"\'\)\s]+)',emb,css)
shell=(root/'shell.html').read_text().split('<body>',1)[1].split('</body>',1)[0]
shell=re.sub(r'<script\b[^>]*>.*?</script>','',shell,flags=re.S)
shell=re.sub(r'\./assets/([^"\'\)\s]+)',emb,shell)
# A demo session has no system administration destination or backup transport.
shell, removed_admin_links = re.subn(r'<a\b[^>]*href="/cgi-bin/luci/"[^>]*>.*?</a>', '', shell, flags=re.S)
if removed_admin_links != 2: raise ValueError('Expected the PIN and dashboard LuCI links')
shell=shell.replace('data-backup-entry disabled aria-busy="true"','data-backup-entry')
for action in ('backup-save','backup-choose'):
 button=f'data-action="{action}"'
 if shell.count(button) != 1: raise ValueError('Expected one backup control: '+action)
 shell=shell.replace(button,button+' disabled aria-disabled="true"')
shell=re.sub(r'<input\b[^>]*\bdata-backup-file\b[^>]*>','',shell)
shell=re.sub(r'<button\b[^>]*data-action="backup-status"[^>]*>.*?</button>','',shell,flags=re.S)
shell=re.sub(r'<p\b[^>]*\bdata-backup-status\b[^>]*>.*?</p>','',shell,flags=re.S)
shell=re.sub(r'href="(https?://[^"]+)"',r'href="#demo-source" data-demo-reference="source"',shell)
flags={p.stem:data_uri(p) for p in sorted((root/'assets/flags').glob('*.svg'))}
loc={p.stem:json.loads(p.read_bytes()) for p in sorted((root/'locales').glob('*.json'))}
for lang,dictionary in loc.items():
 title=dictionary.get('antidpi.title','')
 if title!='ANTI DPI' or not all(dictionary.get(k) for k in ('antidpi.extras','addons.module','addons.enable','addons.ai')):
  raise ValueError(f'Check the add-on cards in {lang}')
 if any(re.search(r'zapret[\s-]*2|запрет[\s-]*2|nfqws|github\.com/bol-van/',value,re.I) for value in dictionary.values()):
  raise ValueError(f'Unexpected ANTI DPI implementation label in {lang}')
# Keep the Guide's approved Russian punctuation when refreshing the upstream panel dictionary.
for key in ('help.rules_direct','help.rules_order','help.vpn_measurement','help.access_client_port'):
 loc['ru'][key] = loc['ru'][key].replace(' — ', ' - ')
asset={'body':shell,'style':css,'locales':loc,'flags':flags,'qr':args.qr_svg.read_text().strip()}
modules=['frontend-model','charts','ui-controller','palette-picker','help-content','pairing-panel','logs-panel','engine-panel','update-panel','antidpi-panel','app']
js=['// FoxHole OpenWrt panel UI, GPL-3.0-or-later. Standalone local demo, without an RPC transport.','window.FH_PANEL_PACK='+json.dumps(asset,ensure_ascii=False,separators=(',',':'))+';','window.FH_PANEL_RUN=function(DEMO, makeBridge) {','"use strict";','const modules=Object.create(null);']
for module in modules:
 src=(root/(module+'.js')).read_text()
 if module=='frontend-model':
  src=src.replace('`./assets/flags/${String(code).toLowerCase()}.svg`', "DEMO.flags[String(code).toLowerCase()] || DEMO.flags.gb")
 if module=='app':
  src=re.sub(r"^import \{ BackupPanel \} from [^;]+;\s*$",'',src,flags=re.M)
  a=src.index('const backupPanel = new BackupPanel(');b=src.index('\n});',a)+len('\n});')
  src=src[:a]+src[b:]
  a=src.index("    const entry = $('[data-backup-entry]');");b=src.index("  if (view.name === 'addons')",a)
  src=src[:a]+"  }\n"+src[b:]
  src=src.replace("  backupPanel.close();\n",'')
  src=src.replace("      if (!backupPanel.supported) { toast(t('error.backup_unavailable'), 'error'); break; }\n",'')
  a=src.index("    case 'backup-save':");b=src.index("    case 'open-help':",a)
  src=src[:a]+src[b:]
  a=src.index("  if (input.matches('[data-backup-file]'))");b=src.index("  if (input.matches('[data-client-lan]'))",a)
  src=src[:a]+src[b:]
  a=src.index('const storage = {');b=src.index('const supportedLanguages',a)
  src=src[:a]+"const storage = DEMO.storage;\n"+src[b:]
  a=src.index('    await Promise.all(supportedLanguages.map');b=src.index("    $('#pin-input').disabled",a)
  src=src[:a]+'    Object.assign(dictionary, DEMO.locales);\n'+src[b:]
  src=src.replace("else window.top.location.assign('/cgi-bin/luci/admin/services/foxhole/pin');","else await openView('pin-change');")
  src=src.replace("confirmPlan: message => window.confirm(message)","confirmPlan: message => DEMO.confirm(message)")
  a=src.index('    if (navigator.clipboard?.writeText)');b=src.index("    toast(",a)
  src=src[:a]+"""    await DEMO.showConfig(config);
"""+src[b:].replace("    toast(t('client.copied'));", "",1)
  # With no real endpoint the server form starts with a reserved, non-routable example.
  src=src.replace("case 'add-server': await openView('server-config'); break;", """case 'add-server': await openView('server-config'); { const field=$('[data-server-config]'); if(field && !field.value){field.value=DEMO.exampleURI;field.dispatchEvent(new Event('input',{bubbles:true}));} } break;""")
  src=src.replace("void boot();","""void boot().then(()=>DEMO.startPin());
window.addEventListener('keydown',e=>{
 if(e.key==='Escape' && !e.defaultPrevented && !modal.current && !document.querySelector('dialog[open]') && !document.querySelector('[aria-expanded="true"][aria-haspopup]')) {
   parent.postMessage({kind:'fh-panel-demo-close'},'*');
 }
});""")
 if module=='help-content':
  src=src.replace("link.href = block.href; link.target = '_blank'; link.rel = 'noopener noreferrer';","link.href = '#demo-source'; link.dataset.demoReference = 'source';")
 if module=='update-panel':
  src=src.replace("this.confirmPlan?.(lines.join('\\n')) !== true", "await this.confirmPlan?.(lines.join('\\n')) !== true")
  # The original confirm is synchronous; the demo uses a local accessible dialog.
 def importline(m):
  members=re.sub(r'\s+',' ',m.group(1)).strip()
  members=re.sub(r'(\w+) as (\w+)',r'\1:\2',members)
  return 'const {'+members+'}=modules['+json.dumps(m.group(2))+'];'
 src=re.sub(r"import\s*\{(.*?)\}\s*from\s*'\./([\w-]+)\.js(?:\?[^']*)?';",importline,src,flags=re.S)
 exports=re.findall(r'export (?:async )?(?:function|const|class|let)\s+(\w+)',src)
 src=re.sub(r'\bexport (?=(?:async )?(?:function|const|class|let)\b)','',src)
 if module=='app':
  js+=['modules.bridge=makeBridge(DEMO,modules["frontend-model"].defaultSettings,modules["update-panel"].validUpdateBase);']
 js+=['modules['+json.dumps(module)+']=(()=>{',src,'return {'+','.join(exports)+'};})();']
js+=['};']
runtime='\n'.join(js[2:])
for unsafe in ('fetch(', 'new XMLHttpRequest', 'new WebSocket', '/cgi-bin/', 'window.top.location', 'import.meta.url', 'navigator.sendBeacon', 'backupPanel.', 'new BackupPanel', 'data-backup-file', "case 'backup-save'", "case 'backup-choose'"):
 if unsafe in runtime:raise SystemExit('Unexpected live transport or navigation in offline panel: '+unsafe)
text='\n'.join(js)+'\n';(out/'panel-pack.js').write_text(text)
shutil.copyfile(repo/'LICENSE',out/'OPENWRT-LICENSE.txt')
notices=['FlagIcons-MIT.txt','TablerIcons-MIT.txt','JetBrainsMono-OFL.txt','Tiny5-OFL.txt']
(out/'ASSET-NOTICES.txt').write_text('\n\n'.join(name+'\n\n'+(repo/'LICENSES'/name).read_text() for name in notices))
print('Panel package',len(text),'characters,',len(flags),'flags and',len(loc),'languages')
