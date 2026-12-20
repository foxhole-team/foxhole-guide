/* Guide-owned demo adapter. Runs wholly in an opaque, network-denied iframe. */
(() => {
  'use strict';
  const words=Object.fromEntries(Object.entries({
    en:['Open demo panel','Demo','Demo PIN','Close','Demo configuration','Cancel','Continue'],
    ru:['Открыть демо-панель','Демо','Демо-PIN','Закрыть','Демонстрационная конфигурация','Отмена','Продолжить'],
    de:['Demo-Panel öffnen','Demo','Demo-PIN','Schließen','Demo-Konfiguration','Abbrechen','Weiter'],
    fr:['Ouvrir le panneau de démonstration','Démo','Code PIN démo','Fermer','Configuration de démonstration','Annuler','Continuer'],
    es:['Abrir el panel de demostración','Demo','PIN de demostración','Cerrar','Configuración de demostración','Cancelar','Continuar'],
    ja:['デモパネルを開く','デモ','デモ用 PIN','閉じる','デモ設定','キャンセル','続行'],
    'zh-CN':['打开演示面板','演示','演示 PIN','关闭','演示配置','取消','继续'],
    ar:['فتح لوحة العرض التجريبي','عرض تجريبي','رمز PIN التجريبي','إغلاق','إعدادات تجريبية','إلغاء','متابعة']
  }).map(([language,[open,name,pin,close,config,cancel,confirm]])=>[language,{open,name,pin,close,config,cancel,confirm}]));
  function makeDemoBridge(D,defaults,validUpdateBase) {
    class PanelError extends Error {constructor(code){super(code);this.code=code;}}
    const clone=v=>JSON.parse(JSON.stringify(v));
    const fail=code=>{throw new PanelError(code);};
    const id=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
    // Digests identify only the Guide fixture and its in-memory engine list.
    const routerId='cf80ecb767f71bb6f0a2b4e49c376ebf511494b9b1fb92bded0d31a3d073493d';
    const catalogId='b4afb89c1834c06107e2b728ebccb6c1dd91739376bcf5ecf317900d77bd080b';
    const clients=[['iPhone','smartphone'],['Android','smartphone'],['Mac','computer']];
    const memAvailableKiB=162000;
    const devices=clients.map(([name,deviceType],i)=>({id:'guide-device-'+(i+1),name,deviceType,address:'192.0.2.'+(10+i),ip:'192.0.2.'+(10+i),mac:'02:00:00:00:00:'+String(10+i),route:'direct'}));
    const example=D.exampleURI, v='1.2.0-r1', boot=Date.now(), publicIp='1.1.1.1';
    let pin='123456', serial=1, session=null, pairings=[{id:'pair-'+id(),name:'FoxHole VPN',client:'vpn',clientVersion:'1.5.0',created:Math.floor(boot/1000)-900}];
    let updateRevision=1,engineRevision=1;
    let mirrors={schema:1,routerId,revision:0,packageBase:'',dbBase:''};
    let engines=['hysteria2'],plans=new Map(),engineJob=null,updateJob=null,auto=true,lastCheck=boot,serviceVersion='2.12.2-r6';
    const initial={schema:1,revision:1,settings:{...defaults,language:D.lang,theme:D.panelTheme==='light'?'light':'dark',darkStyle:D.panelTheme==='foxhole',plainHeadings:D.monoHeadings,vpnServerEnabled:true,localRules:true},
      servers:[{id:'guide-server-1',name:D.testVPN,protocol:'hysteria2',country:'US',endpoint:'vpn.example.invalid:443',config:example,metrics:{received:2.4e9,sent:3.4e8,latency:18}}],
      clients:clients.map(([name,deviceType],i)=>({id:'guide-client-'+(i+1),name,deviceType,serverId:'guide-server-1',allowLan:false,metrics:{received:0,sent:0,lastConnected:null}})),
      countries:[{code:'GB',route:'direct'}],devices:clone(devices),sites:[{id:'guide-site-1',pattern:'example.invalid',route:'direct'}],
      panelAppearance:{revision:1,hidePairedDevices:false},pairedDeviceCount:1,publicIpv4Available:true,runtime:{}};
    let state=clone(initial),events=[];
    function connection(server) {
      const on=Boolean(server);
      state.runtime={mode:'runtime',phase:on?'connected':'disconnected',connected:on,enforced:on,activeServerId:server?.id||null,desiredServerId:server?.id||null,
        since:Math.floor(Date.now()/1000),interface:on?'demo-tun':null,error:null,country:on?'US':'',address:on?publicIp:'',latency:on?18:null};
      events.unshift({event:on?'tunnel_connected':'runtime_stopped',engine:'core',observedAtUnixMs:Date.now(),exitStatus:null});events=events.slice(0,10);
    }
    connection(state.servers[0]);
    const touch=()=>{state.revision++;return state;};
    const entity=(list,id)=>list.find(e=>e.id===id)||fail('not_found');
    const name=(s,max)=>{if(typeof s!=='string'||!s.trim()||Array.from(s.trim()).length>max)return fail('invalid_name');return s.trim();};
    const exportClient=c=>({...c,uri:example,qrSvg:D.qr});
    function sample(time) {
      const t=Math.max(1,Math.floor((time-boot)/1000)+86500), pulse=Math.sin(t/1482)*.5+Math.sin(t/309)*.3;
      return {time,uptime:274354+Math.floor((time-boot)/1000),load:.32,cpu:Math.round(29+21*pulse),ram:38,memory:{used:99614720,total:268435456},
        wan:{device:'demo-wan',address:publicIp,country:'GB',rx:Math.floor(t*124000+90000*Math.sin(t/7)),tx:Math.floor(t*51000+45000*Math.sin(t/9))},
        lan:{device:'br-demo',address:'192.0.2.1',rx:t*62000,tx:t*110000},
        vpn:{device:'demo-tun',address:state.runtime.connected?publicIp:'',country:state.runtime.country,rx:t*99000,tx:t*87000},
        latency:{wan:Math.round(19+7*pulse),vpn:state.runtime.connected?Math.round(20+8*pulse):null,serverId:state.runtime.activeServerId}};
    }
    function logs() {
      const none={available:true,events:[]};
      return {schema:2,storage:'FLASH',available:true,reason:null,retentionSeconds:2592000,sharePercent:2,limitBytes:262144,reserveBytes:65536,totalRecords:0,droppedRecords:0,
        beforeSequence:0,hasMore:false,entries:[],snapshot:{schema:1,collectedAtUnixMs:Date.now(),memAvailableKiB,uptimeSeconds:274354,runtime:{phase:state.runtime.phase,error:null},
          package:none,kernel:none,core:{...none,eventsAvailable:true,phase:state.runtime.connected?'running':'stopped'},recent:events}};
    }
    function updateStatus(){return {schema:1,supported:true,routerId,revision:updateRevision,currentVersion:v,
      availableVersion:lastCheck?v:null,availability:lastCheck?'CURRENT':'NOT_CHECKED',
      updateSources:1,packageSourceCustom:mirrors.packageBase!=='',vpnRequired:state.runtime.connected,dbStatus:'not_checked',
      busy:false,failureReason:null,lastCheckedAtUnixMs:lastCheck,installedModules:engines.filter(k=>['hysteria2','vless','wireguard'].includes(k)).map(k=>({id:k,storage:'FLASH',version:'1.0.5'})),
      activeOwnJob:null,activeAutomaticJob:null,lastOwnJob:updateJob,autoUpdate:{enabled:auto,intervalSeconds:86400,lastAttemptAtUnixMs:lastCheck,nextCheckAtUnixMs:auto&&lastCheck?lastCheck+86400000:null,suspendedReason:null}};}
    function engineStatus(){return {schema:1,busy:false,managementSupported:true,routerId,catalogSha256:catalogId,revision:engineRevision,
      activeOwnJob:null,lastOwnJob:engineJob,entries:['hysteria2','vless','wireguard'].map(k=>({id:k,installed:engines.includes(k),availability:'AVAILABLE',storage:'FLASH',version:'1.0.5',
      binarySha256:engines.includes(k)?catalogId:null,active:state.runtime.connected&&k==='hysteria2',updateAvailable:false}))};}
    let siteList={revision:0,entries:D.sites.map(({domain,name},i)=>({host:domain,name,on:i===0}))};
    let aiRevision=0, retention='session', days=0;
    async function request(action,p={}) {
      if(action==='unlock'){if(p.pin!==pin)fail('invalid_pin');session='demo-'+id();return clone({token:session,state,pinChangeRequired:false,licenseRequired:false});}
      if(action==='package.status')return {schema:1,product:'foxhole',installed:true,storage:'FLASH',version:v,backupSupported:false,homeServerEnabled:state.settings.vpnServerEnabled,
        installedModules:engines.filter(k=>['hysteria2','vless','wireguard'].includes(k)).map(k=>({id:k,storage:'FLASH',version:'1.0.5',packageVersion:'1.0.5-r1'})),
        hysteriaComponent:{storage:'FLASH',version:serviceVersion},routerInfo:{schema:1,model:D.words.name,firmwareVersion:'OpenWrt 25.12',lanAddress:'192.0.2.1'}};
      if(!session||p.token!==session)fail('locked');
      if(action==='lock'){session=null;return {};}
      if(p.revision!=null && !['settings.pairingsVisibility'].includes(action) && p.revision!==state.revision)fail('revision_conflict');
      if(action==='state')return clone(state);
      if(action==='antidpi.apply'){
        const doc=p.document;
        if(doc?.action==='setSites'){
          if(doc.routerId!==routerId||doc.confirmed!==true||doc.expectedRevision!==aiRevision||
             doc.expectedSites!==siteList.revision||!Array.isArray(doc.sites)||doc.sites.length>64) fail('revision_conflict');
          siteList={revision:siteList.revision+1,entries:clone(doc.sites)};
          return request('antidpi.status',{token:p.token});
        }
        if(!doc || doc.action!=='setCacheRetention' || doc.schemaVersion!==1 || !doc.confirmed ||
           doc.routerId!==routerId || doc.expectedRevision!==aiRevision) fail('revision_conflict');
        const target=doc.retention==='custom'?doc.days:({session:0,week:7,month:30})[doc.retention];
        if(!Number.isInteger(target)||target!==doc.days||target>30||target<(doc.retention==='session'?0:1)) fail('invalid_settings');
        retention=doc.retention;days=target;aiRevision++;
        return request('antidpi.status',{token:p.token});
      }
      if(action==='antidpi.status')return {siteList:clone(siteList),
        schemaVersion:1,available:false,activeCatalogSha256:null,stagedCatalogSha256:null,engineCapabilitySha256:null,
        ml:{available:false,reason:'module_missing',applyPolicy:'ask',policyWritable:false,pendingRecommendation:null,
          diagnostics:{schemaVersion:1,availableKiB:memAvailableKiB,cacheLimitBytes:65536,scopes:[],learning:null,network:null},
          settings:{schemaVersion:1,requested:false,enabled:false,retention,days,cacheBytes:0}},
        state:{schemaVersion:1,scope:'router',routerId,revision:aiRevision,selectionMode:'manual',desiredEnabled:false,
          surfaceRevealed:false,runtimeState:'incompatible',reasonCode:'moduleUnavailable',dataStatus:'rejected',activePresetId:null}
      };
      if(action==='antidpi.catalog')return {schemaVersion:1,routerId,available:false,reasonCode:'catalogUnavailable',
        sequence:null,catalogSha256:null,templates:[]};
      if(action==='telemetry'){const now=Date.now();return {available:true,runtime:clone(state.runtime),sample:sample(now),history:Array.from({length:145},(_,i)=>sample(now-(144-i)*600000))};}
      if(action==='client.status')return {schema:1,revision:state.revision,clients:state.clients.map((c,i)=>({id:c.id,online:i===0&&state.settings.vpnServerEnabled,traffic:{received:c.metrics.received||0,sent:c.metrics.sent||0}}))};
      if(action==='settings'){for(const key of ['settings','countries','sites','devices'])if(p[key])state[key]=clone(p[key]);return clone(touch());}
      if(action==='settings.pairingsVisibility'){state.panelAppearance={revision:state.panelAppearance.revision+1,hidePairedDevices:!!p.hidePairedDevices};return clone(touch());}
      if(action==='routing.test')return {valid:true};
      if(action==='device.list')return {devices:clone(devices)};
      if(action==='device.resolve'){const device=devices.find(item=>item.address===p.address);return device?clone(device):{address:p.address,ip:p.address};}
      if(action==='server.get')return clone(entity(state.servers,p.id));
      if(action==='server.test')return {valid:typeof p.config==='string' && /^(?:[a-z0-9+.-]+):\/\//i.test(p.config.trim()),reachability:{reachable:null,code:'demo'}};
      if(action==='server.save'){
        if(!p.config?.trim()||!/^\w[\w+.-]*:\/\//i.test(p.config.trim()))fail('invalid_config');
        const s=p.id?entity(state.servers,p.id):{id:'guide-server-'+(++serial),protocol:'hysteria2',country:'US',endpoint:'vpn.example.invalid:443',metrics:{}};
        s.name=name(p.name||D.testVPN,48);s.config=p.config.trim();const protocol=s.config.split(':',1)[0];s.protocol=protocol==='hy2'?'hysteria2':protocol;
        if(!p.id)state.servers.push(s);return clone(touch());
      }
      if(action==='server.start'||action==='server.stop'){connection(action==='server.start'?entity(state.servers,p.id):null);return clone(touch());}
      if(action==='server.delete'){
        entity(state.servers,p.id);state.servers=state.servers.filter(s=>s.id!==p.id);if(state.runtime.activeServerId===p.id)connection(null);
        state.clients.filter(c=>c.serverId===p.id).forEach(c=>{c.serverId=state.servers[0]?.id||null;});return clone(touch());
      }
      if(action==='client.get')return {export:exportClient(clone(entity(state.clients,p.id)))};
      if(['client.save','client.update','client.access'].includes(action)){
        const c=action==='client.save'?{id:'guide-client-'+(++serial),allowLan:false,deviceType:p.deviceType||'smartphone',serverId:p.serverId||null,metrics:{}}:entity(state.clients,p.id);
        if(action==='client.access')c.allowLan=!!p.allowLan;else c.name=name(p.name,48);
        if(action==='client.save')state.clients.push(c);return clone({state:touch(),client:exportClient(c)});
      }
      if(action==='client.delete'){entity(state.clients,p.id);state.clients=state.clients.filter(c=>c.id!==p.id);return clone(touch());}
      if(action==='pair.list')return clone({devices:pairings});
      if(action==='pair.revoke'){pairings=pairings.filter(x=>x.id!==p.id);state.pairedDeviceCount=pairings.length;touch();return {};}
      if(action==='pin.change'){if(!/^\d{6}$/.test(p.newPin))fail('invalid_pin');pin=p.newPin;D.pin=pin;return {token:session};}
      if(action==='vpnServer.plan')return {schema:1,revision:state.revision,available:true,action:'reuse',planSha256:catalogId,removalAvailable:true,downloadBytes:0,component:{protocol:'hysteria2',kind:'verified-managed-server',version:serviceVersion}};
      if(action==='vpnServer.set'){state.settings.vpnServerEnabled=!!p.enabled;return clone(touch());}
      if(action==='diagnostics.journal')return logs();
      if(action==='updates.sources')return clone(mirrors);
      if(action==='updates.setSources'){
        if(p.routerId!==routerId||p.expectedRevision!==mirrors.revision||p.confirmed!==true)fail('update_stale_session');
        if(!validUpdateBase(p.packageBase)||!validUpdateBase(p.dbBase))fail('update_invalid_request');
        if(mirrors.packageBase!==p.packageBase||mirrors.dbBase!==p.dbBase){
          mirrors={schema:1,routerId,revision:mirrors.revision+1,packageBase:p.packageBase,dbBase:p.dbBase};
          lastCheck=null; updateJob=null; updateRevision++;
        }
        return clone(mirrors);
      }
      if(action==='updates.status')return updateStatus();
      if(action==='updates.settings'){updateRevision++;auto=!!(p.enabled??p.autoUpdateEnabled);return updateStatus();}
      if(action==='updates.check'){
        lastCheck=Date.now();updateRevision++;updateJob={schema:1,routerId,revision:updateRevision,jobId:'update-job-'+id(),planId:null,automatic:false,operation:'CHECK',state:'SUCCEEDED',step:'COMPLETED',progressPercent:100,
          failureReason:null,previousConnectionRestored:null};return clone(updateJob);
      }
      if(action==='updates.job'&&p.jobId===updateJob?.jobId)return clone(updateJob);
      if(action==='engines.status')return engineStatus();
      if(action==='engines.plan'){
        const k=p.engineIds?.[0];if(!['vless','hysteria2','wireguard'].includes(k))fail('invalid_request');
        const plan={schema:1,routerId,revision:engineRevision,operation:p.operation,engineIds:[k],planId:'engine-plan-'+id(),planSha256:catalogId,bootId:'guide-session',
          expiresAtUptimeMs:Date.now()+300000,confirmationRequired:true,impact:'KEEP_ACTIVE',changes:[{id:k,storage:p.storage==='RAM'?'RAM':'FLASH'}],
          budget:{downloadBytes:920000,stagingBytes:1220000,flashRequiredBytes:1200000,ramRequiredBytes:0,flashAvailableBytes:8390000,ramAvailableBytes:124000000,reservedBytes:1000000}};
        plans.set(plan.planId,plan);return clone(plan);
      }
      if(action==='engines.apply'){
        const plan=plans.get(p.planId);if(!plan||!p.confirmed||p.expectedRevision!==engineRevision)fail('revision_conflict');
        const k=plan.engineIds[0];engines=plan.operation==='REMOVE'?engines.filter(x=>x!==k):[...new Set([...engines,k])];engineRevision++;plans.delete(plan.planId);
        engineJob={schema:1,routerId,revision:engineRevision,jobId:'engine-job-'+id(),planId:plan.planId,operation:plan.operation,state:'SUCCEEDED',step:'COMPLETED',progressPercent:100,failureReason:null,previousConnectionRestored:true};return clone(engineJob);
      }
      if(action==='engines.job'&&p.jobId===engineJob?.jobId)return clone(engineJob);
      fail('invalid_request');
    }
    return {hasHost:true,request,cancelPending(){},PanelError};
  }

  // This boot function is serialized into srcdoc along with the audited UI and its local adapter.
  function frameBoot(config,makeBridge,run) {
    const memory = new Map(Object.entries({
      language:config.lang,theme:config.panelTheme,
      plainHeadings:config.monoHeadings?'1':'0',palette:config.palette,paletteAccents:JSON.stringify({[config.palette]:config.accent})
    }));
    const D={...config,pin:'123456',exampleURI:'hysteria2://demo@vpn.example.invalid:443/#FoxHole-Demo',
      storage:{get:k=>memory.get(k)??null,set:(k,v)=>memory.set(k,String(v))}};
    Object.defineProperty(D,'words',{get:()=>config.copy[document.documentElement.lang]||config.copy.en});
    function promptBox(title,message,confirmation=false,selectable=false) {
      const dialog=document.createElement('dialog');dialog.className='guide-demo-prompt';
      const h=document.createElement('h2');h.textContent=title;dialog.append(h);
      if(message) {
        const text=document.createElement(selectable?'textarea':'p');
        if(selectable){text.value=message;text.readOnly=true;text.dir='ltr';}else text.textContent=message;
        dialog.append(text);
      }
      const footer=document.createElement('div');dialog.append(footer);
      if(confirmation){const no=document.createElement('button');no.type='button';no.textContent=D.words.cancel;no.onclick=()=>dialog.close('cancel');footer.append(no);}
      const yes=document.createElement('button');yes.type='button';yes.textContent=confirmation?D.words.confirm:D.words.close;yes.onclick=()=>dialog.close('yes');footer.append(yes);
      document.body.append(dialog);dialog.showModal();if(selectable)dialog.querySelector('textarea').select();
      return new Promise(resolve=>dialog.addEventListener('close',()=>{const accepted=dialog.returnValue==='yes';dialog.remove();resolve(accepted);},{once:true}));
    }
    D.confirm=message=>promptBox(D.words.name,message,true);
    D.showConfig=value=>promptBox(D.words.config,value,false,true);
    D.startPin=async()=>{
      const input=document.querySelector('#pin-input'), form=document.querySelector('#pin-form');
      let hint=document.querySelector('.guide-demo-pin');
      if(!hint){hint=document.createElement('button');hint.type='button';hint.className='guide-demo-pin';form.before(hint);}
      hint.textContent=D.words.pin+' · '+D.pin;
      let typing=false;
      async function enter(){
        if(typing || input.disabled || document.querySelector('#pin-gate').hidden)return;
        typing=true;hint.disabled=true;let manual=false;
        const stop=e=>{if(e.isTrusted)manual=true;};input.addEventListener('input',stop);
        const reduced=config.reduced || matchMedia('(prefers-reduced-motion: reduce)').matches;
        input.inputMode='none';input.value='';
        await new Promise(r=>setTimeout(r,reduced?120:650));
        for(const digit of D.pin) {
          if(manual || input.disabled)break;
          input.value+=digit;input.dispatchEvent(new Event('input',{bubbles:true}));
          if(!reduced)await new Promise(r=>setTimeout(r,135));
        }
        input.removeEventListener('input',stop);input.inputMode='numeric';hint.disabled=false;typing=false;
      }
      hint.onclick=enter;await enter();
    };
    document.addEventListener('click',async e=>{
      const ref=e.target.closest('[data-demo-reference]');if(!ref)return;
      e.preventDefault();e.stopImmediatePropagation();
      await promptBox(D.words.name,'FoxHole OpenWrt · GPL-3.0');
    },true);
    run(D,makeBridge);
  }
  const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const json=s=>JSON.stringify(s).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
  function offlineFrame(config) {
    const pack=window.FH_PANEL_PACK;
    const nonce=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
    const csp="default-src 'none'; script-src 'nonce-"+nonce+"'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; object-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'";
    const extras='.guide-demo-pin,.guide-demo-prompt button{background:var(--surface);color:var(--fg);border:1px solid var(--control-edge);border-radius:8px;padding:8px 14px;font:inherit;cursor:pointer}.guide-demo-pin{font-size:12px;margin:4px auto 12px;display:block}.guide-demo-prompt{background:var(--surface);color:var(--fg);border:1px solid var(--control-edge);border-radius:12px;padding:20px;max-width:min(88vw,460px)}.guide-demo-prompt h2{font-size:18px}.guide-demo-prompt>div{display:flex;gap:8px;justify-content:flex-end}.guide-demo-prompt textarea{width:100%;min-width:220px;min-height:70px;margin-bottom:12px}.guide-demo-prompt::backdrop{background:#0008}';
    const moduleCss = '[data-i18n="antidpi.extras"],[data-i18n="antidpi.module"],dialog:has([data-modal-view="antidpi"]) [data-modal-title]{text-transform:none}';
    const nativeCss = config.controls==='outline' ? `
      :root :is(.icon-button,.section-add-button,.section-collapse-button,.outline-button,.tab-button,
        .choice-card,.server-control-card,.setting-row,.setting-picker-trigger,.route-picker-trigger,.country-picker-trigger,.device-picker-trigger,
        .compact-select,.text-input,.config-input,.guide-demo-pin,.guide-demo-prompt button,
        .server-row,.client-row,.entity-row,.management-row,.rule-row,.chart-card,.pin-card) {
        background:transparent;box-shadow:none;border-color:var(--control-edge);
      }
      :root :is(.is-accent,.is-active,.tab-button[aria-selected=true],[role=option][aria-selected=true],.icon-button[aria-expanded=true]) {
        background:transparent;color:var(--accent);border-color:var(--accent);
      }
      :root :is(.guide-demo-prompt,.modal,.setting-picker-menu,.route-picker-menu,.device-picker-menu,.country-picker-menu) {
        background:var(--surface);box-shadow:none;border-color:var(--control-edge);
      }
      :root :is(.setting-picker-menu,.route-picker-menu,.country-picker-menu,.device-picker-menu) button {
        background:transparent;box-shadow:none;border-color:var(--line);
      }
      :root :is(button,a,input,select,textarea,[tabindex]):focus-visible {outline:2px solid var(--accent);outline-offset:1px}
    ` : '';
    const input={...config,copy:words,sites:window.FH_APP_SCREEN_DATA.sites,flags:pack.flags,locales:pack.locales,qr:pack.qr};
    const script='('+frameBoot.toString()+')('+json(input)+',('+makeDemoBridge.toString()+'),('+window.FH_PANEL_RUN.toString()+'));';
    return '<!doctype html><html lang="'+escape(config.locale)+'" dir="'+(config.lang==='ar'?'rtl':'ltr')+'"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+escape(csp)+'"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escape((words[config.locale]||words.en).name)+'</title><style>'+pack.style+extras+moduleCss+nativeCss+'.country-flag,[data-language-flag],.setting-picker-trigger [data-language-flag]{width:1em;height:.7em;object-fit:contain}'+'</style></head><body>'+pack.body+'<script nonce="'+nonce+'">'+script.replace(/<\/script/gi,'<\\/script')+'</script></body></html>';
  }
  let packRequest;
  function loadPanelPack(){
    if(window.FH_PANEL_PACK && typeof window.FH_PANEL_RUN==='function')return Promise.resolve();
    if(packRequest)return packRequest;
    const loaded=new Promise((resolve,reject)=>{
      const tag=document.createElement('script');
      let settled=false;
      function finish(ok){
        if(settled)return;settled=true;clearTimeout(timeout);
        tag.onload=tag.onerror=null;tag.remove();
        if(ok && window.FH_PANEL_PACK && typeof window.FH_PANEL_RUN==='function')resolve();
        else reject(Error('Demo bundle unavailable'));
      }
      const timeout=setTimeout(()=>finish(false),15000);
      const inline=document.getElementById('fh-panel-pack-data');
      if(inline){
        try{
          const text=inline.textContent.trim();
          const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(text):Uint8Array.from(atob(text),c=>c.charCodeAt(0));
          tag.textContent=new TextDecoder().decode(bytes);document.head.append(tag);finish(true);
        }catch{finish(false);}
      }else{
        tag.onload=()=>finish(true);tag.onerror=()=>finish(false);
        tag.src=new URL('assets/panel-demo/panel-pack.js',document.baseURI).href;document.head.append(tag);
      }
    });
    packRequest=loaded.catch(error=>{packRequest=null;throw error;});
    return packRequest;
  }
  const loadCopy={
    en:['Loading demo panel…','Could not load the demo panel.','Retry'],ru:['Загрузка демо-панели…','Не удалось открыть демо-панель.','Повторить'],
    de:['Demo-Panel wird geladen…','Das Demo-Panel konnte nicht geladen werden.','Erneut versuchen'],fr:['Chargement du panneau…','Impossible de charger le panneau.','Réessayer'],
    es:['Cargando el panel…','No se pudo cargar el panel.','Reintentar'],ja:['デモパネルを読み込み中…','デモパネルを読み込めませんでした。','再試行'],
    'zh-CN':['正在加载演示面板…','无法加载演示面板。','重试'],ar:['جارٍ تحميل لوحة العرض…','تعذّر تحميل لوحة العرض.','إعادة المحاولة']
  };
  class PanelDemo extends HTMLElement {
    connectedCallback() {
      if(this.abort)return;
      this.abort=new AbortController();this.generation=0;const opts={signal:this.abort.signal};
      this.button=document.createElement('button');this.button.type='button';this.button.className='fh-panel-open';
      this.dialog=document.createElement('dialog');this.dialog.className='fh-panel-dialog';
      const header=document.createElement('div');header.className='fh-panel-bar';
      this.heading=document.createElement('strong');
      this.closeButton=document.createElement('button');this.closeButton.className='fh-panel-close';this.closeButton.type='button';this.closeButton.textContent='×';header.append(this.heading,this.closeButton);
      this.dialog.append(header);this.replaceChildren(this.button,this.dialog);
      this.language=new MutationObserver(()=>this.translate());this.language.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});this.translate();
      this.button.addEventListener('click',()=>this.open(),opts);this.closeButton.addEventListener('click',()=>this.close(),opts);
      this.dialog.addEventListener('cancel',e=>{e.preventDefault();this.close();},opts);
      this.dialog.addEventListener('click',e=>{if(e.target===this.dialog){const r=this.dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)this.close();}},opts);
      window.addEventListener('message',e=>{if(this.dialog.open&&e.source===this.frame?.contentWindow&&e.data?.kind==='fh-panel-demo-close')this.close();},opts);
      window.addEventListener('popstate',e=>{if(!this.dialog.open&&!this.reversing)return;if(history.state?.fhPanelDemo===this.ticket)return;
        e.stopImmediatePropagation();this.reversing=false;if(this.dialog.open)this.close(false);}, {...opts,capture:true});
    }
    translate(){
      this.locale=document.documentElement.lang||'en';this.copy=words[this.locale]||words.en;
      this.button.textContent=this.copy.open;this.heading.textContent=this.copy.name;
      this.dialog.setAttribute('aria-label',this.heading.textContent);this.closeButton.setAttribute('aria-label',this.copy.close);
    }
    open(){
      if(this.dialog.open)return;
      this.dialog.showModal();this.closeButton.focus({preventScroll:true});
      this.priorOverflow=document.body.style.overflow;document.body.style.overflow='hidden';
      this.ticket='guide-panel-'+(++this.generation);this.historyTicket=false;
      try{history.pushState({...history.state,fhPanelDemo:this.ticket},'');this.historyTicket=true;}catch{}
      void this.loadFrame(this.ticket);
    }
    async loadFrame(ticket){
      this.loadingMessage?.remove();
      const labels=loadCopy[this.locale]||loadCopy.en;
      const status=this.loadingMessage=document.createElement('div');status.className='fh-panel-loading';status.setAttribute('role','status');status.textContent=labels[0];
      this.dialog.append(status);
      try {await loadPanelPack();}
      catch {
        if(!this.dialog.open || this.ticket!==ticket)return;
        status.textContent=labels[1];
        const retry=document.createElement('button');retry.type='button';retry.textContent=labels[2];
        retry.onclick=()=>{retry.disabled=true;void this.loadFrame(ticket);};status.append(retry);return;
      }
      if(!this.isConnected || !this.dialog.open || this.ticket!==ticket)return;
      const lang=this.locale==='zh-CN'?'zh':this.locale, data=document.documentElement.dataset;
      const screenStrings=window.FH_APP_SCREEN_DATA.strings[this.locale] || window.FH_APP_SCREEN_DATA.strings.en;
      this.frame=document.createElement('iframe');this.frame.title=this.heading.textContent;
      this.frame.setAttribute('sandbox','allow-scripts allow-forms');this.frame.setAttribute('referrerpolicy','no-referrer');
      this.frame.srcdoc=offlineFrame({locale:this.locale,lang,theme:data.theme||'dark',panelTheme:data.theme==='night'?'dark':data.theme==='light'?'light':'foxhole',accent:data.accent||data.foxAccent||'default',palette:data.palette||'foxhole.existing',
        controls:data.nativeGuide==='true' && data.screenStyle==='outline'?'outline':'material', monoHeadings:data.nativeGuide==='true' && data.screenFont==='mono',
        testVPN:screenStrings.testVPN,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches});
      status.remove();this.loadingMessage=null;this.dialog.append(this.frame);
    }
    close(reverse=true){
      if(!this.dialog.open)return;
      this.dialog.close();this.loadingMessage?.remove();this.loadingMessage=null;this.frame?.remove();this.frame=null;document.body.style.overflow=this.priorOverflow||'';
      if(reverse&&this.historyTicket&&history.state?.fhPanelDemo===this.ticket){this.reversing=true;history.back();}
      this.button.focus({preventScroll:true});
    }
    disconnectedCallback(){if(this.dialog?.open)this.close();this.abort?.abort();this.abort=null;this.language?.disconnect();}
  }
  if(!customElements.get('fh-panel-demo'))customElements.define('fh-panel-demo',PanelDemo);
})();
