"""Generate Guide preview labels/geometry from the Android and OpenWrt source trees."""
import argparse
import json
import math
import struct
import re
import shutil
from pathlib import Path
from xml.etree import ElementTree

parser=argparse.ArgumentParser()
for component in ('guard','vpn','openwrt','output'):parser.add_argument('--'+component,required=True,type=Path)
arg=parser.parse_args()
vr=arg.vpn/'app/src/main/res'
gr=arg.guard/'app/src/main/res'
wr=arg.openwrt/'package/foxhole-openwrt-client/htdocs/luci-static/resources/foxhole/locales'
out=arg.output
out.mkdir(parents=True,exist_ok=True)
def strings(folder):
 result={}
 for path in sorted(folder.glob('*.xml')):
  for el in ElementTree.parse(path).getroot().findall('string'):
   result[el.get('name')]=''.join(el.itertext()).replace("\\'","'").replace('\\u0020',' ').replace('\\n',' ')
 return result
guard_keys={'noTraffic':'cli_home_status_none','home':'cli_dock_home','profiles':'cli_dock_profiles','scenarios':'cli_dock_apps','settings':'cli_dock_settings','start':'connect'}
vpn_keys={'powerStart':'vpn_start','powerStop':'vpn_stop','idle':'vpn_status_idle','scenario':'vpn_scenario_status_whole','profile':'router_status_profile','direct':'router_status_location','management':'router_review_router_vpn','clients':'router_review_vpn_clients','disconnect':'router_review_disconnect','connected':'router_status_connected','saved':'router_saved_connections'}
web_keys={'routerStatus':'dashboard.status','day':'period.day','wanChart':'chart.wan_latency','vpnChart':'chart.vpn_latency','servers':'servers.title','peers':'clients.title','rx':'server.received','tx':'server.sent','latency':'server.average_latency','ping':'server.ping','protocol':'server.protocol','up':'server.connected','stopped':'server.stopped','inactive':'client.inactive'}
guard_keys.update(homeNetwork='router_home_devices_sheet',routerDock='guard_router_dock_title',i2pStart='qs_i2p_start')
vpn_keys.update(findIntro='router_find_intro',guideLink='router_find_instruction_link',supported='router_supported_software_hardware',
                ramNote='router_find_ram_note',findRouter='router_review_find_router')
guard_keys.update({k:k for k in (
    'cli_route_apps_traffic_title',
    'cli_route_vpn_conn',
    'cli_route_vpn_selected',
    'cli_route_split_kind',
    'cli_route_split_include',
    'cli_route_tor_conn',
    'cli_route_tor_apps',
    'cli_route_tor_block_without',
    'cli_route_apps_title',
    'cli_route_add_apps',
    'cli_route_sites_title',
    'cli_input_domain_add',
    'cli_route_lane_exclude',
    'cli_route_lane_block',
    'guard_map_active_connections',
    'cli_map_title',
    'cli_cfg_home_additional_info_route',
    'guard_map_connection_countries',
    'cli_map_column_country',
    'cli_map_column_traffic',
    'cli_map_column_connections',
    'cli_cfg_group_network',
    'cli_cfg_section_dns',
    'cli_cfg_group_security',
    'cli_cfg_group_privacy',
    'cli_cfg_group_extras',
    'cli_cfg_group_app',
    'cli_cfg_more_updates',
    'cli_cfg_more_journals',
    'cli_dock_stats',
    'cli_cfg_more_help',
    'cli_cfg_more_about',
 )})
vpn_keys.update({k:k for k in (
    'vpn_scenarios',
    'vpn_routing_mode',
    'vpn_scenario_selected_apps',
    'vpn_scenario_whole_device',
    'vpn_app_rules',
    'vpn_app_route_direct',
    'vpn_app_route_vpn',
    'vpn_app_route_block',
    'vpn_add_application',
    'vpn_settings',
    'vpn_appearance',
    'vpn_background_updates',
    'vpn_app_update_title',
    'vpn_app_journal_title',
    'vpn_help',
    'vpn_about',
 )})
phases={'connecting':'vpn_status_connecting','checking':'vpn_status_validating','on':'vpn_status_connected'}
langs={}
for code in ['en','ru','de','fr','es','ar','ja','zh-CN']:
 folder='values' if code=='en' else 'values-'+('zh-rCN' if code=='zh-CN' else code)
 g=strings(gr/'values')|strings(gr/folder);v=strings(vr/'values')|strings(vr/folder)
 w=json.loads((wr/(('zh' if code=='zh-CN' else code)+'.json')).read_text())
 langs[code]={k:r[v] for keys,r in [(guard_keys,g),(vpn_keys,v),(web_keys,w),(phases,v)] for k,v in keys.items()}
 langs[code].update(testVPN='FoxHole VPN')
ns='{http://schemas.android.com/apk/res/android}'
icons={}
for name in ['apps','chevron_down','chevron_right','cpu','download','link','player_play','plus','power','profiles','refresh','router','guard_router','settings','world_www','check','info','theme','edit','help']:
 resource=gr/'drawable/lin_router.xml' if name=='guard_router' else vr/'drawable'/('lin_'+name+'.xml')
 art=ElementTree.parse(resource).getroot();paths=[]
 for part in art.findall('path'):
  fill='none' if part.get(ns+'fillColor','#00000000') in ['#00000000','@android:color/transparent'] else 'currentColor'
  stroke=(' stroke="currentColor" stroke-width="'+part.get(ns+'strokeWidth','1.7')+'" stroke-linecap="round" stroke-linejoin="round"') if part.get(ns+'strokeColor') else ''
  paths.append('<path d="'+part.get(ns+'pathData')+'" fill="'+fill+'"'+stroke+'/>')
 icons[name]=''.join(paths)
source=(arg.vpn/'app/src/main/kotlin/com/foxhole/vpn/ui/PlanetMeshData.kt').read_text()
chunks={k:''.join(re.findall('"([^"]+)"',s)) for k,s in re.findall(r'private val (vertex|triangle)Chunks = arrayOf\((.*?)\n    \)',source,re.S)}
assert len(chunks)==2
def simplify(pts,epsilon=.38):
 if len(pts)<3:return pts
 a,b=pts[0],pts[-1];dx=b[1]-a[1];dy=b[0]-a[0];length=dx*dx+dy*dy
 largest,index=0,0
 for j,pt in enumerate(pts[1:-1],1):
  t=max(0,min(1,((pt[1]-a[1])*dx+(pt[0]-a[0])*dy)/length)) if length else 0
  dist=(pt[1]-a[1]-t*dx)**2+(pt[0]-a[0]-t*dy)**2
  if dist>largest:largest,index=dist,j
 if largest>epsilon**2:return simplify(pts[:index+1],epsilon)[:-1]+simplify(pts[index:],epsilon)
 return [a,b]
rings=[]
countries=json.loads((arg.guard/'app/src/main/assets/maps/ne_50m_admin_0_countries_preprocessed.json').read_text())['countries']
for country in countries:
 if country['code']=='AQ':continue
 for ring in country['rings']:
  pts=simplify(ring)
  if len(pts)<4 or max(p[1] for p in pts)-min(p[1] for p in pts)>350:continue
  rings.append('M'+' '.join(f'{round(lon+180,1):g},{round(84-lat,1):g}' for lat,lon in pts)+'Z')
boards=(arg.vpn/'app/src/main/kotlin/com/foxhole/vpn/router/RouterSupportedBoard.kt').read_text()
hardware=re.findall(r'^\s*\w+\("[^"]+", "([^"]+)", \d+, \d+, "([^"]+)", RouterStorageMode\.(RAM|FLASH)\)',boards,re.M)
if not hardware:
 raise ValueError('Missing router model catalog')
palette_source=(arg.vpn/'app/src/main/kotlin/com/foxhole/vpn/ui/palette/VpnPaletteCatalog.kt').read_text()
palette_scopes=re.split(r'id = "([^"]+)", label = ',palette_source)[1:]
colors={}
for id_,section in zip(palette_scopes[::2],palette_scopes[1::2]):
 shades=dict(re.findall(r'(globeLandTint|globeDeviceTint|globeServerTint|connected) = Color\(0xFF([A-Fa-f0-9]{6})\)',section))
 if 'globeLandTint' in shades:colors[id_]={k:'#'+v for k,v in shades.items()}
# Project the bundled HR catalogue with VpnStarfield. Keep all stars that could enter the phone viewport.
stellar=(arg.vpn/'app/src/main/assets/sky/bsc5p.bin').read_bytes()
signature,count=struct.unpack_from('>IH',stellar)
if signature!=0x534b5931 or len(stellar)!=6+14*count or count!=1984:
 raise ValueError('Unexpected native bright-star catalogue')
cx,sx=math.cos(math.radians(79)),math.sin(math.radians(79))
cp,sp=math.cos(math.radians(21)),math.sin(math.radians(21))
co,so=math.cos(math.radians(23.43928)),math.sin(math.radians(23.43928))
stars=[]
for hr,ra,dec,mag in struct.iter_unpack('>Hfff',stellar[6:]):
 x=math.cos(dec)*math.cos(ra);y=math.cos(dec)*math.sin(ra);z=math.sin(dec)
 y,z=y*co+z*so,-y*so+z*co
 axis=x*cx+y*sx;depth=axis*cp-z*sp
 if depth<=.2:continue
 px=.53*(x*sx-y*cx)/depth;py=-.49*(z*cp+axis*sp)/depth
 if abs(px)>.85 or abs(py)>1.8:continue
 bits=(hr*-1640531527)&0xffffffff;bits^=bits>>16
 strength=max(0,min(1,(4.5-mag)/5.95))
 peak=(bits&0xffff)*30/65536 if bits>>27<8 else -1
 stars.append([round(px,5),round(py,5),round(strength,4),round(peak,3),round(((bits>>8)&0xffff)/65536,5)])
data={'strings':langs,'icons':icons,'map':' '.join(rings),'sphere':chunks,'hardware':hardware,'globeColors':colors,'stars':stars}
(out/'screen-data.js').write_text('// Display strings and artwork from FoxHole VPN, Guard, and the OpenWrt package.\n// Map geometry: Natural Earth, public domain. Line icons: Tabler, MIT.\n// Sky positions and magnitudes: Yale Bright Star Catalogue, 5th Revised Edition (NASA HEASARC), via FoxHole VPN.\nwindow.FH_APP_SCREEN_DATA = '+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n')
for filename in ['Tabler-MIT.txt','NaturalEarth-PUBLIC-DOMAIN.txt']:shutil.copyfile(arg.vpn/'app/src/main/assets/licenses'/filename,out/filename)
shutil.copyfile(vr/'drawable-nodpi/fox_brand.webp',out/'fox-brand.webp')
