// README-only presentations of Guard and VPN. The Guide's ordinary phone previews are unchanged.
(() => {
  'use strict';
  const extraIcons = {"globe": "<path d=\"M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\" stroke=\"currentColor\"/><path d=\"M3.6 9h16.8\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\" stroke=\"currentColor\"/><path d=\"M3.6 15h16.8\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\" stroke=\"currentColor\"/><path d=\"M11.5 3a17 17 0 0 0 0 18\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\" stroke=\"currentColor\"/><path d=\"M12.5 3a17 17 0 0 1 0 18\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\" stroke=\"currentColor\"/>", "shield": "<path d=\"M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\" stroke=\"currentColor\"/>", "lock": "<path d=\"M5 13a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v6a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-6\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\" stroke=\"currentColor\"/><path d=\"M11 16a1 1 0 1 0 2 0a1 1 0 0 0 -2 0\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\" stroke=\"currentColor\"/><path d=\"M8 11v-4a4 4 0 1 1 8 0v4\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\" stroke=\"currentColor\"/>", "dns": "<path d=\"M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3v-2\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\" stroke=\"currentColor\"/><path d=\"M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\" stroke=\"currentColor\"/><path d=\"M7 8l0 .01\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\" stroke=\"currentColor\"/><path d=\"M7 16l0 .01\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\" stroke=\"currentColor\"/><path d=\"M11 8h6\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\" stroke=\"currentColor\"/><path d=\"M11 16h6\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\" stroke=\"currentColor\"/>", "journal": "<path d=\"M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-11a1 1 0 0 1 -1 -1v-14a1 1 0 0 1 1 -1m3 0v18\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\" stroke=\"currentColor\"/><path d=\"M13 8l2 0\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\" stroke=\"currentColor\"/><path d=\"M13 12l2 0\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\" stroke=\"currentColor\"/>", "star": "<path d=\"M12 17.75l-6.172 3.245l1.179 -6.873l-5 -4.867l6.9 -1l3.086 -6.253l3.086 6.253l6.9 1l-5 4.867l1.179 6.873l-6.158 -3.245\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\" stroke=\"currentColor\"/>", "map": "<path d=\"M12 18.5l-3 -1.5l-6 3v-13l6 -3l6 3l6 -3v7.5\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\" stroke=\"currentColor\"/><path d=\"M9 4v13\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\" stroke=\"currentColor\"/><path d=\"M15 7v5.5\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\" stroke=\"currentColor\"/><path d=\"M21.121 20.121a3 3 0 1 0 -4.242 0c.418 .419 1.125 1.045 2.121 1.879c1.051 -.89 1.759 -1.516 2.121 -1.879\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\" stroke=\"currentColor\"/><path d=\"M19 18v.01\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\" stroke=\"currentColor\"/>", "home": "<path d=\"M5 12l-2 0l9 -9l9 9l-2 0\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\" stroke=\"currentColor\"/><path d=\"M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-7\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\" stroke=\"currentColor\"/><path d=\"M9 21v-6a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v6\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\" fill=\"none\" stroke=\"currentColor\"/>"};
  const escape = s => String(s).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const base = {
    'guard-scenarios':'guard-main', 'guard-activity':'guard-main', 'guard-settings':'guard-main',
    'vpn-scenarios':'vpn-main', 'vpn-settings':'vpn-main', 'vpn-router-paired':'vpn-main'
  };

  function icon(key) {
    const markup=extraIcons[key] || window.FH_APP_SCREEN_DATA.icons[key];
    if (!markup) throw Error('Missing README icon: '+key);
    return '<svg class="fs-icon" aria-hidden="true" viewBox="0 0 24 24">'+markup+'</svg>';
  }
  function label(text){return '<span class="rm-label">'+escape(text)+'</span>';}
  function pill(text){return '<span class="rm-picker">'+label(text)+icon('chevron_down')+'</span>';}
  function row(key,text,end='',style=''){
    return '<div class="rm-row'+(style?' '+style:'')+'">'+(key?icon(key):'')+label(text)+end+'</div>';
  }
  function moduleEntry(s){return row('',s.zapretName,'<b>'+escape(s.zapretSettings)+'</b>','rm-zapret');}
  function heading(key,title,actions=''){
    return '<header class="rm-heading">'+icon(key)+'<span>'+escape(title)+'</span>'+actions+'</header>';
  }
  function framed(key,title,body){
    return '<section class="rm-panel"><div class="rm-section-title">'+icon(key)+label(title)+'</div>'+body+'</section>';
  }
  function action(text){return '<div class="rm-action">'+icon('plus')+label(text)+'</div>';}
  function routeItem(app,lane){return row('apps',app,'<b>'+escape(lane)+'</b>'+icon('chevron_right'));}
  function guardScenarios(s) {
    return heading('apps',s.scenarios)+
      framed('globe',s.cli_route_apps_traffic_title,
        row('shield',s.cli_route_vpn_conn,pill(s.cli_route_vpn_selected))+
        row('apps',s.cli_route_split_kind,pill(s.cli_route_split_include))+
        row('globe',s.cli_route_tor_conn,pill(s.cli_route_tor_apps))+
        row('lock',s.cli_route_tor_block_without,'<span class="rm-switch" aria-hidden="true"><i></i></span>'))+
      framed('apps',s.cli_route_apps_title,
        routeItem('Firefox','TOR')+routeItem('Google',s.cli_route_lane_block)+routeItem('Telegram','VPN')+action(s.cli_route_add_apps))+
      framed('world_www',s.cli_route_sites_title,routeItem('example.org','VPN')+action(s.cli_input_domain_add));
  }
  function guardSettings(s){
    const sections=[['globe','cli_cfg_group_network'],['dns','cli_cfg_section_dns'],['lock','cli_cfg_group_security'],
      ['cpu','cli_cfg_group_privacy'],['link','cli_cfg_group_extras'],['settings','cli_cfg_group_app']];
    const links=[['settings','cli_cfg_more_updates'],['journal','cli_cfg_more_journals'],['stats','cli_dock_stats'],
      ['help','cli_cfg_more_help'],['star','cli_cfg_more_about']];
    const link=([key,title])=>row(key,s[title],icon('chevron_right'));
    const extras=link(['world_www','webApps'])+link(['globe','proxyServer'])+
      moduleEntry(s)+row('ai_chip',s.ml_ai_title,icon('settings')+
        '<span class="rm-switch rm-switch-off" aria-hidden="true"><i></i></span>','rm-ai')+
      link(['guard_router','manageRouter'])+
      '<div class="rm-catalog-open">'+icon('add')+label(s.addon_catalog_add)+'</div>';
    return heading('settings',s.settings)+sections.map(x=>'<section class="rm-panel rm-settings">'+
      (x[1]==='cli_cfg_group_extras'?row(x[0],s[x[1]],icon('chevron_down'))+'<div class="rm-extras">'+extras+'</div>':link(x))+'</section>').join('')+
      '<section class="rm-panel rm-settings">'+links.map(link).join('')+'</section>';
  }
  function guardActivity(s,lang){
    const geography=new Intl.DisplayNames([lang],{type:'region'});
    const countries=[['NL','324 KiB','4'],['NO','96 KiB','2'],['DE','48 KiB','2'],['US','32 KiB','1'],['GB','21 KiB','1']];
    const location=new Intl.NumberFormat(lang);
    const rows=countries.map(([region,traffic,count])=>'<tr><td><i class="fs-flag rm-country-'+region.toLowerCase()+'" aria-hidden="true"></i> <bdi>'+region+'</bdi> · '+escape(geography.of(region))+
      '</td><td><bdi>'+traffic+'</bdi></td><td>'+location.format(+count)+'</td></tr>').join('');
    const map='<div class="fs-map rm-atlas"><svg viewBox="0 0 360 146" preserveAspectRatio="none"><path d="'+
      window.FH_APP_SCREEN_DATA.map+'"/><circle cx="185" cy="34" r="1.8"/></svg></div>';
    const node=(ico,name)=>'<span class="rm-route-node">'+icon(ico)+'<bdi>'+escape(name)+'</bdi></span>';
    const route='<div class="rm-trace">'+node('home','NL')+'<i></i>'+node('shield','VPN')+'<i></i>'+node('globe','NO')+'</div>';
    const controls='<div class="rm-toolset">'+icon('settings')+'</div>';
    const overview='<section class="rm-panel rm-map-overview"><div class="rm-section-title">'+icon('map')+label(s.cli_map_title)+'</div>'+map+
      '<div class="rm-section-title">'+icon('link')+label(s.cli_cfg_home_additional_info_route)+'</div>'+route+'</section>';
    return heading('map',s.guard_map_active_connections,controls)+overview+framed('globe',s.guard_map_connection_countries,
        '<table><thead><tr>'+[s.cli_map_column_country,s.cli_map_column_traffic,s.cli_map_column_connections].map(x=>'<th>'+escape(x)+'</th>').join('')+
        '</tr></thead><tbody>'+rows+'</tbody></table>');
  }
  function vpnSettings(s){
    const settings=[['theme','vpn_appearance'],['refresh','vpn_background_updates'],['download','vpn_app_update_title'],
      ['cellular','vpn_traffic_title'],['journal','vpn_app_journal_title']];
    const link=([k,t])=>row(k,s[t],icon('chevron_right'));
    return heading('settings',s.vpn_settings)+settings.map(link).join('')+
      '<div class="rm-section-title">'+escape(s.direct_extras)+'</div>'+
      moduleEntry(s)+link(['ai_chip','ml_ai_title'])+
      link(['help','vpn_help'])+link(['info','vpn_about']);
  }
  function vpnScenarios(s){
    const tools='<div class="rm-toolset rm-routing-tools"><i class="rm-header-key">'+icon('help')+'</i><span class="rm-routing-toggle"><i>'+icon('apps')+'</i></span><i class="rm-header-key">'+icon('settings')+'</i></div>';
    return heading('apps',s.vpn_scenarios,tools)+
      '<section class="rm-vpn-group">'+row('apps',s.vpn_routing_mode,pill(s.vpn_scenario_selected_apps))+'</section>'+
      '<div class="rm-section-title">'+icon('apps')+label(s.vpn_app_rules)+'</div>'+
      '<section class="rm-vpn-group">'+row('apps','Brave',pill(s.vpn_app_route_direct))+row('apps','Firefox',pill(s.vpn_app_route_vpn))+
      row('apps','Google',pill(s.vpn_app_route_block))+'</section>'+action(s.vpn_add_application);
  }

  // Reuse the actual localized router card tree and model bundled with the paired Guard preview.
  function pairedVpn(s) {
    const donor=document.createElement('fh-app-screen');
    donor.setAttribute('variant','guard-router');
    document.body.append(donor);
    try {
      const tree=donor.querySelector('.fs-router-page').cloneNode(true);
      tree.querySelector('.fs-dock')?.remove();
      const model=tree.querySelector('fh-router-model');
      model.replaceChildren();
      return tree.innerHTML;
    } finally { donor.remove(); }
  }

  function decorate(view,variant,lang) {
    if (!base[variant]) return;
    const s=window.FH_APP_SCREEN_DATA.strings[lang], phone=view.querySelector('.fs-phone');
    if (!s||!phone) throw Error('README component base was not initialized');
    const makers={'guard-scenarios':guardScenarios,'guard-activity':guardActivity,'guard-settings':guardSettings,
      'vpn-settings':vpnSettings,'vpn-scenarios':vpnScenarios,'vpn-router-paired':pairedVpn};
    view.dataset.readme=variant;
    const region=document.createElement('div');
    region.innerHTML=makers[variant](s,lang);
    if (variant.startsWith('guard-')){
      const nav=phone.querySelector('.fs-dock');
      const section=variant==='guard-scenarios'?1:variant==='guard-settings'?3:-1;
      [...nav.children].forEach((el,i)=>el.classList.toggle('fs-dock-current',i===section));
      if(variant==='guard-activity'){
        const active=document.createElement('span');active.className='fs-dock-current';
        active.innerHTML='<i>'+icon('map')+'</i><small>'+escape(s.guard_map_active_connections)+'</small>';
        nav.lastElementChild.before(active);
      }
      region.className='rm-guard-body'; phone.replaceChildren(region,nav);
    }else{
      region.className='rm-vpn-sheet';
      const curtain=document.createElement('div');curtain.className='fs-backdrop';
      phone.append(curtain,region);
    }
  }
  window.FH_README_SCREEN = {base,decorate};
})();

