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
    return '<svg class="fs-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(data.icons[name]||paths[name]||paths.globe)+'</svg>';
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
    return row('fs-profile',ico('profiles')+escape(copy.testVPN),'<small>Hysteria2</small>'+ico('chevron_down'));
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
        tag('fs-tunnel-tag','Hysteria2')+tag('fs-profile-chip',escape(copy.testVPN))+(hero?'':tag('fs-scenario',escape(copy.scenario)))))+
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

  // The demo checks URL syntax offline and never resolves user-supplied hosts.
  function demoServiceUrl(raw) {
    const address = raw.trim();
    if (!address || address.length > 2048 || /[\s\x00-\x1f\x7f-\x9f\\?#@]|%0[ad]/i.test(address)) return null;
    let url;
    try { url = new URL(address.includes('://') ? address : 'https://'+address); } catch { return null; }
    const host = url.hostname;
    const tld = host.split('.').at(-1);
    if (url.protocol !== 'https:' || url.port || url.username || url.password || url.href.length > 2048 ||
        data.serviceHosts.includes(host) || host.length > 253 || !host.includes('.') ||
        tld.length < 2 || !/[a-z]/.test(tld) ||
        host.split('.').some(label => !/^[a-z0-9-]{1,63}$/.test(label) || label.startsWith('-') || label.endsWith('-')) ||
        /\.(localhost|local|localdomain|internal|lan|home|arpa|i2p|onion)$/i.test(host)) return null;
    return url.href;
  }

  function customServicesMarkup(s) {
    const button = (op,title,icon='') => '<button type="button" data-service-action="'+op+'">'+
      (icon ? ico(icon) : '')+escape(title)+'</button>';
    return '<div class="fd-custom" hidden>'+
      '<label class="fd-search" hidden>'+escape(s.control_services_search)+
        '<input type="search" autocomplete="off" spellcheck="false"></label>'+
      '<div class="fd-custom-list"></div>'+
      '<div class="fd-custom-edit" hidden><label>'+escape(s.control_services_url)+
        '<input type="url" inputmode="url" dir="ltr" autocomplete="off" autocapitalize="none" spellcheck="false"></label>'+
        '<small>'+escape(s.control_services_notice)+' '+escape(s.demoOffline)+'</small>'+
        '<p role="alert" hidden>'+escape(s.control_services_invalid)+'</p>'+
        '<div class="fd-actions">'+button('cancel',s.control_services_cancel)+button('save',s.control_services_add)+'</div></div>'+
      '<div class="fd-custom-confirm" hidden><strong>'+escape(s.control_services_confirm)+'</strong>'+
        '<bdi dir="ltr"></bdi><div class="fd-actions">'+button('cancel',s.control_services_cancel)+
        button('confirm',s.control_services_delete)+'</div></div>'+
      button('add',s.control_services_add,'plus')+'</div>';
  }

  function githubRelease(value) {
    const owner='[a-zA-Z0-9][a-zA-Z0-9-]{0,38}', repo='[a-zA-Z0-9_.-]{1,100}';
    const path=owner+'/'+repo;
    return new RegExp('^https://(?:github\\.com/'+path+'|api\\.github\\.com/repos/'+path+'/releases/latest)/?$','i').test(value);
  }

  function validSourceAddress(value, router, guard, apk) {
    if (!value) return true;
    if (router) {
      if (!value.startsWith('https://') || value.length>256) return false;
      const [host,...parts]=value.slice(8).split('/');
      const labels=host.split('.');
      return labels.length>=2 && /^[a-z]{2,63}$/.test(labels.at(-1)) &&
        !/\.(local|localhost|lan|internal|home|onion|invalid)$/.test(host) &&
        labels.every(label=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)) &&
        (host!=='github.com'||parts.length===2) &&
        parts.every(part=>/^[A-Za-z0-9_-][A-Za-z0-9._-]{0,63}$/.test(part));
    }
    if (!/^https:\/\//i.test(value) || value.length>2048 || /[\s\\?#@]|%(?:00|2e|2f|5c)/i.test(value) ||
        value.split('/').some(part=>part==='.'||part==='..')) return false;
    try {
      const url=new URL(value);
      const host=url.hostname, tld=host.split('.').at(-1);
      if (url.port || host.length>253 || !host.includes('.') || tld.length<2 || !/[a-z]/.test(tld) ||
          /\.(local|localhost|lan|internal|home|onion|invalid|localdomain|arpa|i2p)$/.test(host) ||
          host.split('.').some(label=>!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))) return false;
      if (!guard && (value.includes('%') || value.slice(8).includes('//') || !/^[a-zA-Z0-9._~/-]+$/.test(url.pathname) ||
          apk&&url.pathname.endsWith('/'))) return false;
      if (guard && apk && /^(?:api\.)?github\.com$/.test(host)) return githubRelease(value);
      return !apk || url.pathname!=='/';
    } catch { return false; }
  }

  // This in-memory example never requests URLs or accepts credentials.
  function showSourceEditor(owner) {
    const s=owner.copy, state=owner.state;
    const router=owner.app==='router', guard=owner.app==='guard';
    const title=router?s.router_sources_title:guard?s.cli_updates_sources_title:s.vpn_sources_title;
    const reset=guard?s.cli_updates_sources_reset:s.vpn_sources_reset;
    const invalid=router?s.router_sources_invalid:guard?s.cli_updates_app_failed_blocked:s.vpn_sources_invalid;
    const close=router?s.router_sources_close:guard?s.cli_common_no_cancel:s.vpn_sources_cancel;
    const useApk=!router && !state.fdroid;
    const help=router?s.router_sources_help:guard?s.cli_updates_sources_note:s.vpn_sources_help;
    const dialog=document.createElement('dialog');
    dialog.className='fd-source-editor';
    dialog.setAttribute('aria-label',title);
    const field=(id,text)=>'<section>'+
      (guard?'<button type="button" data-fd-edit="'+id+'" aria-expanded="false"><span>'+escape(text)+
        '</span><bdi></bdi><i aria-label="'+escape(s.cli_updates_sources_change)+'"></i></button>':'')+
      '<div '+(guard?'hidden':'')+'><label>'+(guard?'repo':escape(text))+
      '<input type="url" dir="ltr" inputmode="url" autocomplete="off" aria-label="'+escape(text)+'" '+
      'spellcheck="false" autocapitalize="none" placeholder="GitHub" maxlength="'+(router?256:2048)+'" data-fd-url="'+id+'"></label>'+
      '<bdi class="fd-confirm-url" dir="ltr" hidden></bdi>'+
      (router?'':'<button type="button" data-fd-reset="'+id+'">'+escape(reset)+'</button>')+
      (guard&&id==='apk'?'<div data-fd-token hidden>token · ••••••••</div>':'')+'</div></section>';
    const toggle=(id,label)=>'<label class="fd-line"><span>'+escape(label)+'</span><input type="checkbox" role="switch" data-fd-toggle="'+id+'"></label>';
    dialog.innerHTML='<strong>'+escape(title)+'</strong><div class="fd-source-scroll"><p>'+escape(s.demoOffline)+'</p>'+
      '<p data-fd-note>'+escape(help)+'</p>'+
      (guard?toggle('check',s.cli_updates_check)+toggle('auto',s.cli_updates_auto):'')+
      (router?field('base',s.router_sources_package):'')+
      (useApk&&!guard?field('apk',s.vpn_sources_apk)+'<small>'+escape(s.vpn_sources_apk_help)+'</small>':'')+
      field('db',router?s.router_sources_db:guard?s.dbTitle:s.vpn_sources_database)+
      (useApk&&guard?field('apk',s.cli_updates_app):'')+
      (router?'<button type="button" data-fd-reset="all">'+escape(s.router_sources_reset)+'</button>':'')+
      '<p role="alert" hidden>'+escape(invalid)+'</p></div>'+
      '<div class="fd-source-footer"><button type="button" data-fd-close></button><button type="button" data-fd-save></button></div>';
    const get=q=>dialog.querySelector(q), inputs=[...dialog.querySelectorAll('[data-fd-url]')];
    for(const input of inputs) input.value=state.sources[input.dataset.fdUrl]||'';
    const check=get('[data-fd-toggle="check"]'), auto=get('[data-fd-toggle="auto"]');
    if (check) { check.checked=state.sources.check; auto.checked=state.sources.auto; }
    const save=get('[data-fd-save]'), cancel=get('[data-fd-close]');
    let review=false;
    function render() {
      let valid=true, changed=false;
      for (const input of inputs) {
        const id=input.dataset.fdUrl;
        input.readOnly=review;
        const ok=validSourceAddress(input.value,router,guard,id==='apk');
        const section=input.closest('section'), summary=section.querySelector('.fd-confirm-url');
        input.hidden=review;
        summary.hidden=!review;
        summary.textContent=review?(input.value||'GitHub'):'';
        if (guard) {
          const edit=section.querySelector('[data-fd-edit]'), expanded=edit.getAttribute('aria-expanded')==='true';
          edit.querySelector('bdi').textContent=input.value||s.cli_updates_sources_official;
          edit.querySelector('i').innerHTML=ico(expanded?'check':'edit');
          edit.nextElementSibling.hidden=!expanded;
        }
        input.setAttribute('aria-invalid',String(!ok));
        if (!ok) valid=false;
        if (input.value!==state.sources[id]) changed=true;
        if (guard && id==='apk') get('[data-fd-token]').hidden=!githubRelease(input.value);
      }
      if (check) {
        auto.disabled=!check.checked;
        if(!check.checked)auto.checked=false;
      }
      get('[role=alert]').hidden=valid;
      get('[data-fd-note]').textContent=review?(router?s.router_sources_confirm:s.vpn_sources_confirm):help;
      if(!router)dialog.querySelectorAll('[data-fd-reset], small').forEach(item=>item.hidden=review);
      if(router)get('[data-fd-reset]').hidden=review||!inputs.some(input=>input.value);
      cancel.textContent=review?s.router_sources_back:close;
      save.disabled=!valid || (!guard&&!changed);
      save.textContent=router?(review?s.router_sources_apply:s.router_sources_review):guard?s.cli_prof_config_save_action:review?s.vpn_sources_save:s.vpn_sources_review;
    }
    dialog.addEventListener('input',render);
    dialog.addEventListener('click',event=>{
      event.stopPropagation();
      const button=event.target.closest('button');
      if(!button||button.disabled)return;
      if (button.hasAttribute('data-fd-edit')) {
        const expanded=button.getAttribute('aria-expanded')==='true';
        button.setAttribute('aria-expanded',String(!expanded));
        render();
        if(!expanded)button.nextElementSibling.querySelector('input').focus();
      } else if (button===cancel) {
        if(review){review=false;render();return;}
        dialog.close();
      } else if (button===save) {
        if(!guard&&!review){review=true;render();get('.fd-source-scroll').scrollTop=0;return;}
        for(const input of inputs)state.sources[input.dataset.fdUrl]=input.value;
        if(check){state.sources.check=check.checked;state.sources.auto=auto.checked;}
        dialog.close();
      } else if (!review) {
        for(const input of inputs)if(['all',input.dataset.fdUrl].includes(button.dataset.fdReset))input.value='';
        render();
      }
    });
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    owner.append(dialog);
    render();
    dialog.showModal();
  }

  function duration(s,time) {
    if(!time)return s.control_default;
    const total=Number(time[0])*60+Number(time[1]);
    return s.control_duration.replace('%1$d',Math.floor(total/60)).replace('%2$d',total%60);
  }

  function showInterval(owner) {
    const s=owner.copy, state=owner.state;
    const dialog=document.createElement('dialog');
    dialog.className='fd-source-editor';
    dialog.setAttribute('aria-label',s.control_interval);
    const radio=(id,label)=>'<label class="fd-choice"><input type="radio" name="cadence" value="'+id+'">'+escape(label)+'</label>';
    const numeric=(id,label)=>'<label>'+escape(label)+'<input type="text" inputmode="numeric" autocomplete="off" dir="ltr" '+
      'placeholder="00" data-fd-time="'+id+'"></label>';
    dialog.innerHTML='<strong>'+escape(s.control_interval)+'</strong><div class="fd-source-scroll">'+
      radio('default',s.control_default)+radio('custom',s.control_custom)+
      '<div class="fd-duration">'+numeric('hours',s.control_hour_label)+numeric('minutes',s.control_minute_label)+'</div>'+
      '<p role="status"></p><small>'+escape(s.control_background)+'</small></div>'+
      '<div class="fd-source-footer"><button type="button" data-fd-close>'+escape(s.control_services_cancel)+'</button>'+
      '<button type="button" data-fd-save>'+escape(s.control_save)+'</button></div>';
    const get=q=>dialog.querySelector(q), custom=get('[value=custom]'), save=get('[data-fd-save]');
    const fields=[...dialog.querySelectorAll('[data-fd-time]')];
    (state.interval?custom:get('[value=default]')).checked=true;
    fields.forEach((input,i)=>{input.value=state.interval?.[i]??'';});
    function render() {
      const values=fields.map(input=>input.value);
      const minutes=Number(values[0])*60+Number(values[1]);
      const valid=values.every(value=>/^[0-9]{0,2}$/.test(value)) && minutes>0;
      get('.fd-duration').hidden=!custom.checked;
      get('[role=status]').textContent=!custom.checked?'':valid?duration(s,values):s.control_range;
      get('small').hidden=!custom.checked||!valid||minutes>=15;
      save.disabled=custom.checked&&!valid;
      fields.forEach(input=>input.setAttribute('aria-invalid',String(custom.checked&&!valid&&input.value!=='')));
    }
    dialog.addEventListener('input',e=>{
      render();
      if(e.target===custom && custom.checked)fields[0].focus();
      if(e.target===fields[0] && /^[0-9]{2}$/.test(e.target.value))fields[1].focus();
    });
    dialog.addEventListener('keydown',e=>{
      if(e.key==='Backspace'&&e.target===fields[1]&&!fields[1].value){e.preventDefault();fields[0].focus();}
      if(e.key==='Enter'&&!e.isComposing){e.preventDefault();if(e.target===fields[0])fields[1].focus();else save.click();}
    });
    dialog.addEventListener('click',e=>{
      e.stopPropagation();
      if(e.target===save&&!save.disabled){
        state.interval=custom.checked?fields.map(input=>Number(input.value)):null;
        owner.update();dialog.close();
      }else if(e.target===get('[data-fd-close]'))dialog.close();
    });
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    owner.append(dialog);render();dialog.showModal();
    if(custom.checked)fields[0].focus();
  }

  function intervalMarkup(s) {
    return '<div class="fd-interval"><label class="fd-line"><span>'+escape(s.control_interval)+'</span>'+
      '<button type="button" data-fd-interval></button></label><small>'+escape(s.control_interval_info)+'</small></div>';
  }

  // Illustrative samples only. Missing buckets and measured zeros are distinct.
  const sampleBytes = [14,8,4,0,null,null,11,42,30,53,66,45,18,37,29,56,78,63,32,28,16,40,27,12,9,5,11,18,38,12];
  const sampleMinutes = [32,25,11,14,null,null,37,55,43,60,51,36,39,54,50,59,60,43,58,32,29,43,60,42,19,24,25,55,34,31];
  const statsWindows = {day:24,week:7,month:30,all:30};
  const statsIcons = {module:'zapret2',ai:'ai_chip',stats:'stats'};

  function statsMarkup(s) {
    return '<button class="fd-stats-open" type="button" data-fd-page="stats"></button>'+
      '<label class="fd-line fd-dock-pin"><i></i><span>'+escape(s.cli_stats_set_show_in_dock)+'</span>'+
        '<input type="checkbox" role="switch" data-fd-pin></label>'+
      '<div class="fd-sheet fd-stats-page" hidden>'+
        '<div class="fd-chart-header"><div class="fd-title"></div><div class="fd-chart-tools">'+
          '<select data-fd-period aria-label="'+escape(s.cli_stats_key_range)+'"></select>'+
          '<button type="button" data-fd-delete-stats>'+ico('trash')+'</button>'+
          '<button type="button" data-fd-storage>'+ico('settings')+'</button></div></div>'+
        '<small>'+escape(s.demoOffline)+'</small><div class="fd-stats-empty" role="status"></div>'+
        '<div class="fd-guard-stats">'+
          '<label class="fd-line"><span>'+escape(s.stats_simple)+'</span><input type="checkbox" role="switch" checked data-fd-simple></label>'+
          '<strong>'+escape(s.cli_stats_overview_title)+'</strong><div class="fd-timeline"></div>'+
          '<div class="fd-step"><button type="button" data-fd-step="-1" aria-label="'+escape(s.stats_previous)+'">'+ico('ai_next')+
          '</button><bdi></bdi><button type="button" data-fd-step="1" aria-label="'+escape(s.stats_next)+'">'+ico('ai_next')+'</button></div>'+
          '<div class="fd-stats-point" role="status"></div><small>'+escape(s.stats_legend)+'</small>'+
        '</div><div class="fd-vpn-stats"></div>'+
      '</div>';
  }

  function statsDialog(owner, deleting) {
    const s=owner.copy, state=owner.state, guard=owner.app==='guard';
    const label=key=>s[(guard?'stats_':'vpn_traffic_')+key];
    const title=deleting?(guard?s.cli_stats_clear_all:s.vpn_traffic_delete_title):label('retention');
    const dialog=document.createElement('dialog');
    dialog.className='fd-source-editor fd-stats-dialog';
    dialog.setAttribute('aria-label',title);
    const options=['session','day','week','month','forever','custom'];
    dialog.innerHTML='<strong>'+escape(title)+'</strong><div class="fd-source-scroll">'+
      (deleting?'<p>'+escape(guard?s.stats_confirm_delete:s.vpn_traffic_delete_note)+'</p>':
        '<select aria-label="'+escape(title)+'">'+options.map(key=>'<option value="'+key+'">'+escape(label(key))+'</option>').join('')+'</select>'+
        '<label>'+escape(guard?s.stats_days_range:s.vpn_traffic_days)+
        '<input inputmode="numeric" autocomplete="off" type="text" dir="ltr"></label><small></small>')+
      '</div><div class="fd-source-footer"><button type="button" data-fd-close>'+escape(s.control_services_cancel)+'</button>'+
      '<button type="button" data-fd-save>'+escape(deleting?label('delete'):guard?s.control_save:s.vpn_traffic_save)+'</button></div>';
    const choice=dialog.querySelector('select'), input=dialog.querySelector('input'), save=dialog.querySelector('[data-fd-save]');
    function validate() {
      const custom=choice.value==='custom', next=choice.value;
      const invalid=custom && (!/^[0-9]{1,3}$/.test(input.value)||Number(input.value)<1||Number(input.value)>365);
      input.parentElement.hidden=!custom;
      input.setAttribute('aria-invalid',String(invalid && input.value!==''));
      save.disabled=invalid || next===state.keep && (!custom || Number(input.value)===state.keepDays);
      dialog.querySelector('small').textContent=next==='session' ?
        (guard?s.stats_session_confirm:s.vpn_traffic_session_note) : guard?'':s.vpn_traffic_consent;
      if (!guard && state.keep!=='session') {
        const count=next==='custom'?Number(input.value):({day:1,week:7,month:30,forever:Infinity,session:0})[next];
        if (count<state.keepDays) dialog.querySelector('small').append(' '+s.vpn_traffic_prune_note);
      }
    }
    if (choice) {
      choice.value=state.keep;
      input.value=state.keep==='custom'?String(state.keepDays):'';
      dialog.addEventListener('input',validate);
      validate();
    }
    dialog.addEventListener('click',event=>{
      event.stopPropagation();
      if (event.target.hasAttribute('data-fd-close')) return dialog.close();
      if (event.target!==save || save.disabled || state!==owner.state) return;
      if (deleting) state.noHistory=true;
      else {
        const prev=state.keep, next=choice.value;
        state.keep=next;
        state.keepDays=next==='custom'?Number(input.value):({day:1,week:7,month:30,forever:Infinity,session:1})[next];
        state.sampleDays=Math.min(state.sampleDays,state.keepDays);
        if (prev!=='session' && next==='session' || !guard && prev==='session' && next!=='session') state.noHistory=true;
      }
      owner.update();
      dialog.close();
    });
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    owner.append(dialog);
    dialog.showModal();
  }

  function vpnTraffic(owner) {
    const {state, copy:s}=owner;
    const count=Math.min(state.sampleDays,state.period==='day'?1:statsWindows[state.period]);
    const stamp=new Intl.DateTimeFormat(document.documentElement.lang,{dateStyle:'short',timeZone:'UTC'});
    const last=Date.UTC(2026,10,30), first=last-(count-1)*86400000;
    const units=new Intl.NumberFormat(document.documentElement.lang,{style:'unit',unit:'megabyte'});
    const section=part=>{
      const sizes=sampleBytes.slice(-count).map((n,i)=>n===null?null:[n*4+(part==='app'?3:0),n+(i%2)]);
      const peak=Math.max(...sizes.map(v=>v?v[0]+v[1]:0),1);
      const totals=[0,1].map(index=>sizes.reduce((sum,row)=>sum+(row?.[index]||0),0));
      const bars=count===1?'':'<div class="fd-vpn-bars" aria-hidden="true">'+sizes.map(row=>
        '<i>'+(row?row.map(n=>'<i style="height:'+(100*n/peak)+'%"></i>').join(''):'')+'</i>').join('')+'</div>';
      return '<section><strong>'+escape(s['vpn_traffic_'+part])+'</strong>'+bars+
        '<small class="fd-traffic-dates"><bdi>'+stamp.format(first)+'</bdi>'+(count>1?'<bdi>'+stamp.format(last)+'</bdi>':'')+'</small>'+
        ['received','sent','total'].map((key,i)=>{
          const value=i===2?totals[0]+totals[1]:totals[i];
          const track=count===1 && i!==2?'<i class="fd-track"><i style="width:'+(100*value/Math.max(...totals,1))+'%"></i></i>':'';
          return '<div class="fd-metric fd-'+key+'"><span>'+escape(s['vpn_traffic_'+key])+'</span><bdi>'+
            units.format(value)+'</bdi></div>'+track;
        }).join('')+'<small>'+escape(s['vpn_traffic_'+part+'_note'])+'</small></section>';
    };
    return '<small>'+escape(state.keep==='session'?s.vpn_traffic_session_note:s.vpn_traffic_period_note)+'</small>'+
      section('tunnel')+section('app');
  }

  function chartSize(bytes) {
    if (bytes<1024) return bytes+'B';
    if (bytes<1048576) return (bytes/1024).toFixed(0)+'KB';
    if (bytes<1073741824) return (bytes/1048576).toFixed(1)+'MB';
    return (bytes/1073741824).toFixed(2)+'GB';
  }
  function chartTime(minutes) {
    return [Math.floor(minutes/60),minutes%60,0].map(n=>String(n).padStart(2,'0')).join(':');
  }
  function chartScale(value) {
    let unit=1;
    while (value>5*unit) unit*=10;
    return value<=unit?unit:value<=2*unit?2*unit:5*unit;
  }

  function renderTimeline(owner) {
    const state=owner.state, s=owner.copy;
    const hourly=state.period==='day' || state.period==='all' && state.sampleDays===1;
    const count=hourly ? 24 : state.period==='all'?state.sampleDays:statsWindows[state.period];
    state.bucket=Math.min(count-1,state.bucket);
    const lang=document.documentElement.lang;
    const end=Date.UTC(2026,11,1);
    const dates=Array.from({length:count},(_,i)=>new Date(end-(count-i)*(hourly?1:24)*3600000));
    const stamp=new Intl.DateTimeFormat(lang,{dateStyle:'short',timeStyle:'short',timeZone:'UTC'});
    const tick=new Intl.DateTimeFormat(lang,hourly?{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'UTC'}:
      {day:'numeric',month:'short',timeZone:'UTC'});
    const series=samples=>hourly?samples.slice(0,24):samples.slice(-count).map((x,i)=>i<count-state.sampleDays?null:x);
    const traffic=series(sampleBytes).map(x=>x===null?null:x*1048576*(hourly?1:12));
    const minutes=series(sampleMinutes).map(x=>x===null?null:x*(hourly?1:24));
    const route=ratio=>traffic.map(x=>x===null?null:Math.round(x*ratio));
    const indices=hourly?[0,4,8,12,16,20,23]:count===30?[0,5,10,15,20,25,29]:
      Array.from({length:Math.min(7,count)},(_,i)=>Math.round(i*(count-1)/Math.min(6,count-1)));
    const rows=[{title:s.stats_total,series:[traffic],format:chartSize,inks:['traffic']},
      {title:s.stats_elapsed,series:[minutes],format:chartTime,inks:['time'],max:hourly?60:1440,note:s.stats_observed_note}];
    if (!state.simple) rows.push({title:s.stats_routes,series:[route(.72),route(.18)],inks:['vpn','tor'],format:chartSize,
      labels:['VPN','Tor'],note:s.stats_routes_note});
    const sum=values=>values.reduce((a,b)=>a+(b||0),0);
    const detail=(row,i)=>row.series.map((values,lane)=>(row.labels?.[lane] || row.title)+' '+
      (values[i]===null?'—':row.format(values[i]))).join(' · ');
    const line=owner.querySelector('.fd-timeline');
    line.innerHTML='<small>'+escape(hourly?s.stats_hourly:s.stats_daily)+'</small>'+
      (state.period==='all'?'<small>'+escape(s.stats_retained)+'</small>':'')+
      (!hourly && count>state.sampleDays?'<small>'+escape(s.cli_stats_retention_short_note)+'</small>':'')+
      '<small>'+escape(s.stats_last.replace('%1$s',stamp.format(end-60000)))+'</small>'+
      rows.map(row=>{
        const max=row.max||chartScale(Math.max(...row.series.flat()));
        const total=row.series.map((values,i)=>(row.labels?row.labels[i]+' ':'')+row.format(sum(values))).join(' · ');
        const bars=dates.map((_,i)=>'<i class="fd-slot'+(indices.includes(i)?' fd-gridline':'')+'">'+
          row.series.map((values,lane)=>values[i]===null?'':'<i class="fd-bar fd-ink-'+row.inks[lane]+
            (values[i]===0?' fd-zero':'')+'" style="height:'+(100*values[i]/max)+'%"></i>').join('')+'</i>').join('');
        return '<div class="fd-metric"><strong>'+escape(row.title)+'</strong><bdi>'+total+'</bdi></div>'+
          '<small><bdi>0 – '+row.format(max)+'</bdi></small>'+
          '<div class="fd-plot">'+bars+'<input type="range" min="0" max="'+(count-1)+'" value="'+state.bucket+
            '" aria-label="'+escape(row.title)+'" data-fd-cursor></div>'+
          '<div class="fd-ticks">'+indices.map((i,j)=>'<bdi class="'+(j%2?'fd-minor-tick':'')+'" style="inset-inline-start:'+
            ((i+.5)/count*100)+'%">'+escape(tick.format(dates[i]))+'</bdi>').join('')+'</div>'+
          (row.note?'<small>'+escape(row.note)+'</small>':'');
      }).join('');
    const step=owner.querySelector('.fd-step');
    owner.selectBucket=index=>{
      if (index<0 || index>=count) return;
      state.bucket=index;
      const when=stamp.format(dates[index]);
      step.querySelector('bdi').textContent=when;
      step.querySelector('[data-fd-step="-1"]').disabled=index===0;
      step.querySelector('[data-fd-step="1"]').disabled=index===count-1;
      const items=rows.map(row=>detail(row,index));
      owner.querySelector('.fd-stats-point').textContent=items.join(' · ');
      line.querySelectorAll('[data-fd-cursor]').forEach((control,i)=>{
        control.value=index;
        control.setAttribute('aria-valuetext',when+' · '+items[i]);
        control.parentElement.querySelector('.fd-cursor')?.classList.remove('fd-cursor');
        control.parentElement.children[index].classList.add('fd-cursor');
      });
    };
    owner.selectBucket(state.bucket);
  }

  const retentionChoices = ['ml_session', 'ml_week', 'ml_month', 'ml_custom'];

  // Fixed public examples only. All changes belong to this Guard preview.
  function applyExample(owner,fields) {
    const state=owner.state;
    if ('stats.simple' in fields) state.simple=fields['stats.simple'];
    if ('stats.window' in fields) {
      state.period=fields['stats.window'];
      state.bucket=statsWindows[state.period]-1;
    }
    if ('stats.dock' in fields) {
      if (fields['stats.dock']) state.pinned.add('stats');
      else state.pinned.delete('stats');
    }
    if ('ui.hideHints' in fields) state.hideHints=fields['ui.hideHints'];
    if ('ui.pixelArt' in fields) state.pixelArt=fields['ui.pixelArt'];
    if ('zapret.preset' in fields) {
      state.preset=fields['zapret.preset']==='sni_mid'?'sni':'header';
      state.pending=null;
    }
    if ('zapret.home' in fields) state.revealed=fields['zapret.home'];
    if ('zapret.intervalMinutes' in fields) {
      const minutes=Number(fields['zapret.intervalMinutes']), h=Math.min(99,Math.floor(minutes/60));
      state.interval=[h,minutes-h*60];
    }
    owner.update();
  }

  function showAddonCatalog(owner) {
    if(owner.app!=='guard' || owner.querySelector('.fd-catalog[open]'))return;
    const s=owner.copy, state=owner.state;
    const examples=data.addonExamples;
    const installed=state.installedExamples??=new Map([['simple-stats',false]]);
    const labels={
      'stats.simple':s.addon_catalog_simple,'stats.window':s.addon_catalog_window,
      'stats.dock':s.addon_catalog_stats_dock,'ui.hideHints':s.settings_hide_hints,
      'ui.pixelArt':s.addon_catalog_font,'zapret.preset':s.direct_manual,
      'zapret.home':s.ml_show_home,'zapret.intervalMinutes':s.addon_catalog_interval,
    };
    const choices={
      'stats.window':{day:s.stats_day,week:s.stats_week,month:s.stats_month,all:s.stats_all},
      'zapret.preset':{tls_header:s.direct_header,sni_mid:s.direct_sni},
    };
    const dialog=document.createElement('dialog');
    dialog.className='fd-source-editor fd-catalog';
    dialog.innerHTML='<div class="fd-cat-head"><strong tabindex="-1"></strong><button type="button" data-cat="refresh">'+
      ico('refresh')+'</button><button type="button" data-cat="back">×</button></div>'+
      '<div class="fd-cat-demo"><bdi>'+escape(s.demoLabel)+'</bdi>'+escape(s.demoOffline)+'</div>'+
      '<div class="fd-cat-notice" role="status" aria-atomic="true"></div><div class="fd-source-scroll"></div>'+
      '<div class="fd-source-footer"></div>';
    const get=q=>dialog.querySelector(q), title=get('strong'), body=get('.fd-source-scroll');
    const footer=get('.fd-source-footer'), notice=get('[role=status]'), refresh=get('[data-cat=refresh]');
    const caption=(node,label)=>{node.title=label;node.setAttribute('aria-label',label);};
    caption(refresh,s.addon_catalog_refresh);
    const button=(action,label,icon,id='',compact=false,accessible=label)=>
      '<button type="button" data-cat="'+action+'" data-id="'+escape(id)+'" aria-label="'+escape(accessible)+'"'+
      (compact?' title="'+escape(label)+'"':'')+'>'+(icon?ico(icon):'')+
      (compact?'':'<span>'+escape(label)+'</span>')+'</button>';
    const origin=(item,local)=>'<small>'+(local?escape(s.addon_catalog_local)+' · ':'')+
      escape(s.demoLabel)+' · <bdi>v'+item.version+'</bdi></small>';
    const name=item=>'<bdi>'+escape(item.title)+'</bdi>';
    const phrase=key=>s['addon_catalog_'+key].replace('%1$s',current.title);
    let view='list', current, draft;
    function page(key,label,icon,content,actions,message='') {
      view=key;
      dialog.dataset.view=key;
      refresh.hidden=key!=='list';
      caption(get('[data-cat=back]'),key==='list'?s.router_sources_close:s.cli_common_no_cancel);
      title.innerHTML=ico(icon)+'<span>'+escape(label)+'</span>';
      dialog.setAttribute('aria-label',label+' · '+s.demoLabel);
      notice.textContent=message;
      body.innerHTML=content;
      footer.innerHTML=actions;
      body.scrollTop=0;
      if(dialog.open)title.focus({preventScroll:true});
    }
    function list(message='') {
      const active=examples.filter(item=>installed.has(item.id));
      const available=examples.filter(item=>!installed.has(item.id));
      function group(heading,items,added) {
        return '<h4>'+escape(heading)+'</h4>'+(items.length?items.map(item=>{
          const info=name(item)+origin(item,installed.get(item.id));
          const edit='<button type="button" data-cat="edit" data-id="'+escape(item.id)+'">'+info+'</button>';
          const check=s.addon_catalog_check_item.replace('%1$s',item.title);
          const remove=s.addon_catalog_remove_item.replace('%1$s',item.title);
          return '<div class="fd-cat-item">'+(added?
            edit+button('refresh',check,'refresh',item.id,true)+button('remove',remove,'trash',item.id,true):
            '<div>'+info+'</div>'+button('install',s.addon_catalog_install,'update',item.id,false,
              s.addon_catalog_install+' · '+item.title))+'</div>';
        }).join(''):'<small>'+escape(s.addon_catalog_empty)+'</small>');
      }
      page('list',s.direct_extras,'link','<p>'+escape(s.addon_catalog_scope)+'</p>'+
        group(s.addon_catalog_installed,active,true)+group(s.addon_catalog_available,available,false),
        button('import',s.addon_catalog_import,'import'),message);
    }
    function picker() {
      const entries=examples.map(item=>button('preview',item.id+'.json','import',item.id)).join('');
      page('picker',s.addon_catalog_import,'import','<p>'+escape(s.addon_catalog_scope)+'</p>'+
        '<div class="fd-cat-files">'+(entries||escape(s.addon_catalog_empty))+'</div>',
        button('back',s.cli_common_no_cancel));
    }
    function fields(editing) {
      const rows=Object.entries(draft).map(([key,value])=>{
        const options=choices[key], label=escape(labels[key]);
        if (!editing) {
          const shown=options?options[value]:typeof value==='boolean'?(value?s.cli_common_on:s.cli_common_off):value;
          return '<div class="fd-cat-value"><span>'+label+'</span><bdi>'+escape(shown)+'</bdi></div>';
        }
        const attr=' data-cat-field="'+escape(key)+'"';
        let control;
        if (options) control='<select'+attr+'>'+Object.entries(options).map(([code,word])=>
          '<option value="'+code+'"'+(value===code?' selected':'')+'>'+escape(word)+'</option>').join('')+'</select>';
        else if (key==='zapret.intervalMinutes') control='<input type="text" dir="ltr" inputmode="numeric" autocomplete="off" '+
          'maxlength="12" placeholder="1–6039" value="'+escape(value)+'"'+attr+'>';
        else control='<input type="checkbox" role="switch"'+attr+(value?' checked':'')+'>';
        return '<label class="fd-line"><span>'+label+'</span>'+control+'</label>';
      });
      return '<div class="fd-cat-fields">'+rows.join('')+'</div>';
    }
    function review(importing) {
      const label=importing?s.addon_catalog_import:s.direct_apply;
      const note=importing?s.addon_catalog_local_review:s.addon_catalog_edit;
      const cancel=button('back',s.cli_common_no_cancel);
      page(importing?'preview':'edit',label,importing?'import':'settings',
        '<div class="fd-cat-id">'+name(current)+origin(current,importing||installed.get(current.id))+
        '<code dir="ltr">'+escape(current.id)+'</code></div><p>'+escape(note)+'</p>'+fields(!importing)+
        '<p role="alert" hidden>'+escape(s.addon_catalog_range)+'</p>',
        cancel+button(importing?'accept':'review',importing?s.addon_catalog_install:s.direct_apply,importing?'add':'check'));
      if (importing && installed.has(current.id)) {
        const warning=get('[role=alert]');
        warning.textContent=s.addon_catalog_duplicate;
        warning.hidden=false;
        get('[data-cat=accept]').disabled=true;
      }
    }
    function confirm(remove) {
      const label=remove?s.control_services_delete:s.direct_apply;
      page(remove?'remove':'confirm',label,remove?'trash':'settings',
        '<p>'+escape(phrase(remove?'remove_question':'apply_question'))+'</p>'+
          origin(current,installed.get(current.id))+(remove?'':fields(false)),
        button('back',s.cli_common_no_cancel)+button(remove?'delete':'apply',label,remove?'trash':'check'));
    }
    function back() {
      if (view==='list') dialog.close();
      else if (view==='confirm') review(false);
      else if (view==='preview') picker();
      else list();
    }
    function valid() {
      if (!('zapret.intervalMinutes' in draft))return true;
      const minutes=String(draft['zapret.intervalMinutes']);
      return /^[1-9][0-9]{0,3}$/.test(minutes) && Number(minutes)<=6039;
    }
    function edit(event) {
      event.stopPropagation();
      const input=event.target, key=input.dataset.catField;
      if(view!=='edit' || !key || !Object.hasOwn(current.fields,key))return;
      draft[key]=input.type==='checkbox'?input.checked:input.value;
      const ok=valid();
      get('[role=alert]').hidden=ok;
      get('[data-cat=review]').disabled=!ok;
      get('[inputmode=numeric]')?.setAttribute('aria-invalid',String(!ok));
    }
    dialog.addEventListener('input',edit);
    dialog.addEventListener('change',edit);
    dialog.addEventListener('click',event=>{
      event.stopPropagation();
      const control=event.target.closest('button[data-cat]');
      if(!control || control.disabled || owner.state!==state)return;
      const action=control.dataset.cat;
      if (action==='back')return back();
      if (action==='refresh') {
        const count=examples.length-installed.size;
        return list(s.demoLabel+' · '+s.addon_catalog_available+' · '+count);
      }
      if (action==='import')return picker();
      if (control.dataset.id) {
        current=examples.find(item=>item.id===control.dataset.id);
        if (!current)return;
        draft={...current.fields};
      }
      if (action==='edit'||action==='preview')return review(action==='preview');
      if (action==='remove')return confirm(true);
      if (action==='delete' && view==='remove') {
        installed.delete(current.id);
        return list(s.addon_catalog_removed);
      }
      if ((action==='install' && view==='list')||(action==='accept' && view==='preview')) {
        if (!installed.has(current.id))installed.set(current.id,action==='accept');
        return list(s.addon_catalog_saved);
      }
      if (action==='review' && view==='edit' && valid())return confirm(false);
      if (action==='apply' && view==='confirm' && valid() && installed.has(current.id)) {
        applyExample(owner,draft);
        list(s.addon_catalog_applied);
      }
    });
    dialog.addEventListener('cancel',event=>{event.preventDefault();back();});
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    owner.append(dialog);
    list();
    dialog.showModal();
    title.focus({preventScroll:true});
  }

  function aiSettingsMarkup(s) {
    const toggle = '<input data-fd-ai-toggle type="checkbox" role="switch" aria-label="'+escape(s.ml_ai_title)+'">';
    return '<div class="fd-title">'+ico('settings')+escape(s.direct_extras)+'</div>'+
      '<div class="fd-addons" role="group" aria-label="'+escape(s.direct_extras)+'">'+
        '<button type="button" data-fd-page="module">'+ico('zapret2')+'<bdi>'+escape(s.zapretName)+'</bdi></button>'+
        '<div class="fd-ai-entry"><button type="button" data-fd-page="ai">'+ico('ai_chip')+
          '<bdi>'+escape(s.ml_ai_title)+'</bdi>'+ico('ai_next')+'</button><label class="fd-line">'+toggle+'</label></div>'+
      '</div>'+
      '<button type="button" class="fd-catalog-open" data-fd-catalog aria-haspopup="dialog">'+
        ico('add')+'<span>'+escape(s.addon_catalog_add)+'</span></button>'+
      statsMarkup(s)+
      '<div class="fd-sheet fd-ai-page" role="region" aria-label="'+escape(s.ml_ai_title)+'" hidden>'+
        '<label class="fd-line fd-ai-title">'+ico('ai_chip')+'<span>'+escape(s.ml_ai_title)+'</span>'+toggle+'</label>'+
        '<p>'+escape(s.ml_ai_scope)+'</p>'+
        '<div class="fd-ai-phone">'+
          '<div class="fd-line fd-retention"><span>'+escape(s.ml_cache_title)+'</span>'+
            '<button type="button" data-fd-retention aria-expanded="false"><bdi></bdi>'+ico('ai_next')+'</button>'+
            '<div class="fd-retention-list" role="group" aria-label="'+escape(s.ml_cache_title)+'" hidden>'+
              retentionChoices.map((key,i)=>'<button type="button" data-fd-term="'+i+'">'+
                ico('check')+'<span>'+escape(s[key])+'</span></button>').join('')+
            '</div>'+
          '</div>'+
          '<small>'+escape(s.ml_cache_hint)+'</small>'+
          '<div class="fd-line fd-size">'+ico('ai_cache')+'<span>'+escape(s.ml_cache_state)+'</span>'+
            '<bdi data-fd-size></bdi></div>'+
          '<button type="button" data-fd-cache-clear disabled>'+ico('trash')+escape(s.ml_cache_clear)+'</button>'+
          '<div class="fd-cache-notice" role="status" aria-atomic="true"></div>'+
        '</div>'+
        '<div class="fd-ai-router" hidden></div>'+
        '<div class="fd-ai-availability" role="status"></div>'+
        '<small>'+escape(s.demoOffline)+'</small>'+
      '</div>';
  }

  function showCacheDialog(owner, clearing) {
    const s = owner.copy, state = owner.state;
    if (owner.app === 'router' || (clearing && !state.cacheBytes)) return;
    const dialog = document.createElement('dialog');
    dialog.className = 'fd-source-editor fd-cache-dialog';
    const title = clearing ? s.ml_cache_clear : s.ml_custom;
    dialog.setAttribute('aria-label',title);
    dialog.innerHTML = '<strong>'+escape(title)+'</strong><div class="fd-source-scroll">'+
      (clearing ? '<p>'+escape(s.ml_clear_confirm)+'</p>' : '<label>'+escape(s.ml_range)+
        '<input data-fd-days type="text" inputmode="numeric" enterkeyhint="done" dir="ltr" autocomplete="off" maxlength="32"></label>')+
      '</div><div class="fd-source-footer"><button type="button" data-fd-close>'+escape(s.control_services_cancel)+'</button>'+
      '<button type="button" data-fd-save>'+escape(clearing?s.ml_cache_clear:s.control_save)+'</button></div>';
    const save = dialog.querySelector('[data-fd-save]'), input = dialog.querySelector('input');
    if (input) {
      const validate = () => {
        save.disabled = !/^[0-9]{1,2}$/.test(input.value) || Number(input.value)<1 || Number(input.value)>30;
        input.setAttribute('aria-invalid',String(save.disabled && input.value!==''));
      };
      input.value = state.customDays ? String(state.days) : '';
      validate();
      input.addEventListener('input',validate);
      input.addEventListener('keydown',event=>{
        if (event.key==='Enter' && !event.isComposing) { event.preventDefault(); save.click(); }
      });
    }
    dialog.addEventListener('click',event=>{
      event.stopPropagation();
      if (event.target===save && !save.disabled && owner.state===state) {
        if (clearing) owner.resetCache(true);
        else owner.setRetention(Number(input.value),true);
        dialog.close();
        owner.update();
        owner.querySelector('[data-fd-retention]').focus({preventScroll:true});
      } else if (event.target.hasAttribute('data-fd-close')) dialog.close();
    });
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    owner.append(dialog);
    dialog.showModal();
    if (input) input.select();
  }

  // All state belongs to this preview. A phone and its paired router never share a mode.
  class AddonDemo extends HTMLElement {
    connectedCallback() {
      this.visibility = new IntersectionObserver(([entry]) => {
        this.toggleAttribute('data-in-view',entry.isIntersecting);
      });
      this.visibility.observe(this);
      if (this.initialized) return;
      this.initialized = true;
      const lang = document.documentElement.lang;
      const text = data.strings[lang] || data.strings.en;
      const content = window.FH_CONTENT[lang] || window.FH_CONTENT.en;
      const s = this.copy = {...content.addons, ...text, demoLabel:content.routerTour.demo};
      const tabs = [['guard','Guard'],['vpn','VPN'],['router',s.router]];
      const services = ['Cloudflare','Google','VK',s.direct_yandex,'Amazon'];
      this.page = 'module';
      this.states = new Map(tabs.map(([app]) => [app, {
        module:false, memory:false, enabled:false, ai:false, useAi:false, preset:'header', applied:'header', mode:'ask', revealed:false, pending:null,
        pinned:new Set(), period:'day', bucket:23, simple:true,
        keep:'month', keepDays:30, sampleDays:30, noHistory:false,
        days:0, customDays:false, cacheBytes:0, cacheTime:0, cacheCleared:false,
        interval:null, fdroid:false, sources:{check:true,auto:false,base:'',apk:'',db:''},
        services:services.map(() => true), custom:new Map(), feedAuto:true, feedStatus:'feedDefault'
      }]));
      const field = (key,title) => '<label class="fd-line"><span>'+escape(title)+'</span>'+
        '<input type="checkbox" role="switch" data-state="'+key+'"></label>';
      const choice = key => '<label class="fd-choice"><input type="radio" name="fd-preset" data-state="preset" value="'+
        key+'"><span>'+escape(s['direct_'+key])+'</span></label>';
      this.innerHTML = '<div class="fd-controls"><div class="fd-devices" role="group" aria-label="'+escape(s.direct_extras)+'">'+
        tabs.map(([app,title]) => '<button type="button" data-device="'+app+'">'+
          ico(app==='router'?'router':app==='vpn'?'globe':'shield')+'<bdi>'+escape(title)+'</bdi></button>').join('')+
        '</div><div class="fd-module">'+field('module',content.routerTour.demo+' · '+s.module)+
          field('memory',s.memory)+'</div>'+
        aiSettingsMarkup(s)+'<div class="fd-sheet fd-zapret" role="region" aria-label="'+escape(s.zapretName)+'">'+
        '<p>'+escape(s.direct_scope)+'</p><div class="fd-note" role="status"></div>'+
        '<div class="fd-domain"><small>'+escape(s.direct_domain)+'</small><bdi>example.org</bdi></div>'+
        '<fieldset class="fd-manual"><legend>'+escape(s.direct_manual)+'</legend>'+choice('header')+choice('sni')+'</fieldset>'+
        '<div class="fd-fast-access">'+field('revealed',s.ml_show_home)+'</div>'+
        field('ai',s.direct_beta)+'<div class="fd-no-ai" role="status"></div>'+
        '<fieldset class="fd-policy" hidden><legend>'+escape(s.router_dpi_mode)+'</legend>'+
          ['ask','auto'].map(mode => '<label class="fd-choice"><input type="radio" name="fd-mode" data-state="mode" value="'+
            mode+'"><span>'+escape(s['router_dpi_'+mode])+'</span></label>').join('')+
          '<small></small></fieldset>'+
        '<fieldset class="fd-services"><legend>'+escape(s.direct_services)+'</legend><div>'+
          services.map((name,i) => '<label class="fd-choice"><input type="checkbox" checked data-state="service" value="'+
            i+'"><svg class="fd-service-icon" aria-hidden="true" viewBox="0 0 24 24"><path fill-rule="evenodd" d="'+
            escape(data.serviceIcons[i])+'"/></svg><bdi>'+escape(name)+'</bdi></label>').join('')+
        '</div></fieldset>'+customServicesMarkup(s)+intervalMarkup(s)+
        '<div class="fd-actions"><button type="button" class="fd-stop">'+escape(s.direct_stop)+'</button>'+
        '<button type="button" class="fd-apply"></button></div>'+
        '<div class="fd-confirm" hidden><div class="fd-system-note" hidden><strong>'+escape(s.router_dpi_proposal)+'</strong>'+
          '<bdi>'+escape(s.router_dpi_parameters.replace('%1$s','multisplit').replace('%2$s','TCP').replace('%3$d','2'))+'</bdi></div>'+
          '<div role="status"></div>'+
          '<div class="fd-actions"><button type="button" class="fd-cancel">'+escape(s.cancel)+'</button>'+
          '<button type="button" class="fd-confirm-apply">'+escape(s.direct_apply)+'</button></div></div></div>'+
        '<div class="fd-help">'+escape(s.direct_help)+'</div>'+
        '<details class="fd-updates"><summary></summary>'+
          '<div class="fd-db"><div class="fd-line"><span>'+escape(s.zapretName)+'</span>'+
            '<span role="status" class="fd-feed-status"></span></div>'+
            '<small>'+escape(s.dbAutoOn)+'</small>'+
            '<button type="button" class="fd-check">'+escape(s.dbCheck)+'</button></div>'+
          '<div class="fd-background">'+field('feedAuto',s.zapretName)+'<small>'+escape(s.feedDescription)+'</small>'+
          '<button type="button" class="fd-open-source">'+ico('link')+escape(s.vpn_sources_title)+'</button></div>'+
        '</details><details class="fd-source-settings"><summary></summary>'+
          '<label class="fd-choice"><input type="checkbox" data-fd-fdroid>F-Droid</label>'+
          '<div class="fd-router-context">'+ico('refresh')+escape(s.router_package_update_screen)+'</div>'+
          '<button type="button" class="fd-open-source"></button>'+
          '<div class="fd-router-context">'+ico('info')+escape(s.router_about_title)+'</div>'+
        '</details></div><div class="fd-preview" aria-hidden="true"></div>';
      this.addEventListener('keydown',event=>{
        if (event.key==='Escape' && !this.querySelector('.fd-retention-list').hidden) {
          event.preventDefault();
          this.showTerms(false);
          this.querySelector('[data-fd-retention]').focus({preventScroll:true});
        }
      });
      this.querySelector('.fd-retention').addEventListener('focusout',event=>{
        if (!event.currentTarget.contains(event.relatedTarget)) this.showTerms(false);
      });
      this.customEditor = this.querySelector('.fd-custom');
      this.address = this.customEditor.querySelector('input[type=url]');
      this.search = this.customEditor.querySelector('input[type=search]');
      this.address.addEventListener('input', () => {
        this.customEditor.querySelector('[role=alert]').hidden = true;
        this.address.removeAttribute('aria-invalid');
        this.customEditor.querySelector('[data-service-action=save]').disabled = !this.address.value.trim();
      });
      this.search.addEventListener('input', () => this.renderCustom());
      this.customEditor.addEventListener('keydown', event => {
        if (event.key==='Escape' && this.editing) {
          event.preventDefault();
          this.editService('cancel');
        } else if (event.key==='Enter' && event.target===this.address && !event.isComposing) {
          event.preventDefault();
          this.editService('save');
        }
      });
      this.addEventListener('click', event => {
        const button = event.target.closest('button');
        if (!button || button.disabled) return;
        if (button.dataset.device) return this.choose(button.dataset.device);
        if (button.hasAttribute('data-fd-catalog')) return showAddonCatalog(this);
        if (button.hasAttribute('data-fd-delete-stats')) return statsDialog(this,true);
        if (button.hasAttribute('data-fd-storage')) return statsDialog(this,false);
        if (button.hasAttribute('data-fd-step')) return this.selectBucket(this.state.bucket+Number(button.dataset.fdStep));
        if (button.dataset.fdPage) {
          if (this.page!==button.dataset.fdPage) this.state.pending=null;
          this.showTerms(false);
          this.page=button.dataset.fdPage;
          return this.update();
        }
        if (button.hasAttribute('data-fd-retention')) return this.showTerms(button.getAttribute('aria-expanded')!=='true');
        if (button.hasAttribute('data-fd-term')) {
          const index=Number(button.dataset.fdTerm);
          this.showTerms(false);
          this.querySelector('[data-fd-retention]').focus({preventScroll:true});
          if (index===3) return showCacheDialog(this,false);
          return this.setRetention([0,7,30][index]);
        }
        if (button.hasAttribute('data-fd-interval')) return showInterval(this);
        if (button.classList.contains('fd-open-source')) return showSourceEditor(this);
        if (button.dataset.serviceAction) return this.editService(button.dataset.serviceAction,button);
        const state = this.state;
        if (button.hasAttribute('data-fd-cache-clear')) return showCacheDialog(this,true);
        if (button.classList.contains('fd-check')) {
          if (this.app !== 'guard' || !state.module) return;
          state.feedStatus = 'feedLoading';
          // Simulate the offline path only. Never request or claim verification of remote data.
          this.feedTimer = setTimeout(() => {
            state.feedStatus = 'feedUnavailable';
            if (this.state === state) this.update();
          }, 1400);
        }
        if (button.classList.contains('fd-cancel')) state.pending = null;
        if (button.classList.contains('fd-apply') && state.module) {
          if (this.app==='router' && state.ai && !state.memory) return;
          if (state.ai ? state.mode==='ask' : this.app==='router') {
            state.pending = {ai:state.ai, preset:state.ai?'sni':state.preset};
            this.update();
            this.querySelector('.fd-cancel').focus({preventScroll:true});
            return;
          }
          if (state.ai) this.rememberResult();
          state.useAi = state.ai;
          state.enabled = true;
          state.applied = state.ai?'sni':state.preset;
        }
        if (button.classList.contains('fd-confirm-apply')) {
          if (!state.pending || !state.module || (this.app==='router' && state.pending.ai && !state.memory)) return;
          if (state.pending.ai) this.rememberResult();
          state.useAi = state.pending.ai;
          state.applied = state.pending.preset;
          state.enabled = true;
          state.pending = null;
        }
        if (button.classList.contains('fd-stop')) state.enabled = state.useAi = false;
        this.update();
        if (button.hidden || button.closest('[hidden]')) this.querySelector('.fd-apply').focus({preventScroll:true});
      });
      this.addEventListener('change', event => {
        const control = event.target;
        if (control.hasAttribute('data-fd-pin') && this.app==='guard') {
          const pinned=this.state.pinned;
          if (control.checked) pinned.add(this.page);
          else pinned.delete(this.page);
          return this.updateDock();
        }
        if (control.hasAttribute('data-fd-period')) {
          this.state.period=control.value;
          this.state.bucket=statsWindows[control.value]-1;
          return this.updateStatistics();
        }
        if (control.hasAttribute('data-fd-simple')) {
          this.state.simple=control.checked;
          return renderTimeline(this);
        }
        if (control.hasAttribute('data-fd-fdroid')) {
          this.state.fdroid=control.checked;
          this.update();
          return;
        }
        if (this.app !== 'router' && this.state.custom.has(control.dataset.custom)) {
          this.state.custom.set(control.dataset.custom,control.checked);
          this.resetCache();
          this.state.pending = null;
          this.update();
          return;
        }
        const key = control.hasAttribute('data-fd-ai-toggle') ? 'ai' : control.dataset.state;
        if (!key || control.disabled) return;
        const state = this.state;
        state.pending = null;
        if (key === 'service') {
          state.services[Number(control.value)] = control.checked;
          this.resetCache();
        } else if (key === 'mode') state.mode = control.value;
        else if (key === 'preset') {
          state.preset = control.value;
          state.ai = false;
        } else state[key] = control.checked;
        if (!state.module) state.useAi = state.enabled = false;
        if (this.app==='router' && (!state.module || !state.memory)) state.ai=false;
        if (key==='ai' && !state.ai) state.useAi=false;
        this.update();
      });
      this.querySelector('.fd-timeline').addEventListener('input',event=>{
        if (event.target.hasAttribute('data-fd-cursor')) this.selectBucket(Number(event.target.value));
      });
      this.choose('guard');
    }

    updateShortcut(available) {
      const preview=this.querySelector('.fd-preview'), state=this.state, s=this.copy;
      let menu=preview.querySelector('.fd-quick');
      if (this.app==='router' || !state.revealed) {
        menu?.remove();
        preview.setAttribute('aria-hidden','true');
        return;
      }
      preview.removeAttribute('aria-hidden');
      const vpn=this.app==='vpn';
      if (!menu) {
        menu=document.createElement('div');
        menu.className='fd-quick';
        const item=(key,icon,text)=>'<button type="button" data-fd-pick="'+key+'">'+ico(icon)+
          '<bdi>'+escape(text)+'</bdi></button>';
        menu.innerHTML='<button type="button" class="fd-shortcut" aria-expanded="false"><bdi></bdi>'+ico('chevron_down')+
          '</button><div class="fd-quick-list" role="group" aria-label="'+escape(s.zapretName)+'" hidden>'+
          item('header','check',s.direct_header)+item('sni','check',s.direct_sni)+item('ai','ai_chip',s.direct_beta)+
          item('settings','settings',s.zapretSettings)+'</div>';
        const trigger=menu.querySelector('.fd-shortcut'), choices=menu.querySelector('.fd-quick-list');
        const expand=open=>{
          trigger.setAttribute('aria-expanded',String(open));
          choices.hidden=!open;
          if (open) (choices.querySelector('[aria-pressed=true]:enabled') || choices.querySelector('button:enabled')).focus({preventScroll:true});
        };
        menu.addEventListener('focusout',event=>{
          if (!menu.contains(event.relatedTarget)) expand(false);
        });
        menu.addEventListener('keydown',event=>{
          if (event.key==='Escape' && !choices.hidden) {
            event.preventDefault();
            expand(false);
            trigger.focus({preventScroll:true});
          }
        });
        menu.addEventListener('click',event=>{
          event.stopPropagation();
          const action=event.target.closest('button');
          if (!action || action.disabled) return;
          if (action===trigger) return expand(choices.hidden);
          expand(false);
          const choice=action.dataset.fdPick;
          // A shortcut preselects a choice. The regular review and apply flow is still required.
          this.page='module';
          state.pending=null;
          if (choice!=='settings') {
            state.ai=choice==='ai';
            if (!state.ai) state.preset=choice;
          }
          this.update();
          const target=this.querySelector(choice==='settings'?'[data-fd-page=module]':choice==='ai'?
            '[data-state=ai]':'[data-state=preset][value='+choice+']');
          target.focus({preventScroll:true});
          target.scrollIntoView({block:'center',behavior:'instant'});
        });
        if (vpn) preview.querySelector('.fs-profile-chip').before(menu);
        else preview.querySelector('.fs-profile').after(menu);
      }
      const selected=state.useAi?'ai':state.enabled?state.applied:null;
      menu.querySelector('.fd-shortcut bdi').textContent='Zapret2 · '+(state.useAi?'AI':selected?s['direct_'+selected]:s.zapretOff);
      menu.querySelector('[data-fd-pick=ai]').disabled=!available;
      menu.querySelectorAll('[data-fd-pick]:not([data-fd-pick=settings])').forEach(item=>
        item.setAttribute('aria-pressed',String(item.dataset.fdPick===selected)));
    }

    showTerms(open) {
      const button = this.querySelector('[data-fd-retention]');
      button.setAttribute('aria-expanded',String(open));
      const options = this.querySelector('.fd-retention-list');
      options.hidden = !open;
      if (open) options.querySelector('[aria-pressed=true]').focus({preventScroll:true});
    }

    resetCache(cleared = false) {
      const state = this.state;
      state.pending = null;
      state.cacheBytes = state.cacheTime = 0;
      state.cacheCleared = cleared;
    }

    setRetention(days,customDays = false) {
      const state = this.state;
      if (this.app==='router' || !Number.isInteger(days) || days<0 || days>30 || customDays && !days) return;
      if (state.days!==days) state.pending=null;
      state.days = days;
      state.customDays = customDays;
      state.cacheCleared = false;
      this.update();
    }

    // Only the fixed illustrative size and time live in memory. No model or enrollment is created.
    rememberResult() {
      if (this.app==='router' || !this.state.days) return;
      this.state.cacheBytes = 608;
      this.state.cacheTime = Date.now();
      this.state.cacheCleared = false;
    }

    updateDock() {
      const guard=this.app==='guard', s=this.copy, state=this.state;
      const pin=this.querySelector('.fd-dock-pin');
      pin.hidden=!guard;
      if (!guard) return;
      pin.querySelector('i').innerHTML=ico(statsIcons[this.page]);
      pin.querySelector('input').checked=state.pinned.has(this.page);
      const labels={stats:s.cli_dock_stats,module:s.zapretName,ai:s.ml_ai_title};
      const additional=['stats','module','ai'].filter(k=>k===this.page || state.pinned.has(k))
        .map(k=>[statsIcons[k],labels[k]]);
      const preview=this.querySelector('.fd-preview');
      if (state.pixelArt==null) delete preview.dataset.screenFont;
      else preview.dataset.screenFont=state.pixelArt?'pixel':'mono';
      const help=preview.querySelector('.fs-guard .fs-tools .fs-key:last-child');
      if(help)help.hidden=state.hideHints===true;
      preview.querySelector('.fs-dock').outerHTML=dock(s,false,additional,statsIcons[this.page]);
      preview.querySelectorAll('.fs-dock small').forEach(label=>{
        const width=label.parentElement.clientWidth-2;
        if (label.scrollWidth>width) label.style.fontSize=Math.max(5,8*width/label.scrollWidth)+'px';
      });
    }

    updateStatistics() {
      const s=this.copy, active=this.page==='stats', guard=this.app==='guard', router=this.app==='router';
      const link=this.querySelector('.fd-stats-open'), page=this.querySelector('.fd-stats-page');
      link.hidden=router;
      page.hidden=!active;
      this.querySelector('.fd-module').hidden=active;
      const title=ico(guard?'stats':'cellular')+'<span>'+escape(guard?s.cli_dock_stats:s.vpn_traffic_title)+'</span>';
      link.innerHTML='<span>'+escape(guard?s.settings:s.vpn_settings)+' ›</span>'+title;
      if (!active) return;
      const state=this.state, vpn=page.querySelector('.fd-vpn-stats'), period=page.querySelector('[data-fd-period]');
      page.querySelector('.fd-title').innerHTML=guard?title:ico('cellular')+'<span>'+escape(s.vpn_traffic_header)+'</span>';
      period.innerHTML=Object.keys(statsWindows).map(key=>'<option value="'+key+'">'+
        escape(s[(guard?'stats_':'vpn_traffic_')+key])+'</option>').join('');
      period.value=state.period;
      const remove=page.querySelector('[data-fd-delete-stats]');
      remove.setAttribute('aria-label',guard?s.stats_delete:s.vpn_traffic_delete);
      remove.disabled=state.noHistory;
      page.querySelector('[data-fd-storage]').setAttribute('aria-label',guard?s.cli_stats_settings_title:s.vpn_traffic_retention);
      page.querySelector('.fd-stats-empty').textContent=state.noHistory ? (guard?s.stats_removed+' · '+s.stats_empty:s.vpn_traffic_empty) : '';
      page.querySelector('.fd-guard-stats').hidden=!guard || state.noHistory;
      vpn.hidden=guard || state.noHistory;
      if (state.noHistory) {
        vpn.replaceChildren();
        page.querySelector('.fd-timeline').replaceChildren();
        page.querySelector('.fd-stats-point').textContent='';
        this.selectBucket=null;
      } else if (guard) {
        page.querySelector('[data-fd-simple]').checked=state.simple;
        renderTimeline(this);
      } else vpn.innerHTML=vpnTraffic(this);
    }

    updateAi(available, reason) {
      const state=this.state, s=this.copy, router=this.app==='router', page=this.page==='ai';
      this.querySelectorAll('[data-fd-page]').forEach(button=>
        button.setAttribute('aria-pressed',String(button.dataset.fdPage===this.page)));
      this.querySelector('.fd-zapret').hidden=this.page!=='module';
      this.querySelector('.fd-ai-page').hidden=!page;
      this.querySelector('.fd-ai-entry label').hidden=page || this.app!=='guard';
      this.querySelector('.fd-help').hidden=this.page!=='module';
      this.querySelector('.fd-source-settings').hidden=this.page!=='module';
      this.querySelector('.fd-ai-phone').hidden=router;
      this.querySelector('.fd-ai-router').hidden=!router;
      this.querySelectorAll('[data-fd-ai-toggle]').forEach(toggle=>{
        toggle.checked=state.ai;
        toggle.disabled=!state.ai && !available;
      });
      const alert=this.querySelector('.fd-ai-availability');
      alert.textContent=router ? reason+' '+(!available?s.router_dpi_read_only:state.ai?s['router_dpi_'+state.mode+'_note']:'')
        : available?'':reason;
      const policy=this.querySelector('.fd-policy');
      const parent=this.querySelector(router && page?'.fd-ai-router':'.fd-zapret');
      if (policy.parentElement!==parent) {
        if (router && page) parent.append(policy);
        else this.querySelector('.fd-no-ai').after(policy);
      }
      policy.querySelector('small').hidden=!router || !state.ai || page;
      if (router) return;
      const age=Date.now()-state.cacheTime;
      if (state.cacheBytes && (age<0 || age>=state.days*86400000)) this.resetCache();
      const term=state.customDays?3:state.days===30?2:state.days===7?1:0;
      const lang=document.documentElement.lang;
      const label=state.customDays?s.ml_days.replace('%1$d',state.days.toLocaleString(lang)):s[retentionChoices[term]];
      const button=this.querySelector('[data-fd-retention]');
      button.querySelector('bdi').textContent=label;
      button.setAttribute('aria-label',s.ml_cache_title+' · '+label);
      this.querySelectorAll('[data-fd-term]').forEach(item=>
        item.setAttribute('aria-pressed',String(Number(item.dataset.fdTerm)===term)));
      const size=(state.cacheBytes/1024).toLocaleString(lang,{minimumFractionDigits:2,maximumFractionDigits:2});
      this.querySelector('[data-fd-size]').textContent=s.ml_size_kb.replace('%1$.2f',size);
      this.querySelector('[data-fd-cache-clear]').disabled=state.cacheBytes<=0;
      this.querySelector('.fd-cache-notice').textContent=state.cacheCleared?s.ml_cache_cleared:'';
    }

    editService(action,button) {
      const host = this.customEditor, list = this.state.custom;
      if (this.app==='router') return;
      this.state.pending = null;
      let next = host.querySelector('[data-service-action=add]');
      if (action==='save') {
        if (this.editing !== 'add') return;
        const address = demoServiceUrl(this.address.value);
        if (!address || list.has(address)) {
          host.querySelector('[role=alert]').hidden = false;
          this.address.setAttribute('aria-invalid','true');
          this.address.focus();
          return;
        }
        list.set(address,true);
        this.resetCache();
        this.search.value = '';
        this.renderCustom();
        const rows = host.querySelector('.fd-custom-list');
        rows.scrollTop = rows.scrollHeight;
      } else if (action==='confirm') {
        if (this.editing !== 'remove' || !list.has(this.removal)) return;
        if (list.get(this.removal)) this.resetCache();
        list.delete(this.removal);
        this.renderCustom();
      } else if (action==='remove') {
        if (!list.has(button.dataset.custom)) return;
        this.removal = button.dataset.custom;
        host.querySelector('.fd-custom-confirm bdi').textContent = this.removal;
        next = host.querySelector('.fd-custom-confirm [data-service-action=cancel]');
      } else if (action==='add') next = this.address;
      this.editing = ['remove','add'].includes(action) ? action : null;
      if (action!=='remove') this.removal = null;
      this.address.value = '';
      this.address.removeAttribute('aria-invalid');
      host.querySelector('[data-service-action=save]').disabled = true;
      host.querySelector('[role=alert]').hidden = true;
      host.querySelector('.fd-custom-edit').hidden = action!=='add';
      host.querySelector('.fd-custom-confirm').hidden = action!=='remove';
      host.querySelector('[data-service-action=add]').hidden = Boolean(this.editing);
      this.update();
      if (action!=='reset') next.focus();
    }

    renderCustom() {
      const host = this.customEditor, services = this.state.custom;
      const filter = this.search.value.trim().toLowerCase();
      this.search.parentElement.hidden = services.size <= 5 && !this.search.value;
      const rows = document.createDocumentFragment();
      for (const [url,enabled] of services) {
        if (filter && !url.toLowerCase().includes(filter)) continue;
        const line = document.createElement('div');
        line.innerHTML = '<label class="fd-choice"><input type="checkbox">'+ico('link')+'<bdi dir="ltr"></bdi></label>'+
          '<button type="button" data-service-action="remove">'+ico('trash')+'</button>';
        const input = line.querySelector('input'), remove = line.querySelector('button');
        input.checked = enabled;
        input.dataset.custom = remove.dataset.custom = url;
        line.querySelector('bdi').textContent = url;
        remove.setAttribute('aria-label',this.copy.control_services_remove_named.replace('%1$s',()=>url));
        rows.append(line);
      }
      if (!rows.childElementCount && filter) rows.append(this.copy.control_services_empty);
      this.customEditor.querySelector('.fd-custom-list').replaceChildren(rows);
    }

    disconnectedCallback() {
      this.visibility?.disconnect();
      clearTimeout(this.feedTimer);
      this.states.get('guard').feedStatus = 'feedDefault';
    }

    choose(app) {
      if (this.app === app) return;
      if (this.state) this.state.pending = null;
      this.showTerms(false);
      if (app==='router' && this.page==='stats') this.page='module';
      this.app = app;
      this.dataset.app = app;
      delete this.querySelector('.fd-preview').dataset.screenFont;
      this.state = this.states.get(app);
      this.search.value = '';
      this.customEditor.hidden = app==='router';
      this.renderCustom();
      this.querySelector('.fd-updates').open = false;
      this.querySelector('.fd-source-settings').open=false;
      this.querySelectorAll('.fd-source-editor').forEach(dialog=>dialog.close());
      this.querySelectorAll('[data-device]').forEach(button =>
        button.setAttribute('aria-pressed', String(button.dataset.device === app)));
      this.querySelector('.fd-preview').innerHTML = '<fh-app-screen variant="'+
        (app==='router' ? 'guard-router' : app+'-main')+'"></fh-app-screen>';
      if (app==='router') this.update();
      else this.editService('reset');
    }

    update() {
      const s = this.copy, state = this.state;
      const router = this.app === 'router';
      const guard = this.app === 'guard';
      this.querySelector('[data-fd-catalog]').hidden=!guard;
      this.querySelector('.fd-interval').hidden=router;
      this.querySelector('[data-fd-interval]').textContent=duration(s,state.interval);
      const settings=this.querySelector('.fd-source-settings');
      settings.querySelector('summary').textContent=router?s.settings+' · '+s.router:guard?s.cli_cfg_more_updates:s.vpn_app_update_title;
      settings.querySelector('label').hidden=router;
      settings.querySelector('input').checked=state.fdroid;
      settings.querySelectorAll('.fd-router-context').forEach(item=>item.hidden=!router);
      settings.querySelector('.fd-open-source').innerHTML=ico(router?'globe':guard?'settings':'link')+
        '<span>'+escape(router?s.router_sources_title:guard?s.cli_updates_sources_title:s.vpn_sources_title)+'</span>';
      this.querySelector('.fd-updates').hidden = this.page!=='module' || router || (guard && !state.enabled);
      this.querySelector('.fd-updates summary').textContent = guard ? s.dbTitle : s.vpn_background_updates;
      this.querySelector('.fd-db').hidden = !guard;
      this.querySelector('.fd-background').hidden = guard;
      this.querySelector('.fd-feed-status').textContent = s[state.feedStatus];
      this.querySelector('.fd-check').disabled = state.feedStatus === 'feedLoading';
      const noServices = !router && !state.services.some(Boolean) && ![...state.custom.values()].some(Boolean);
      if (noServices) state.ai = state.useAi = false;
      const available=state.module && !noServices && (!router || state.memory);
      const policy = this.querySelector('.fd-policy');
      policy.hidden = !router && (!state.ai || !available);
      policy.disabled = !state.ai;
      const policyNote = policy.querySelector('small');
      policyNote.textContent = s['router_dpi_'+state.mode+'_note'];
      this.querySelector('.fd-services').hidden = router;
      this.querySelectorAll('[data-state]').forEach(control => {
        const key = control.dataset.state;
        if (key === 'service') {
          control.disabled = router;
          control.checked = state.services[Number(control.value)];
          return;
        }
        if (key === 'ai') control.disabled = !state.ai && !available;
        if (key === 'memory') control.closest('label').hidden = !router;
        if (key === 'preset') control.disabled = router && !state.module;
        control.checked = key === 'preset' ? !state.ai && control.value===state.preset :
          key === 'mode' ? control.value===state.mode : state[key];
      });
      this.querySelector('.fd-domain').hidden = router;
      const admission = this.querySelector('.fd-no-ai');
      admission.hidden = !router && state.module && !state.ai && !noServices;
      if (router) {
        admission.textContent = !state.memory ? s.router_dpi_low_memory
          : !state.module ? s.router_dpi_ml_missing : s.demoLabel+' · '+s.router_dpi_ready;
      } else {
        admission.textContent = noServices ? s.servicesEmpty : state.ai && available ? s.direct_consent+' '+s.demoOffline : s.direct_no_ai;
      }
      this.updateAi(available,admission.textContent);
      this.querySelector('.fd-help').textContent = router ? (available?s.demoOffline:s.router_dpi_read_only) : s.direct_help;
      this.querySelector('.fd-fast-access').hidden=router;
      const apply = this.querySelector('.fd-apply');
      apply.disabled = !state.module || state.ai && !available;
      apply.textContent = (state.ai ? state.mode==='ask' : router) ? (router?s.preview:s.direct_review) : s.direct_apply;
      apply.parentElement.hidden = Boolean(state.pending);
      const confirmation = this.querySelector('.fd-confirm');
      confirmation.hidden = !state.pending;
      this.querySelector('.fd-system-note').hidden = !router || !state.pending?.ai;
      if (state.pending) confirmation.querySelector('[role=status]').textContent = s.confirm+' · '+
        (state.pending.ai?'AI · ':'')+s['direct_'+state.pending.preset];
      this.querySelector('.fd-stop').hidden = !state.enabled;
      this.querySelector('.fd-note').textContent = !state.module ? (router ? s.router_dpi_missing : s.direct_unavailable)
        : state.enabled ? s.direct_wait : s.zapretOff;
      this.updateShortcut(available);
      this.updateStatistics();
      this.updateDock();
    }
  }
  if(!customElements.get('fh-addon-demo'))customElements.define('fh-addon-demo',AddonDemo);
})();
