// Local, illustrative screens. Display geometry and labels follow the Android and OpenWrt clients.
(() => {
  'use strict';
  const data=window.FH_APP_SCREEN_DATA;
  const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const paths={
    help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 8.9a2.6 2.6 0 0 1 5 .9c0 1.9-2.5 2.1-2.5 4.2m0 2.6v.1"/>',
    home:'<path d="m3 11 9-8 9 8m-15-1v10h12V10m-8 10v-6h4v6"/>',
    shield:'<path d="m12 3 8 3v6c0 5-4 8-8 10-4-2-8-5-8-10V6z"/><path d="m9 11 2 2 4-5"/>',
    phone:'<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M10 19h4"/>',
    computer:'<rect x="2" y="3" width="20" height="14" rx="1.5"/><path d="M12 17v4m-4 0h8"/>',
    wifi:'<path d="M2 8a17 17 0 0 1 20 0M5 12a12 12 0 0 1 14 0m-11 4a6 6 0 0 1 8 0"/><circle cx="12" cy="20" r="1"/>',
    city:'<path d="M3 21h18m-16 0V8h7v13m0-17h7v17M8 11v2m0 2v2m7-10v2m0 2v2m0 2v2"/>',
    globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c-5 5-5 13 0 18 5-5 5-13 0-18Z"/>',
    tor:'<path d="M12 2c4 4-1 5 4 9 3 2 4 6 2 9-3 4-9 3-12 0-3-4 1-8 4-12l2-6Z"/>',
    list:'<path d="M9 6h11M9 12h11M9 18h11M4 6h.2M4 12h.2M4 18h.2"/>'
  };
  function ico(name) {
    const regular=data.icons[name]||paths[name]||paths.globe;
    const pixel=data.guardIcons[name];
    const body=pixel?'<g class="fs-line-symbol">'+regular+'</g><path class="fs-pixel-symbol" fill="currentColor" stroke="none" d="'+pixel+'"/>':regular;
    return '<svg class="fs-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+body+'</svg>';
  }
  const tag=(cls,body)=>'<div class="'+cls+'">'+body+'</div>';
  const cityNames={
    en:['London','New York','Sortland','Kerkrade'],ru:['Лондон','Нью-Йорк','Сортланн','Керкраде'],de:['London','New York','Sortland','Kerkrade'],
    fr:['Londres','New York','Sortland','Kerkrade'],es:['Londres','Nueva York','Sortland','Kerkrade'],ar:['لندن','نيويورك','سورتلاند','كيركراده'],
    ja:['ロンドン','ニューヨーク','ソルトラン','ケルクラーデ'], 'zh-CN':['伦敦','纽约','苏特兰','凯尔克拉德']
  };
  function flag(code){return '<span aria-hidden="true" class="fs-flag fs-flag-'+code.toLowerCase()+'"></span>';}
  const fox='<span class="fs-fox" aria-hidden="true"></span>';
  function statusBar(){
    return tag('fs-statusbar','<span>15:42 '+ico('shield')+'</span><span><i class="fs-bars"></i>'+ico('wifi')+'<i class="fs-battery">78</i></span>');
  }
  function iconKey(name){return '<span class="fs-key">'+ico(name)+'</span>';}
  function brand(app){
    const tools=app==='VPN'?['plus','apps','router','settings']:['router','help'];
    return tag('fs-appbar',tag('fs-brand',fox+'<span>FoxHole <b>'+app+'</b></span>')+tag('fs-tools',tools.map(key=>iconKey(app!=='VPN' && key==='router'?'guard_router':key)).join('')));
  }
  function dock(copy,onRouter=false,additional=[],current=onRouter?'router':'home'){
    const items=[['home',copy.home],['apps',copy.scenarios],['profiles',copy.profiles]];
    if(onRouter)items.push(['router',copy.routerDock]);
    items.push(...additional,['settings',copy.settings]);
    return tag('fs-dock',items.map(([key,label])=>
      '<span data-fs-key="'+key+'" class="'+(key===current?'fs-dock-current':'')+'"><i>'+
      ico(key==='router'?'guard_router':key)+'</i><small>'+escape(label)+'</small></span>').join(''));
  }
  function row(cls,front,end){
    return tag('fs-row '+cls,'<span>'+front+'</span><span>'+end+'</span>');
  }
  function guardProfileChoice(copy){
    return row('fs-profile',ico('globe')+'VPN: '+escape(copy.testVPN),'<small>Hysteria2</small>'+ico('chevron_down'));
  }
  function guardHome(copy,region,cities){
    return brand('Guard')+tag('fs-map','<svg viewBox="0 0 360 146" preserveAspectRatio="none" aria-hidden="true"><path d="'+data.map+'"/><circle cx="186.06" cy="33.14" r="1.65"/></svg>')+
      tag('fs-guard-status',tag('fs-status-word',escape(copy.noTraffic))+tag('fs-ip',ico('phone')+' <bdi>1.1.1.1</bdi>')+
      tag('fs-location',flag('nl')+' '+escape(region('NL'))+' · '+escape(cities[3])))+
      tag('fs-guard-actions',guardProfileChoice(copy)+
      tag('fs-pair-actions',tag('fs-outline',ico('shield')+'VPN')+tag('fs-outline',ico('player_play')+escape(copy.i2pStart)))+
      tag('fs-outline fs-green',ico('player_play')+escape(copy.start)))+dock(copy);
  }
  function vpnHome(copy,region,cities,hero){
    return brand('VPN')+tag('fs-vpn-content','<canvas class="fs-star-sky" aria-hidden="true"></canvas>'+
      tag('fs-planet-wrap','<canvas width="512" height="512" class="fs-earth"></canvas>'+
        (hero?'<canvas width="320" height="320" class="fs-globe-mesh"></canvas>':'')+
        '<canvas width="512" height="512" class="fs-route"></canvas>'+
        tag('fs-place-label','<span>'+flag(hero?'gb':'no')+' <span class="fs-country">'+escape(region(hero?'GB':'NO'))+'</span></span><span>'+ico('city')+' <span class="fs-city">'+escape(cities[hero?0:2])+'</span></span>'))+
      tag('fs-vpn-status','<b class="fs-phase">'+escape(hero?copy.connecting:copy.idle)+'</b>'+
        tag('fs-tunnel-tag','Hysteria2')+tag('fs-profile-chip',ico('globe')+'VPN: '+escape(copy.testVPN))+(hero?'':tag('fs-scenario',escape(copy.scenario)))))+
      tag('fs-connect-key',ico('player_play'));
  }
  function routerTitle(search){
    return tag('fs-router-title',tag('fs-router-name',ico(search?'router':'guard_router')+'<bdi>FOXHOLE <span class="fs-router-accent">OPENWRT</span></bdi>')+
      tag('fs-tools',(search?['edit']:['plus','settings']).map(iconKey).join('')));
  }
  function searchRouter(copy){
    const guide=escape(copy.findIntro).replace('%1$s','<u>'+escape(copy.guideLink)+'</u>');
    const versions=Array.from(new Set(data.hardware.map(([,v])=>v))).join(', ');
    const brands=new Map();
    for(const [model,,storage] of data.hardware){
      const [brand,...name]=model.split(' ');if(!brands.has(brand))brands.set(brand,[]);
      brands.get(brand).push(escape(name.join(' '))+(storage==='RAM'?'<sup>*</sup>':''));
    }
    return routerTitle(true)+tag('fs-find-body',
      '<fh-router-model state="ready" aria-hidden="true"></fh-router-model>'+
      tag('fs-find-intro',guide)+tag('fs-find-title',escape(copy.supported))+
      tag('fs-find-table',row('',ico('info')+'OpenWrt','<bdi>'+escape(versions)+'</bdi>')+
        Array.from(brands,([brand,models])=>row('',ico('router')+escape(brand),'<bdi>'+models.join(', ')+'</bdi>')).join(''))+
      tag('fs-ram-note','<sup>*</sup> '+escape(copy.ramNote))+tag('fs-outline fs-search-key',escape(copy.findRouter)));
  }
  function pairedRouter(copy){
    return routerTitle(false)+tag('fs-router-overview','<fh-router-model state="paired" aria-hidden="true"></fh-router-model>')+
      tag('fs-router-actions',guardProfileChoice(copy)+
        tag('fs-pair-actions',tag('fs-outline',ico('router')+escape(copy.homeNetwork))+tag('fs-outline',ico('phone')+escape(copy.clients)))+
        tag('fs-outline fs-router-stop',ico('power')+escape(copy.disconnect)))+dock(copy,true);
  }
  function renderPhone(variant,copy,region,cities,hero){
    const guard=variant.startsWith('guard');
    let content;
    if(variant==='guard-main')content=guardHome(copy,region,cities);
    else if(variant==='guard-router') content=tag('fs-router-page',pairedRouter(copy));
    else if(variant==='vpn-main')content=vpnHome(copy,region,cities,hero);
    else content=vpnHome(copy,region,cities,false)+tag('fs-backdrop','')+tag('fs-router-sheet',searchRouter(copy));
    return tag('fs-phone '+(guard?'fs-guard':'fs-vpn'),(hero?statusBar():'')+content);
  }

  const chartSeries=[
    [[48,46,45,46,45,45,44,79,44,46,45,47,45,45,44,45,49,46,44,44,67,45,46,84,45,49,46,45],[26,27,27,25,26,26,26,29,25,25,27,26,26,25,24,27,25,27,26,26,25,26,26,27,26,28,28,28]],
    [[12,15,48,23,18,22,34,14,19,65,30,16,18,28,17,22,44,20,20,31,18,16,21,47,36,23,21,39],[5,7,13,7,10,5,15,9,9,17,10,6,9,11,11,10,16,5,9,13,9,5,12,14,19,7,10,11]],
    [[27,29,50,38,64,47,32,40,83,27,29,28,26,28,30,27,28,30,64,29,28,30,31,28,27,32,29,32]],
    [[34,37,52,38,60,41,37,44,83,38,36,42,38,37,38,40,42,40,62,39,39,38,40,38,42,49,43,42]]
  ];
  function graph(index,title,metric){
    let axes='';
    for(let x=0;x<=330;x+=55)axes+='<path d="M'+x+' 0v72"/>';
    for(let y=0;y<=72;y+=18)axes+='<path d="M0 '+y+'h330"/>';
    const traces=chartSeries[index].map((s,k)=>'<polyline class="'+(k?'fs-secondary-trace':'fs-trace')+'" points="'+s.map((v,i)=>(i*330/(s.length-1)).toFixed(1)+','+(72-v*.72).toFixed(1)).join(' ')+'"/>').join('');
    return tag('fs-chart',tag('fs-chart-title','<b>'+escape(title)+'</b><small>'+metric+'</small>')+
      tag('fs-plot','<span class="fs-y-ticks"><i>100</i><i>50</i><i>0</i></span><svg viewBox="0 0 330 72" preserveAspectRatio="none" aria-hidden="true"><g class="fs-grid">'+axes+'</g>'+traces+'</svg>')+
      tag('fs-x-ticks','<i>00:00</i><i>06:00</i><i>12:00</i><i>18:00</i>'));
  }
  function webPanel(copy){
    const section=(icon,label)=>tag('fs-web-heading',ico(icon)+'<strong>'+escape(label)+'</strong><span>'+ico('chevron_down')+'</span>');
    const server=(country,live)=>tag('fs-server','<b>'+ico('list')+' '+escape(copy.testVPN)+(live?'':' 02')+' '+flag(country)+'</b><span class="'+(live?'fs-state-up':'fs-state-down')+'">'+escape(live?copy.up:copy.stopped)+'</span>'+
      [[copy.rx,live?'1.9 GB':'0 B'],[copy.tx,live?'387 MB':'0 B'],[copy.latency,live?'18 ms':'-'],[copy.ping,live?'21 ms':'-'],[copy.protocol,'Hysteria2']].map(([label,v])=>'<span><small>'+escape(label)+'</small><b>'+v+'</b></span>').join(''));
    return tag('fs-web',tag('fs-web-shell',tag('fs-web-bar',tag('fs-brand',fox+'<bdi>FoxHole <b>OpenWrt</b></bdi>')+tag('fs-tools',['router','globe','home','refresh','settings'].map(iconKey).join('')))+
      section('shield',copy.routerStatus)+tag('fs-period',escape(copy.day)+' '+ico('chevron_down'))+
      tag('fs-charts',graph(0,'WRT','CPU 23% · RAM 38%')+graph(1,'WAN','↓ 142.8 · ↑ 38.6 Mbps')+graph(2,copy.wanChart,'1.1.1.1 · 21 ms')+graph(3,copy.vpnChart,'1.1.1.1 · 18 ms'))+
      section('list',copy.servers)+server('NO',true)+server('US',false)+section('phone',copy.peers)+
      [['phone','iPhone'],['phone','Android'],['computer','Mac']].map(([i,label])=>tag('fs-client',ico(i)+'<bdi>'+label+'</bdi><small>'+escape(copy.inactive)+'</small>')).join('')));
  }

  const deg=Math.PI/180;
  const locations={london:[51.5074,-.1278],nyc:[40.7128,-74.0060]};
  function vector(lat,lon){
    const a=lat*deg,b=lon*deg;return [Math.cos(a)*Math.sin(b),Math.sin(a),Math.cos(a)*Math.cos(b)];
  }
  function transform(v,lat,lon) {
    const a=lat*deg,b=-lon*deg, z=Math.cos(b)*v[2]-Math.sin(b)*v[0];
    return [Math.cos(b)*v[0]+Math.sin(b)*v[2],Math.cos(a)*v[1]-Math.sin(a)*z,Math.sin(a)*v[1]+Math.cos(a)*z];
  }
  function decode(bytes,Type){
    const array=Uint8Array.fromBase64?Uint8Array.fromBase64(bytes):Uint8Array.from(atob(bytes),c=>c.charCodeAt(0));
    return new Type(array.buffer);
  }
  let mesh, staticLand;
  function globeMesh(){
    if(mesh)return mesh;
    const coords=decode(data.sphere.vertex,Int16Array),xyz=new Float32Array(coords.length);
    for(let i=0;i<coords.length;i+=3){
      const length=Math.hypot(coords[i],coords[i+1],coords[i+2]);
      for(let k=0;k<3;k++)xyz[i+k]=coords[i+k]/length;
    }
    mesh={xyz,rotated:new Float32Array(coords.length),indices:decode(data.sphere.triangle,Uint16Array)};
    return mesh;
  }
  function projectedLand(lat,lon) {
    globeMesh();
    const {xyz,rotated,indices}=mesh;
    const cy=Math.cos(-lon*deg),sy=Math.sin(-lon*deg),cp=Math.cos(lat*deg),sp=Math.sin(lat*deg);
    for(let i=0;i<xyz.length;i+=3) {
      const z=cy*xyz[i+2]-sy*xyz[i];
      rotated[i]=cy*xyz[i]+sy*xyz[i+2];rotated[i+1]=cp*xyz[i+1]-sp*z;rotated[i+2]=sp*xyz[i+1]+cp*z;
    }
    const path=new Path2D();
    for(let i=0;i<indices.length;i+=3){
      let prev=indices[i+2]*3, n=0;
      for(let k=i;k<i+3;k++){
        const curr=indices[k]*3,pz=rotated[prev+2],cz=rotated[curr+2];
        if((pz<0)!==(cz<0)){
          const f=pz/(pz-cz),x=rotated[prev]+f*(rotated[curr]-rotated[prev]),y=rotated[prev+1]+f*(rotated[curr+1]-rotated[prev+1]);
          const scale=249/Math.hypot(x,y);path[n++?'lineTo':'moveTo'](256+x*scale,256-y*scale);
        }
        if(cz>=0)path[n++?'lineTo':'moveTo'](256+249*rotated[curr],256-249*rotated[curr+1]);
        prev=curr;
      }
      if(n)path.closePath();
    }
    return path;
  }
  function drawEarth(canvas,layer,colors){
    const c=canvas.getContext('2d');
    c.clearRect(0,0,512,512);c.save();
    c.beginPath();c.arc(256,256,250,0,2*Math.PI);c.clip();c.fillStyle=colors.sea;c.fillRect(0,0,512,512);
    c.globalAlpha=.84;c.fillStyle=colors.land;c.fill(layer);c.globalAlpha=1;
    const shade=c.createRadialGradient(310,155,68,205,265,328);
    shade.addColorStop(0,'#0000');shade.addColorStop(.70,'#0000');shade.addColorStop(1,'#0008');
    c.fillStyle=shade;c.fillRect(0,0,512,512);c.restore();
    c.globalAlpha=.20;c.strokeStyle=colors.land;c.lineWidth=2;c.beginPath();c.arc(256,256,250,0,Math.PI*2);c.stroke();c.globalAlpha=1;
  }

  // Light stays above the northern horizon while the camera turns from London to the Atlantic.
  function globeSun(lat,lon){
    const x=-.49+.18*Math.sin((lon+15)*deg),y=.49+.09*Math.sin(lat*deg);
    return [x,y,Math.sqrt(Math.max(0,1-x*x-y*y))];
  }
  function initMovingGlobe(canvas,onLost){
    if(!canvas)return null;
    const gl=canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'low-power',premultipliedAlpha:true});
    if(!gl)return null;
    const program=gl.createProgram(),buffers=[];
    const lost=e=>{e.preventDefault();onLost();};
    function release(){
      canvas.removeEventListener('webglcontextlost',lost);
      for(const buffer of buffers)gl.deleteBuffer(buffer);gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
    try{
      const vertex=`attribute vec3 point; uniform vec4 camera; varying vec3 normal;
        void main(){float z=camera.x*point.z-camera.y*point.x;
          float x=camera.x*point.x+camera.y*point.z, y=camera.z*point.y-camera.w*z;
          normal=vec3(x,y,camera.w*point.y+camera.z*z);gl_Position=vec4(x*249./256.,y*249./256.,-normal.z,1.);}`;
      const fragment=`precision mediump float; uniform vec3 ink; uniform vec3 sun; varying vec3 normal;
        void main(){if(normal.z<0.)discard;vec3 n=normalize(normal);
          float rim=1.-smoothstep(.02,.28,n.z);
          float light=.65+.43*max(0.,dot(n,sun))+.07*rim;
          gl_FragColor=vec4(min(vec3(1.),ink*light)*.84,.84);}`;
      for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
        const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
        if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){gl.deleteShader(shader);throw Error('Globe shader');}
        gl.attachShader(program,shader);gl.deleteShader(shader);
      }
      gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Globe program');
      gl.useProgram(program);const {xyz,indices}=globeMesh();
      const put=(target,data)=>{const b=gl.createBuffer();buffers.push(b);gl.bindBuffer(target,b);gl.bufferData(target,data,gl.STATIC_DRAW);};
      put(gl.ARRAY_BUFFER,xyz);put(gl.ELEMENT_ARRAY_BUFFER,indices);
      const position=gl.getAttribLocation(program,'point');
      gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,3,gl.FLOAT,false,0,0);
      gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
      const camera=gl.getUniformLocation(program,'camera'),ink=gl.getUniformLocation(program,'ink'),sun=gl.getUniformLocation(program,'sun');
      let shade;
      canvas.addEventListener('webglcontextlost',lost,{once:true});
      return {release,draw(lat,lon,color){
        if(shade!==color){
          const rgb=parseInt(color.slice(1),16);
          gl.uniform3f(ink,((rgb>>16)&255)/255,((rgb>>8)&255)/255,(rgb&255)/255);shade=color;
        }
        const pitch=lat*deg,yaw=-lon*deg;
        gl.uniform3fv(sun,globeSun(lat,lon));
        gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        gl.uniform4f(camera,Math.cos(yaw),Math.sin(yaw),Math.cos(pitch),Math.sin(pitch));
        gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
      }};
    }catch{release();return null;}
  }

  // When WebGL is unavailable, rasterize the same native triangles once on a longitude/latitude atlas.
  // Subsequent camera poses sample that atlas instead of tessellating thousands of projected paths per frame.
  let flatLand;
  function landMask(){
    if(flatLand)return flatLand;
    const {xyz,indices}=globeMesh(),w=768,h=384;
    const surface=document.createElement('canvas');surface.width=w;surface.height=h;
    const ctx=surface.getContext('2d',{willReadFrequently:true}),coords=new Float32Array(xyz.length/3*2);
    for(let i=0,j=0;i<xyz.length;i+=3,j+=2){
      coords[j]=(.5+Math.atan2(xyz[i],xyz[i+2])/(2*Math.PI))*w;
      coords[j+1]=(.5-Math.asin(xyz[i+1])/Math.PI)*h;
    }
    const path=new Path2D();
    for(let i=0;i<indices.length;i+=3){
      const ia=2*indices[i],ib=2*indices[i+1],ic=2*indices[i+2];
      const x=coords[ia],wrap=v=>v+Math.round((x-v)/w)*w;
      const b=wrap(coords[ib]),c=wrap(coords[ic]);
      path.moveTo(x,coords[ia+1]);path.lineTo(b,coords[ib+1]);path.lineTo(c,coords[ic+1]);path.closePath();
    }
    ctx.fillStyle='#fff';
    for(const dx of [-w,0,w]){ctx.setTransform(1,0,0,1,dx,0);ctx.fill(path);}
    const image=ctx.getImageData(0,0,w,h).data,alpha=new Uint8Array(w*h);
    for(let i=0;i<alpha.length;i++)alpha[i]=image[i*4+3];
    flatLand={w,h,alpha};return flatLand;
  }
  function initSoftwareGlobe(canvas){
    const size=192,radius=size*249/512,ctx=canvas.getContext('2d');
    canvas.width=size;canvas.height=size;
    const mask=landMask(),frame=ctx.createImageData(size,size),rays=new Float32Array(size*size*3);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const j=3*(y*size+x),nx=(x+.5-size/2)/radius,ny=(size/2-y-.5)/radius;
      rays[j]=nx;rays[j+1]=ny;rays[j+2]=1-nx*nx-ny*ny>0?Math.sqrt(1-nx*nx-ny*ny):-1;
    }
    return {draw(lat,lon,color){
      const cy=Math.cos(-lon*deg),sy=Math.sin(-lon*deg),cp=Math.cos(lat*deg),sp=Math.sin(lat*deg);
      const [lx,ly,lz]=globeSun(lat,lon);
      const rgb=parseInt(color.slice(1),16),red=(rgb>>16)&255,green=(rgb>>8)&255,blue=rgb&255;
      for(let j=0,i=0;j<rays.length;j+=3,i+=4){
        const dz=rays[j+2];if(dz<0)continue;
        const px=rays[j],py=rays[j+1],wy=cp*py+sp*dz,rz=cp*dz-sp*py;
        const col=Math.min(mask.w-1,Math.floor((.5+Math.atan2(cy*px-sy*rz,sy*px+cy*rz)/(2*Math.PI))*mask.w));
        const row=Math.min(mask.h-1,Math.floor((.5-Math.asin(Math.max(-1,Math.min(1,wy)))/Math.PI)*mask.h));
        const light=.65+.43*Math.max(0,px*lx+py*ly+dz*lz)+.07*(1-smoothStep((dz-.02)/.26));
        frame.data[i]=red*light;frame.data[i+1]=green*light;frame.data[i+2]=blue*light;frame.data[i+3]=.84*mask.alpha[row*mask.w+col];
      }
      ctx.putImageData(frame,0,0);
    }};
  }

  const from=vector(...locations.london),to=vector(...locations.nyc);
  const angle=Math.acos(from.reduce((sum,x,i)=>sum+x*to[i],0));
  const chord=Math.min(1,Math.hypot(...from.map((x,i)=>x-to[i])));
  const route=[];
  for(let i=0;i<=64;i++){
    const t=i/64,a=Math.sin((1-t)*angle)/Math.sin(angle),b=Math.sin(t*angle)/Math.sin(angle);
    const point=from.map((x,j)=>a*x+b*to[j]),lift=1+.043*chord*Math.sin(t*Math.PI);
    route.push(point.map(x=>x*lift));
  }
  const mid=route[32], middle=[Math.asin(mid[1]/Math.hypot(...mid))/deg,Math.atan2(mid[0],mid[2])/deg];
  function cubic(progress,x1,y1,x2,y2){
    if(progress<=0)return 0;if(progress>=1)return 1;
    const value=(t,a,b)=>3*(1-t)*(1-t)*t*a+3*(1-t)*t*t*b+t*t*t;
    let lo=0,hi=1;
    for(let i=0;i<13;i++){const t=(lo+hi)/2;if(value(t,x1,x2)<progress)lo=t;else hi=t;}
    return value((lo+hi)/2,y1,y2);
  }
  function between(a,b,t){return a+(b-a)*t;}
  function demoPose(ms,still){
    const [lat,lon]=locations.london;
    if(still)return {phase:'on',lat:middle[0],lon:middle[1],scale:1,reveal:1};
    const phase=ms<650?'idle':ms<2250?'checking':ms<4000?'connecting':'on';
    if(ms<1250){
      const t=cubic(ms/1250,.22,.30,.24,1);
      return {phase,lat:between(lat-10,lat,t),lon:between(lon+85,lon,t),scale:between(.08,1,t),reveal:0};
    }
    if(ms<4000)return {phase,lat,lon,scale:1,reveal:0};
    const t=cubic((ms-4000)/750,.4,0,.2,1);
    if(t<1)return {phase,lat:between(lat,middle[0],t),lon:between(lon,middle[1],t),scale:1,reveal:t};
    const seconds=(ms-4750)/1000,drift=smoothStep(seconds/2);
    return {phase,lat:middle[0]+.85*drift*Math.sin(seconds*.23),
      lon:middle[1]+2.4*drift*Math.sin(seconds*.16),scale:1,reveal:1};
  }

  function powerPaint(panel,tint,highlighted){
    const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
    const lerp=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
    const hex=c=>'#'+c.map(v=>v.toString(16).padStart(2,'0')).join('');
    const luminance=c=>c.map(v=>v<=10?v/3294.6:((v/255+.055)/1.055)**2.4)
      .reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
    const color=rgb(tint),face=lerp(rgb(panel),color,highlighted ? .18 : .065);
    const f=luminance(face)+.05,i=luminance(color)+.05;
    const ink=Math.max(f,i)/Math.min(f,i)>=4.5?tint:(f/.05>=1.05/f?'#000':'#fff');
    return {ink,top:hex(lerp(face,[255,255,255],.032)),bottom:hex(lerp(face,[0,0,0],.035))};
  }
  const stopGlyph='<svg class="fs-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6H18V18H6Z" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';
  const smoothStep=x=>{const t=Math.min(1,Math.max(0,x));return t*t*(3-2*t);};
  function skyLayout(screen,globe,sky){
    const space=globe.parentElement, status=space.querySelector('.fs-profile-chip');
    const density=.8, top=-44*density, width=Math.min(screen.offsetWidth+16*density,globe.offsetWidth*400/290*1.48);
    const end=status?status.parentElement.offsetTop+status.offsetTop+status.offsetHeight/2:space.offsetHeight;
    const height=Math.ceil(end-top),origin=globe.offsetTop+globe.offsetHeight/2-top, cameraWidth=globe.offsetWidth*400/290;
    sky.style.width=width+'px';sky.style.height=height+'px';sky.style.top=top+'px';
    sky.width=Math.ceil(width*2);sky.height=Math.ceil(height*2);
    const dots=data.stars.map(([px,py,strength,peak,rank])=>({
      x:px*cameraWidth,y:py*cameraWidth,r:(.57+.92*strength)*density,a:.36+.47*strength,peak,rank
    })).filter(p=>width/2+p.x>=-4&&width/2+p.x<=width+4&&origin+p.y>=-4&&origin+p.y<=height+4);
    return {ctx:sky.getContext('2d'),dots,origin,width,height,fx:Math.min(width*.22,48*density),fy:Math.min(height*.29,88*density)};
  }
  function drawSky(sky,seconds,animated,color,heroDepth=false){
    const {ctx,dots,origin,width,height,fx,fy}=sky;
    const angle=.85*deg*Math.sin(seconds*Math.PI/60),ca=Math.cos(angle),sa=Math.sin(angle);
    ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,width,height);ctx.fillStyle=color;
    for(const p of dots){
      const depth=heroDepth && animated ? (p.r-.45)*5 : 0;
      const x=width/2+p.x*ca-p.y*sa+depth*Math.sin(seconds*.14),y=origin+p.x*sa+p.y*ca+depth*.45*Math.sin(seconds*.19);
      const edge=smoothStep(Math.min(x,width-x)/fx)*smoothStep(Math.min(y,height-y)/fy);
      const visible=edge*smoothStep((.22+.40*edge-p.rank)/.13);
      if(visible<=0)continue;
      const distance=Math.abs(seconds%30-p.peak),glow=animated&&p.peak>=0?smoothStep(1-Math.min(distance,30-distance)/1.1):0;
      function dot(radius,alpha){ctx.globalAlpha=alpha;ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill();}
      if(glow>.05){dot(p.r*(1.7+1.4*glow),visible*.16*glow);dot(p.r*(1.3+.7*glow),visible*.24*glow);}
      dot(p.r*(.64+.36*edge+.28*glow),visible*Math.min(1,p.a+.45*glow));
    }
    ctx.globalAlpha=1;
  }
  const valid=['vpn-main','guard-main','vpn-router-full','guard-router','dashboard'];
  class AppScreen extends HTMLElement {
    static get observedAttributes(){return ['variant'];}
    attributeChangedCallback(){if(this.abort)this.render();}
    connectedCallback(){
      if(this.abort)return;this.abort=new AbortController();
      this.isOnscreen=false;this.elapsed=0;this.last=0;this.raf=0;this.nextFrame=0;this.runStart=null;this.skyBeat=-1;
      this.media=matchMedia('(prefers-reduced-motion: reduce)');
      this.media.addEventListener('change',()=>this.motion(),{signal:this.abort.signal});
      document.addEventListener('visibilitychange',()=>this.motion(),{signal:this.abort.signal});
      document.addEventListener('toggle',e=>{if(e.target.tagName==='DIALOG')this.motion();},{capture:true,signal:this.abort.signal});
      this.resize=new ResizeObserver(([e])=>{this.size(e.contentRect.width);this.motion();});this.resize.observe(this);
      for(const event of ['pageshow','focus','resize'])window.addEventListener(event,()=>this.motion(),{signal:this.abort.signal});
      this.visibleObserver=new IntersectionObserver(()=>this.motion());
      this.visibleObserver.observe(this);
      this.observer=new MutationObserver(changes=>{
        if(changes.some(c=>c.attributeName==='lang'))this.render();
        else this.recolor();
        this.motion();
      });
      this.observer.observe(document.documentElement,{attributes:true,attributeFilter:['lang','data-theme','data-palette','data-accent','data-startup']});
      this.render();
    }
    get hero(){return this.id==='hero-phone';}
    size(width){this.style.setProperty('--fs-scale',width/(this.getAttribute('variant')==='dashboard'?1024:360));}
    render(){
      const variant=this.getAttribute('variant');if(!valid.includes(variant))return;
      const lang=document.documentElement.lang||'en';
      this.copy=data.strings[lang]||data.strings.en;
      this.cities=cityNames[lang]||cityNames.en;
      const names=typeof Intl.DisplayNames==='function' ? new Intl.DisplayNames([lang],{type:'region'}) : null;
      this.region=code=>names?.of(code)||code;
      this.gpuGlobe?.release();this.gpuGlobe=null;this.softwareGlobe=null;
      this.innerHTML='<div class="fs-frame">'+(variant==='dashboard'?webPanel(this.copy):renderPhone(variant,this.copy,this.region,this.cities,this.hero))+'</div>';
      const moving=this.querySelector('.fs-globe-mesh');
      if(moving){
        const software=()=>{
          const fallback=document.createElement('canvas');fallback.className=moving.className;moving.replaceWith(fallback);
          this.gpuGlobe=null;this.softwareGlobe=initSoftwareGlobe(fallback);this.heroPose=null;
        };
        this.gpuGlobe=initMovingGlobe(moving,()=>{software();this.recolor();});
        if(!this.gpuGlobe)software();
      }
      this.sky=null;this.skyBeat=-1;this.skyNode=this.querySelector('.fs-star-sky');
      this.phase='';this.size(this.clientWidth);this.recolor();this.motion();
    }
    recolor(){
      const root=document.documentElement.dataset,palette=data.globeColors[root.palette];
      if(palette)this.style.setProperty('--fs-start',palette.connected);else this.style.removeProperty('--fs-start');
      const css=getComputedStyle(this);
      this.colors={
        land:palette?.globeLandTint || (root.theme==='night'?'#6a6a6a':css.getPropertyValue('--fs-land').trim()),
        sea:css.getPropertyValue('--fs-sea').trim(),
        device:palette?.globeDeviceTint || css.getPropertyValue('--muted').trim(),
        server:palette?.globeServerTint || css.getPropertyValue('--text').trim(),
        accent:root.accent ? css.getPropertyValue('--accent').trim() : palette?.globeServerTint || css.getPropertyValue('--accent').trim()
      };
      const earth=this.querySelector('.fs-earth');
      if(!earth)return;
      this.skyColor='color-mix(in srgb, '+css.getPropertyValue('--text').trim()+' 95%, '+css.getPropertyValue('--bg').trim()+')';this.sky=null;this.skyBeat=-1;
      if(this.skyNode)this.skyNode.hidden=root.theme==='light';
      if(this.hero){
        this.heroPose=null;
        drawEarth(earth,new Path2D(),this.colors);
        const panel=css.getPropertyValue('--surface').trim(),tint=css.getPropertyValue('--accent').trim();
        const stop=root.theme==='night'?css.getPropertyValue('--text').trim():root.theme==='light'?'#b3261e':'#ffb4ab';
        this.powerColors=root.theme==='night' && !palette
          ? {start:{ink:'#080808',top:'#ffffff',bottom:'#d7d7d7'},stop:{ink:'#ffffff',top:'#464646',bottom:'#363636'}}
          : {start:powerPaint(panel,tint,false),stop:powerPaint(panel,stop,true)};
        this.drawRoute(this.elapsed);
      }else {
        this.staticEarth=earth;this.staticDirty=true;
      }
    }
    drawRoute(ms){
      const layer=this.querySelector('.fs-route');if(!layer)return;
      const pose=demoPose(ms,this.media.matches), previous=this.heroPose;
      this.heroPose=pose;
      if(!previous || pose.lat!==previous.lat || pose.lon!==previous.lon){
        (this.gpuGlobe||this.softwareGlobe).draw(pose.lat,pose.lon,this.colors.land);
        this.querySelector('.fs-planet-wrap').style.transform='scale('+pose.scale+')';
      }
      const ctx=layer.getContext('2d'), phase=pose.phase;
      if(this.phase!==phase){
        this.phase=phase;
        this.querySelector('.fs-phase').textContent=this.copy[phase];this.querySelector('.fs-vpn-status').dataset.phase=phase;
        const place=this.querySelector('.fs-place-label');
        const origin=phase==='idle';
        place.querySelector('.fs-country').textContent=this.region(origin?'GB':'US');place.querySelector('.fs-city').textContent=this.cities[origin?0:1];
        place.querySelector('.fs-flag').className='fs-flag fs-flag-'+(origin?'gb':'us');
        const key=this.querySelector('.fs-connect-key'),stopping=phase!=='idle',busy=phase==='checking'||phase==='connecting';
        key.dataset.action=stopping?'stop':'start';key.dataset.busy=String(busy);
        key.setAttribute('role','img');
        const action=stopping?(this.copy.powerStop||this.copy.disconnect):(this.copy.powerStart||this.copy.start);
        key.setAttribute('aria-label',action);key.setAttribute('aria-description',this.copy[phase]);key.title=action;
        key.innerHTML=(stopping?stopGlyph:ico('player_play'))+(busy?'<span class="fs-power-dots" aria-hidden="true"><i></i><i></i><i></i></span>':'');
        this.powerDot=-1;
      }
      if(!previous || previous.phase!==phase){
        const key=this.querySelector('.fs-connect-key'),paint=this.powerColors[phase==='idle'?'start':'stop'];
        key.style.setProperty('--fs-power-ink',paint.ink);key.style.setProperty('--fs-power-top',paint.top);key.style.setProperty('--fs-power-bottom',paint.bottom);
      }
      if(phase==='checking'||phase==='connecting'){
        const dot=Math.floor(ms/300)%3;
        if(dot!==this.powerDot){
          this.powerDot=dot;this.querySelectorAll('.fs-power-dots i').forEach((item,i)=>{item.style.opacity=i===dot?'1':'.32';});
        }
      }
      const map=v=>{const p=transform(v,pose.lat,pose.lon);return [256+249*p[0],256-249*p[1],p[2]];};
      const device=map(from),server=map(to),end=64*pose.reveal;
      ctx.clearRect(0,0,512,512);ctx.lineCap='round';
      if(end>0){
        const path=new Path2D();
        for(let i=0;i<=Math.floor(end);i++){const p=map(route[i]);path[i?'lineTo':'moveTo'](p[0],p[1]);}
        if(end<64){
          const k=Math.floor(end),a=map(route[k]),b=map(route[k+1]);path.lineTo(between(a[0],b[0],end-k),between(a[1],b[1],end-k));
        }
        ctx.lineWidth=4.4;ctx.strokeStyle=document.documentElement.dataset.theme==='light'?'#ffffff94':'#00000094';ctx.stroke(path);
        ctx.lineWidth=2.8;ctx.strokeStyle=this.colors.accent;ctx.stroke(path);
        if(end===64 && !this.media.matches){
          const tick=(ms-4750)/1000,travel=(tick*.30)%1;
          const i=Math.floor(64*travel),a=map(route[i]),b=map(route[Math.min(64,i+1)]);
          const f=64*travel-i;ctx.fillStyle=this.colors.server;ctx.beginPath();ctx.arc(between(a[0],b[0],f),between(a[1],b[1],f),3,0,Math.PI*2);ctx.fill();
        }
      }
      if(device[2]>0){ctx.fillStyle=this.colors.device;ctx.beginPath();ctx.arc(device[0],device[1],3.3,0,Math.PI*2);ctx.fill();}
      const place=this.querySelector('.fs-place-label');
      place.hidden=phase!=='on' && phase!=='idle';
      if(phase==='idle'){
        place.style.left=device[0]/512*100+'%';place.style.top=device[1]/512*100+'%';
      }
      if(phase==='on'){
        ctx.fillStyle=this.colors.server;ctx.beginPath();ctx.arc(server[0],server[1],4,0,Math.PI*2);ctx.fill();
        place.style.left=server[0]/512*100+'%';place.style.top=server[1]/512*100+'%';
      }
      if(this.hero && this.clientWidth>0)this.dataset.painted='true';
    }
    skyFrame(now,animated){
      if(!this.skyNode||this.skyNode.hidden)return;
      const beat=Math.floor(now/125);
      if(beat===this.skyBeat && this.sky)return;
      if(!this.sky)this.sky=skyLayout(this.querySelector('.fs-phone'),this.querySelector('.fs-planet-wrap'),this.skyNode);
      this.skyBeat=beat;
      drawSky(this.sky,animated?now/1000%120:0,animated,this.skyColor,this.hero);
    }
    clearFrame(){cancelAnimationFrame(this.raf);clearTimeout(this.nextFrame);this.raf=this.nextFrame=0;}
    motion(){
      if(!this.skyNode&&!this.hero)return;
      const r=this.getBoundingClientRect();
      this.isOnscreen=r.width>0 && r.height>0 && r.bottom>0 && r.right>0 && r.top<innerHeight && r.left<innerWidth;
      const modal=document.querySelector('dialog[open]');
      const available=this.isConnected && this.isOnscreen && !document.hidden && (!modal || this.closest('dialog')===modal) &&
        !['settings','loading'].includes(document.documentElement.dataset.startup);
      if(available && this.staticDirty && this.staticEarth){
        staticLand ||= projectedLand(57,12);drawEarth(this.staticEarth,staticLand,this.colors);this.staticDirty=false;
      }
      if(!this.hero && this.skyNode.hidden){this.clearFrame();this.runStart=null;return;}
      const now=performance.now();
      if(!available || this.media.matches){
        if(this.runStart!==null)this.elapsed=now-this.runStart;
        this.runStart=null;this.last=0;this.clearFrame();
        if(available && this.media.matches){
          if(this.hero){this.elapsed=Math.max(this.elapsed,4750);this.drawRoute(this.elapsed);}
          this.skyFrame(0,false);
        }
        return;
      }
      if(this.runStart!==null)return;
      this.runStart=now-this.elapsed;this.last=0;
      const tick=()=>{
        this.clearFrame();if(this.runStart===null)return;
        const clock=performance.now();
        this.elapsed=clock-this.runStart;
        const ms=this.elapsed,turning=ms<1250 || (ms>=4000 && ms<4750);
        const interval=turning?(this.gpuGlobe?12:32):45;
        if(this.hero && (!this.last || clock-this.last>=interval)){
          this.last=clock;this.drawRoute(ms);
        }
        this.skyFrame(this.elapsed,true);
        if(this.hero){
          this.raf=requestAnimationFrame(tick);
          // Some embedded browsers defer the first compositor callback until a gesture.
          // The same monotonic clock keeps the demo moving on a stationary page.
          this.nextFrame=setTimeout(tick,120);
        }else this.nextFrame=setTimeout(tick,125);
      };
      tick();
    }
    disconnectedCallback(){
      this.gpuGlobe?.release();this.gpuGlobe=null;this.softwareGlobe=null;
      this.abort?.abort();this.abort=null;this.observer?.disconnect();this.resize?.disconnect();this.visibleObserver?.disconnect();this.runStart=null;this.clearFrame();
    }
  }
  if(!customElements.get('fh-app-screen'))customElements.define('fh-app-screen',AppScreen);
})();
