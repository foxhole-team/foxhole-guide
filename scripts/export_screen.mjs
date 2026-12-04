#!/usr/bin/env node
// One local Chromium process. The optional README views never load in the public Guide.
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {promises as fs} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {parseArgs} from 'node:util';

const {values:opt}=parseArgs({options:{
  screen:{type:'string'},out:{type:'string'},lang:{type:'string',default:'en'},
  theme:{type:'string',default:'dark'},palette:{type:'string'},accent:{type:'string'},browser:{type:'string'},
  'readme-dir':{type:'string'},screens:{type:'string'},langs:{type:'string'},'temp-dir':{type:'string'},
  'cdp-url':{type:'string'},'site-url':{type:'string'},plan:{type:'boolean'},help:{type:'boolean'}
}});
const roots=fileURLToPath(new URL('../',import.meta.url));
const locales=['en','ru','de','fr','es','ja','zh-CN','ar'];
const readme=[
  ['guard','guard-main','00_main.png'],['guard','guard-router','04_openwrt.png'],['vpn','vpn-main','00_main.png'],
  ['guard','guard-activity','02_map.png'],['guard','guard-settings','03_settings.png'],
  ['vpn','vpn-scenarios','01_scenarios.png'],['vpn','vpn-router-paired','02_openwrt.png'],['vpn','vpn-settings','03_settings.png'],
  ['openwrt','dashboard','dashboard.png']
];
const variants=['vpn-router-full',...readme.map(v=>v[1])];
const batch=Boolean(opt['readme-dir']);
if(opt.help){
  console.log('Single: --screen VARIANT --out image.png [--lang en] [--theme dark|light|night] [--palette ID] [--accent ID].\nBatch: --readme-dir DIRECTORY [--screens guard-main,vpn-main] [--langs en,ru] [--plan].\nBoth: [--temp-dir DIRECTORY] [--browser EXECUTABLE] [--cdp-url http://127.0.0.1:PORT --site-url http://127.0.0.1:8085/].\nScreens: '+variants.join(', '));
  process.exit(0);
}
function filter(value,options){
  if(!value)return options;
  const selected=value.split(',').map(s=>s.trim());
  if(selected.some(v=>!options.includes(v))||new Set(selected).size!==selected.length)throw Error('Unsupported or repeated selection: '+value);
  return selected;
}
let jobs=[];
if(batch){
  if(opt.screen||opt.out||opt.palette||opt.accent||opt.theme!=='dark')throw Error('Batch exports use FoxHole Original Dark.');
  const screens=filter(opt.screens,readme.map(v=>v[1]));
  for(const lang of filter(opt.langs,locales))for(const [repo,variant,filename] of readme){
    if(!screens.includes(variant))continue;
    const name=repo==='openwrt'&&lang==='ru'?'dashboard-ru.png':filename;
    jobs.push({repo,variant,lang,out:path.resolve(opt['readme-dir'],repo,lang,name)});
  }
}else{
  if(!variants.includes(opt.screen)||!opt.out?.toLowerCase().endsWith('.png')||!locales.includes(opt.lang)||!['light','dark','night'].includes(opt.theme))throw Error('Invalid single-screen export. See --help.');
  jobs=[{variant:opt.screen,lang:opt.lang,out:path.resolve(opt.out)}];
}
if(opt.plan){console.log(JSON.stringify(jobs,null,2));process.exit(0);}
const extraScript=await fs.readFile(path.join(roots,'assets/app-screens/readme-views.js'),'utf8');
const extraCSS=await fs.readFile(path.join(roots,'assets/app-screens/readme-views.css'),'utf8');
const temp=path.resolve(opt['temp-dir']||tmpdir());
const external=opt['cdp-url']?new URL(opt['cdp-url']):null;
if(external&&!['http:','https:'].includes(external.protocol))throw Error('CDP endpoint must use HTTP or HTTPS.');
const profile=external?null:await fs.mkdtemp(path.join(temp,'fh-screen-'));
const candidates=process.platform==='darwin'
  ? ['/Applications/Brave Browser.app/Contents/MacOS/Brave Browser','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
  : ['/usr/bin/chromium','/usr/bin/google-chrome','/usr/bin/chromium-browser'];
let browser=opt.browser,child,socket,closed,ownedTab;
const pending=new Map();
try{
  let endpoint=external;
  if(!external){
    if(!browser)for(const candidate of candidates){
      if(await fs.access(candidate).then(()=>true,()=>false)){browser=candidate;break;}
    }
    if(!browser)throw Error('Select a local Chromium executable with --browser.');
    child=spawn(browser,['--headless','--no-first-run','--no-default-browser-check','--disable-sync','--disable-breakpad',
      '--disable-component-update','--disable-background-networking','--disable-gpu-shader-disk-cache','--disk-cache-size=1048576',
      '--media-cache-size=1048576','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],
      {stdio:'ignore',env:{...process.env,TMPDIR:profile}});
    closed=once(child,'close');
    let port;
    for(let i=0;i<150&&!port;i++){
      if(child.exitCode!==null)throw Error('Browser exited before opening a tab.');
      port=await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8').then(s=>s.split('\n')[0],()=>null);
      if(!port)await delay(100);
    }
    if(!port)throw Error('Browser startup timed out.');
    endpoint=new URL('http://127.0.0.1:'+port);
  }
  let tab;
  if(external){
    const created=await fetch(new URL('/json/new?about:blank',endpoint),{method:'PUT'});
    if(created.ok){tab=await created.json();ownedTab=tab.id;}
  }
  if(!tab){
    const tabs=await(await fetch(new URL('/json/list',endpoint))).json();
    tab=tabs.find(t=>t.type==='page'&&(!external||t.url==='about:blank'));
  }
  if(!tab)throw Error('No dedicated export tab.');
  const ws=new URL(tab.webSocketDebuggerUrl);
  ws.protocol=endpoint.protocol==='https:'?'wss:':'ws:';
  ws.host=endpoint.host;
  socket=new WebSocket(ws);await new Promise((ok,fail)=>{socket.onopen=ok;socket.onerror=fail;});
  let id=0;
  socket.onmessage=e=>{
    const m=JSON.parse(e.data),p=pending.get(m.id);if(!p)return;
    clearTimeout(p.timer);pending.delete(m.id);if(m.error)p.fail(Error(m.error.message));else p.ok(m.result);
  };
  const call=(method,params={})=>new Promise((ok,fail)=>{
    const n=++id,timer=setTimeout(()=>{pending.delete(n);fail(Error(method+' timed out'));},30000);
    pending.set(n,{ok,fail,timer});socket.send(JSON.stringify({id:n,method,params}));
  });
  const evaluate=async expression=>{
    const r=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
    if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
    return r.result.value;
  };
  await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  let lastLang;
  for(const job of jobs){
    const width=job.variant==='dashboard'?1024:390;
    const pixelRatio=batch?1.5:2;
    await call('Emulation.setDeviceMetricsOverride',{width:width+8,height:1000,deviceScaleFactor:pixelRatio,mobile:false});
    if(lastLang!==job.lang){
      const url=opt['site-url']?new URL('index.html',opt['site-url'].replace(/\/?$/,'/')):pathToFileURL(path.join(roots,'index.html'));
      url.searchParams.set('lang',job.lang);url.searchParams.set('theme',opt.theme);url.searchParams.set('embed','native');
      if(opt.palette)url.searchParams.set('palette',opt.palette);
      if(opt.accent)url.searchParams.set('accent',opt.accent);
      await call('Page.navigate',{url:url.href});
      let ready=false;
      for(let i=0;i<160&&!ready;i++){
        await delay(100);
        ready=await evaluate('!!customElements.get("fh-app-screen") && document.readyState==="complete" && location.pathname==='+JSON.stringify(url.pathname)+' && document.documentElement.lang==='+JSON.stringify(job.lang));
      }
      if(!ready)throw Error('Guide page did not load for '+job.lang);
      await evaluate(extraScript);
      await evaluate('(()=>{const s=document.createElement("style");s.textContent='+JSON.stringify(extraCSS)+';document.head.append(s);document.body.style.cssText="margin:0;position:static;overflow:visible";document.documentElement.dataset.screenStyle="material";document.body.replaceChildren();})()');
      lastLang=job.lang;
    }
    const clip=await evaluate('('+mount.toString()+')('+JSON.stringify(job.variant)+','+JSON.stringify(job.lang)+','+width+')');
    const capture=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip});
    const bytes=Buffer.from(capture.data,'base64');
    if(bytes.readUInt32BE(0)!==0x89504e47||Math.abs(bytes.readUInt32BE(16)-width*pixelRatio)>1)throw Error('Unexpected PNG dimensions for '+job.variant);
    await fs.mkdir(path.dirname(job.out),{recursive:true});
    await fs.writeFile(job.out+'.partial',bytes);
    await fs.rename(job.out+'.partial',job.out);
    console.log(job.out);
  }
}finally{
  socket?.close();
  for(const p of pending.values())clearTimeout(p.timer);
  if(child&&child.exitCode===null){child.kill('SIGTERM');await Promise.race([closed,delay(2000)]);if(child.exitCode===null&&child.signalCode===null){child.kill('SIGKILL');await closed;}}
  if(ownedTab)await fetch(new URL('/json/close/'+encodeURIComponent(ownedTab),external)).catch(()=>{});
  if(profile)await fs.rm(profile,{recursive:true,force:true,maxRetries:3,retryDelay:100});
}

async function mount(variant,lang,width){
  const view=document.createElement('fh-app-screen');
  view.setAttribute('variant',window.FH_README_SCREEN.base[variant]||variant);
  view.style.cssText='display:block;width:'+width+'px;max-width:none;margin:0';
  document.body.replaceChildren(view);
  if(variant!=='dashboard')view.querySelectorAll('.fs-statusbar,.fs-system-nav').forEach(el=>el.remove());
  window.FH_README_SCREEN.decorate(view,variant,lang);
  if(lang==='ja'||lang==='zh-CN'){
    const supplemental=lang==='ja'?'FHReadmeJP':'FHReadmeSC';
    const textNodes=[...view.querySelectorAll('*')].filter(el=>[...el.childNodes].some(n=>n.nodeType===Node.TEXT_NODE&&n.textContent.trim()));
    const families=textNodes.map(el=>getComputedStyle(el).fontFamily);
    textNodes.forEach((el,i)=>{el.style.fontFamily=supplemental+','+families[i];});
    await document.fonts.load('400 16px '+supplemental,view.innerText);
  }
  await document.fonts.ready;
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const model=view.querySelector('fh-router-model');
  if(model){
    for(let n=0;n<100 && (model.dirty!==false||!model.querySelector('canvas'));n++)await sleep(50);
    if(model.dirty!==false||!model.querySelector('canvas'))throw Error('Paired router model did not paint.');
  }
  for(let i=0;i<4;i++)await new Promise(done=>requestAnimationFrame(done));
  if(variant==='dashboard'){
    const clients=[...view.querySelectorAll('.fs-client')];
    const names=clients.map(el=>el.querySelector('bdi')?.textContent);
    if(!['iPhone','Android','Mac'].every(n=>names.includes(n)))throw Error('Incomplete Guide dashboard client fixtures.');
    const frame=view.querySelector('.fs-frame'), box=view.getBoundingClientRect(), scale=box.width/1024;
    const bottom=Math.max(...clients.map(el=>el.getBoundingClientRect().bottom));
    const logicalHeight=Math.max(660,Math.ceil((bottom-box.top)/scale)+14);
    frame.style.height=logicalHeight+'px';view.style.height=logicalHeight*scale+'px';
  }
  if(variant==='vpn-router-paired'){
    const action=view.querySelector('.fs-router-actions').getBoundingClientRect();
    const sheet=view.querySelector('.rm-vpn-sheet').getBoundingClientRect();
    if(action.bottom>sheet.bottom-3)throw Error('Paired router controls exceed the sheet.');
  }
  if(view.querySelector('.fs-statusbar,.fs-system-nav'))throw Error('Unexpected Android system chrome in README screen.');
  const box=view.getBoundingClientRect();
  if(!view.querySelector('.fs-frame')||box.width<1||box.height<1||document.documentElement.lang!==lang)throw Error('Screen or locale mismatch: '+variant+'/'+lang);
  return {x:box.left+scrollX,y:box.top+scrollY,width:box.width,height:box.height,scale:1};
}
