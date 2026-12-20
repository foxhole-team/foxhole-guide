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
guard_keys.update({k:k for k in ('settings_hide_hints','cli_common_on','cli_common_off')})
guard_keys.update(homeNetwork='router_home_devices_sheet',routerDock='guard_router_dock_title',i2pStart='qs_i2p_start')
guard_keys.update(zapretName='widget_bypass_name',zapretOff='widget_bypass_off',zapretSettings='widget_bypass_settings')
quick_keys = ('zapret_start','zapret_stop','zapret_waiting','zapret_ip_warning','zapret_connected')
guard_keys.update({k:k for k in quick_keys})
guard_keys.update(dbTitle='cli_foxdb_title',dbCheck='cli_updates_btn_check',dbAutoOn='cli_foxdb_auto_enabled')
guard_keys.update(webApps='cli_extras_webapps',proxyServer='cli_extras_proxy_server',manageRouter='guard_router_settings_title')
direct_keys = ('scope','unavailable','wait','domain','beta','review','consent','manual','header','sni','sni_start','sni_end','hide','stop','apply','help','extras')
guard_keys.update({'direct_'+k:'direct_'+k for k in direct_keys})
router_dpi_keys = ('missing','low_memory','ml_missing','read_only','ready','mode','ask','auto','auto_note','ask_note',
                   'proposal','parameters')
guard_keys.update({'router_dpi_'+k:'router_dpi_'+k for k in router_dpi_keys})
site_keys = tuple('zapret_'+k for k in (
 'choose','home_label','create_title','name','website','create','remove','one_word','invalid','duplicate',
 'delete','cancel','starting','updating','connected','paused','profile_help','supported','unsupported','skip',
))
site_options = ('site_parallel_checks','site_check_timeout','site_check_seconds','site_address_priority',
                'site_order_auto','site_ipv4_first','site_ipv6_first','site_address_hint','site_retry_preset','site_retry_ai',
                'site_media','site_media_note','site_http3','site_h3_note','site_h3_seen','about_zapret_scope')
guard_keys.update({key:key for key in (*site_options,*site_keys,'router_connect','router_disconnect','ai_beta_badge','preset_updated',
    'router_dpi_refresh','dpix_address','dpix_enable','dpix_settings','dpix_count','dpix_period',
    'zapret_checked','preset_site_unverified')})
vpn_keys.update({key:key for key in ('traffic_auto_clear','traffic_disable','traffic_disabled',
    'dpix_profiles','dpix_include','dpix_vpn')})
cache_keys = tuple('ml_'+part for part in (
 'ai_title','ai_scope','show_home','cache_title','cache_hint','cache_state','cache_clear','cache_cleared','cache_error',
 'session','week','month','clear_confirm','size_kb','size_mb',
))
adaptive_keys = tuple(el.get('name') for el in ElementTree.parse(gr/'values/adaptive_ai.xml').getroot().findall('string'))
firewall_keys = tuple(el.get('name') for el in ElementTree.parse(gr/'values/firewall_statistics.xml').getroot().findall('string'))
dns_stats_keys = tuple(el.get('name') for el in ElementTree.parse(gr/'values/dns_statistics.xml').getroot().findall('string'))
def adaptive_areas(root):
 folder=root/'app/src/main/kotlin/com/foxhole/antidpi'
 model=(folder/'AdaptiveStats.kt').read_text()
 settings=(folder/'AdaptiveSettings.kt').read_text()
 ids=re.search(r'enum class AiArea\s*\{([^;]+);',model).group(1)
 names=dict(re.findall(r'AiArea\.(\w+) -> R.string\.(adapt_\w+)',settings))
 def flags(field):
  expression=re.search(r'val '+field+r': Boolean get\(\) = (.+)',model).group(1)
  return set(re.findall(r'this == (\w+)',expression))
 sessions=flags('tracksSessions')
 defaults=flags('selectedByDefault')
 areas=[]
 for item in ids.split(','):
  area=item.strip()
  icon='profiles' if area in ('PROFILE','BACKUP') else 'link' if area in ('DNS','UPDATE','SUBSCRIPTION') else 'stats' if area=='SERVER' else 'globe'
  areas.append(dict(id=area,label=names[area],icon=icon,sessions=area in sessions,selected=area in defaults))
 return areas
ai_areas=adaptive_areas(arg.guard)
if ai_areas!=adaptive_areas(arg.vpn) or len(ai_areas)!=8:
 raise ValueError('Guard/VPN learning settings differ')
router_source_keys = tuple('router_sources_'+part for part in (
 'title','package','db','help','confirm','reset','review','apply','back','close','invalid'))
guard_keys.update({key:key for key in ('control_save',*cache_keys,*adaptive_keys,*router_source_keys,
    'cli_updates_sources_title','cli_updates_sources_change','cli_updates_sources_official',
    'cli_updates_sources_reset','cli_updates_sources_note','cli_updates_app_failed_blocked',
    'cli_updates_check','cli_updates_auto','cli_updates_app','cli_prof_config_save_action',
    'cli_common_no_cancel','router_package_update_screen','router_about_title')})
vpn_keys.update({'vpn_sources_'+k:'vpn_sources_'+k for k in (
    'title','apk','database','save','reset','cancel','help','apk_help','invalid','review','confirm')})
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
    'cli_dock_stats','cli_stats_set_show_in_dock','cli_stats_key_range','cli_stats_overview_title',
    'cli_stats_firewall_title',*firewall_keys,
    'cli_stats_dns_title','cli_stats_key_dns_blocked','cli_stats_key_dns_allowed',*dns_stats_keys,
    'cli_stats_clear_all','cli_stats_settings_title','cli_stats_retention_short_note','stats_retained','stats_empty',
    'stats_day','stats_week','stats_month','stats_all','stats_delete','stats_confirm_delete','stats_removed',
    'stats_retention','stats_session','stats_forever','stats_custom','stats_days_range','stats_session_confirm',
    'stats_hourly','stats_daily','stats_device_heading','stats_total','stats_elapsed','stats_last',
    'stats_observed_note','stats_routes','stats_routes_note','stats_legend','stats_previous','stats_next',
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
    'vpn_settings','vpn_traffic_title','vpn_traffic_received','vpn_traffic_sent','vpn_traffic_total',
    'vpn_traffic_header','vpn_traffic_day','vpn_traffic_week','vpn_traffic_month','vpn_traffic_all',
    'vpn_traffic_delete','vpn_traffic_delete_title','vpn_traffic_delete_note','vpn_traffic_retention',
    'vpn_traffic_session','vpn_traffic_forever','vpn_traffic_custom','vpn_traffic_days','vpn_traffic_empty',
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
 fw=strings(gr/folder)
 if not all(fw.get(key) for key in (*firewall_keys,'cli_stats_firewall_title')):
  raise ValueError(f'Incomplete Guard firewall labels in {folder}')
 if not all(fw.get(key) for key in (*dns_stats_keys,'cli_stats_dns_title','cli_stats_key_dns_blocked','cli_stats_key_dns_allowed')):
  raise ValueError(f'Incomplete Guard DNS labels in {folder}')
 for res in (gr,vr):
  ids={el.get('name') for el in ElementTree.parse(res/folder/'adaptive_ai.xml').getroot().findall('string')}
  if ids!=set(adaptive_keys):raise ValueError(f'Incomplete AI labels in {res}/{folder}')
 for key in ('widget_bypass_name','widget_bypass_off','widget_bypass_settings',*quick_keys,*site_options,*site_keys,'control_save',*cache_keys,*adaptive_keys,*router_source_keys,
             *('direct_'+k for k in direct_keys),*('router_dpi_'+k for k in router_dpi_keys)):
  if g[key]!=v[key]: raise ValueError(f'Guard/VPN label mismatch for {code}/{key}')
 if g['widget_bypass_name']!='ANTI DPI' or g['zapret_choose']!='ANTI DPI':
  raise ValueError(f'Expected the ANTI DPI label in {code}')
 w=json.loads((wr/(('zh' if code=='zh-CN' else code)+'.json')).read_text())
 langs[code]={k:r[v] for keys,r in [(guard_keys,g),(vpn_keys,v),(web_keys,w),(phases,v)] for k,v in keys.items()}
 langs[code].update(testVPN='FoxHole VPN')
ns='{http://schemas.android.com/apk/res/android}'
icons={}
for name in ['heart','heart_broken','ai_brain','globe','clock','site_week','site_month','apps','chevron_down','chevron_right','cpu','download','link','player_play','plus','power','profiles','refresh','router','guard_router','settings','world_www','check','info','theme','edit','help','trash','ai_chip','ai_cache','ai_next','stats','cellular','add','import','update','fire','dns']:
 if name=='cellular': resource=vr/'drawable/router_cellular_antenna.xml'
 elif name=='guard_router': resource=gr/'drawable/lin_router.xml'
 else: resource=(gr if name in ('stats','add','import','update','fire','dns') else vr)/'drawable'/('lin_'+name+'.xml')
 art=ElementTree.parse(resource).getroot();paths=[]
 for part in art.findall('path'):
  fill='none' if part.get(ns+'fillColor','#00000000') in ['#00000000','@android:color/transparent'] else 'currentColor'
  stroke=(' stroke="currentColor" stroke-width="'+part.get(ns+'strokeWidth','1.7')+'" stroke-linecap="round" stroke-linejoin="round"') if part.get(ns+'strokeColor') else ''
  paths.append('<path d="'+part.get(ns+'pathData')+'" fill="'+fill+'"'+(stroke or ' stroke="none"')+'/>')
 icons[name]=''.join(paths)
# Guard uses a pixel grid. VPN uses its own line icons.
guard_icons={}
for file in sorted((gr/'drawable').glob('lin_*.xml')):
 name=file.stem.removeprefix('lin_')
 if name in ('heart','heart_broken','anti_dpi'):continue
 root=ElementTree.parse(file).getroot()
 assert root.get(ns+'viewportWidth')=='24' and root.get(ns+'viewportHeight')=='24'
 shape=root.find('path').get(ns+'pathData')
 assert re.fullmatch(r'[MhZv0-9. -]+',shape),name
 guard_icons[name]=shape
for alias,name in {'plus':'add','phone':'device','guard_router':'router','chevron_down':'arrow_down','chevron_right':'arrow_right','download':'import','cpu':'ai_chip','theme':'typography','world_www':'webapps','computer':'device'}.items():
 guard_icons[alias]=guard_icons[name]
def site_entries(root):
 source=(root/'app/src/main/kotlin/com/foxhole/antidpi/SitePresets.kt').read_text()
 return re.findall(r'SitePreset\("[a-z0-9]+", "([^"]+)", "([a-z0-9.-]+)", R.drawable.(zapret_[a-z]+)\)',source)
catalog=site_entries(arg.guard)
if len(catalog)!=7 or catalog!=site_entries(arg.vpn): raise ValueError('Preset definitions differ')
sites=[]
for name,domain,icon in catalog:
 resource=gr/'drawable'/(icon+'.xml')
 if resource.read_bytes()!=(vr/'drawable'/resource.name).read_bytes(): raise ValueError('Preset artwork differs')
 path=ElementTree.parse(resource).getroot().find('path').get(ns+'pathData')
 icons[icon]='<path fill="currentColor" stroke="none" d="'+path+'"/>'
 sites.append(dict(name=name,domain=domain,icon=icon))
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
stellar=(arg.vpn/'app/src/main/assets/sky/bsc5p.csv').read_text(encoding='ascii').splitlines()
if len(stellar)!=1985 or stellar[0]!='hr,ra_rad,dec_rad,vmag':
 raise ValueError('Unexpected native bright-star catalogue')
cx,sx=math.cos(math.radians(79)),math.sin(math.radians(79))
cp,sp=math.cos(math.radians(21)),math.sin(math.radians(21))
co,so=math.cos(math.radians(23.43928)),math.sin(math.radians(23.43928))
stars=[]
previous_hr=0
for row in stellar[1:]:
 hr,ra,dec,mag=row.split(',')
 hr=int(hr)
 # VpnStarfield rounds to Android Float before projecting in double precision.
 ra,dec,mag=struct.unpack('>fff',struct.pack('>fff',float(ra),float(dec),float(mag)))
 if not previous_hr<hr or not (0<=ra<=math.tau and abs(dec)<=math.pi/2 and math.isfinite(mag)):
  raise ValueError('Unexpected native star data')
 previous_hr=hr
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
android_defaults={'days':30,'media':True,'http3':False}
data={'androidDefaults':android_defaults,'aiAreas':ai_areas,'strings':langs,'icons':icons,'guardIcons':guard_icons,'sites':sites,'map':' '.join(rings),'sphere':chunks,'hardware':hardware,'globeColors':colors,'stars':stars}
(out/'screen-data.js').write_text('// Display strings and artwork from FoxHole VPN, Guard, and the OpenWrt package.\n// Map geometry: Natural Earth, public domain. Line icons: Tabler, MIT.\n// Sky positions and magnitudes: Yale Bright Star Catalogue, 5th Revised Edition (NASA HEASARC), via FoxHole VPN.\nwindow.FH_APP_SCREEN_DATA = '+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n')
for filename in ['Tabler-MIT.txt','NaturalEarth-PUBLIC-DOMAIN.txt']:shutil.copyfile(arg.vpn/'app/src/main/assets/licenses'/filename,out/filename)
shutil.copyfile(vr/'drawable-nodpi/fox_mark_material_base.webp',out/'fox-brand.webp')
