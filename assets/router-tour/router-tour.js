// Offline viewer for the bundled FoxHole GLB. No loader, worker, or remote resources are required.
(() => {
  'use strict';
  const poses = [
    { yaw: 0, tilt: .31, zoom: 1, extension: 1 },
    { yaw: .66, tilt: .29, zoom: 1.03, extension: 1 },
    { yaw: 2.75, tilt: .22, zoom: 1.04, extension: 1 },
    { yaw: 3.41, tilt: .17, zoom: 1.07, extension: 1 }
  ];
  // Stop order follows a full revolution. Socket and cable callouts share the sampled interface.
  // The small LCD and chassis are independent touch targets in the Android scene.
  const tourStops=[
    {key:'lcd',detail:0, family:0, side:'front',yaw:0,tilt:.31},
    {key:'radio0',detail:4,family:1,side:'both',yaw:.94,tilt:.27},
    {key:'reboot',detail:5,family:3,side:'rear',yaw:2.17,tilt:.22},
    {key:'lan1',detail:12,family:3,side:'rear',yaw:2.89,tilt:.18,port:'lan1'},
    {key:'wan',detail:11,family:2,side:'rear',yaw:3.55,tilt:.19,port:'wan'},
    {key:'reset',detail:6,family:3,side:'rear',yaw:4.11,tilt:.22},
    {key:'radio1',detail:1,family:1,side:'both',yaw:5.13,tilt:.27},
    {key:'clock',detail:7,family:0,side:'front',yaw:5.91,tilt:.12},
    {key:'body',detail:14,family:0,side:'both',yaw:2*Math.PI,tilt:.31}
  ];
  const finalStop=tourStops.length-1;
  const visitIndex=new Map(tourStops.map((part,i)=>[part.detail,i]));
  const tourPoses=tourStops.map(s=>({...s,zoom:s.side==='rear'?1.045:1,extension:1}));
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

  function localMatrix(node) {
    if (node.matrix) return node.matrix;
    const [x, y, z, w] = node.rotation || [0, 0, 0, 1];
    const [a, b, c] = node.scale || [1, 1, 1];
    return [
      a*(1-2*(y*y+z*z)), a*2*(x*y+z*w), a*2*(x*z-y*w), 0,
      b*2*(x*y-z*w), b*(1-2*(x*x+z*z)), b*2*(y*z+x*w), 0,
      c*2*(x*z+y*w), c*2*(y*z-x*w), c*(1-2*(x*x+y*y)), 0,
      ...(node.translation || [0,0,0]), 1
    ];
  }

  function multiply(a, b) {
    return b.map((_, i) => {
      const r = i % 4, c = i - r;
      return a[r]*b[c] + a[r+4]*b[c+1] + a[r+8]*b[c+2] + a[r+12]*b[c+3];
    });
  }

  function transform(m, x, y, z) {
    return [m[0]*x+m[4]*y+m[8]*z+m[12], m[1]*x+m[5]*y+m[9]*z+m[13], m[2]*x+m[6]*y+m[10]*z+m[14]];
  }

  // Use the same top-left, top-right, bottom-right, bottom-left convention as Android glassCorners().
  // Resolve the coordinates before projection so both triangles share one flat instrument plane.
  function glassCoordinates(world) {
    const corners=[];
    for(let i=0;i<world.length;i+=3)corners.push(world.subarray(i,i+3));
    const byX=corners.slice().sort((a,b)=>a[0]-b[0]);
    const left=byX.slice(0,2).sort((a,b)=>b[1]-a[1]),right=byX.slice(-2).sort((a,b)=>b[1]-a[1]);
    const ordered=[left[0],right[0],right[1],left[1]];
    const uv=new Float32Array(corners.length*2);
    for(let i=0;i<corners.length;i++){
      const corner=ordered.indexOf(corners[i]);
      uv[i*2]=corner===1||corner===2?1:0;
      uv[i*2+1]=corner===0||corner===1?1:0;
    }
    return uv;
  }

  // Fixed readings for the offline router demonstration.
  function demoInstruments(snapshot) {
    return {...snapshot,cpuPercent:19,ramPercent:84,flashUsedPercent:13,temperatureC:51,
      routerUptimeSeconds:75*3600,vpnUptimeSeconds:6*60+36};
  }

  const srgb = x => x < .0031308 ? 12.92*x : 1.055*Math.pow(x, 1/2.4)-.055;
  let cachedScene;
  function readScene() {
    if (cachedScene) return cachedScene;
    const bytes = Uint8Array.fromBase64 ? Uint8Array.fromBase64(window.FH_ROUTER_GLB)
      : Uint8Array.from(atob(window.FH_ROUTER_GLB), char => char.charCodeAt(0));
    const data = new DataView(bytes.buffer);
    const length = data.getUint32(12, true);
    const gltf = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20+length)));
    const start = 28 + length;
    const arrays = new Map();
    function accessor(id) {
      if (arrays.has(id)) return arrays.get(id);
      const a = gltf.accessors[id], view = gltf.bufferViews[a.bufferView];
      const size = {SCALAR:1, VEC2:2, VEC3:3}[a.type];
      const [read, stride] = {5121:['getUint8',1], 5123:['getUint16',2], 5125:['getUint32',4], 5126:['getFloat32',4]}[a.componentType];
      const offset = start + (view.byteOffset || 0) + (a.byteOffset || 0);
      const result = new Float32Array(size*a.count);
      for (let i = 0; i < a.count; i++) {
        const at = offset+i*(view.byteStride || stride*size);
        for (let k = 0; k < size; k++) result[i*size+k] = data[read](at+k*stride, true);
      }
      arrays.set(id, result);
      return result;
    }
    let clockAnchor;
    const vertices = [], anchors = [], glassTriangles=[];
    const snapshot=demoInstruments(gltf.nodes[gltf.scenes[gltf.scene].nodes[0]].extras.displaySnapshot);
    const materialRows=[],faceLight=[],roles=gltf.materials.map(m=>(m.name||'').replace(/^pixel:/,''));
    function append(prim, name, matrix, antenna) {
      const attr = prim.attributes;
      const p = accessor(attr.POSITION);
      const uv = attr.TEXCOORD_0 == null ? null : accessor(attr.TEXCOORD_0);
      const indices = prim.indices == null ? null : accessor(prim.indices);
      const color = (gltf.materials[prim.material].pbrMetallicRoughness?.baseColorFactor || [1,1,1]).slice(0,3).map(srgb);
      const screen = name === 'Monochrome_Pixel_Display' ? 1 : name === 'Router_VPN_Uptime_Display' ? 2 : 0;
      if(screen)roles[prim.material]=screen===1?'lcd':'clock';
      const world = new Float32Array(p.length);
      for (let i = 0; i < p.length; i += 3) world.set(transform(matrix, p[i], p[i+1], p[i+2]), i);
      const mappedUV=screen ? glassCoordinates(world) : uv;
      const count = indices ? indices.length : p.length/3;
      for (let i = 0; i < count; i += 3) {
        const tri = indices ? [indices[i],indices[i+1],indices[i+2]] : [i,i+1,i+2];
        const [a,b,c] = tri.map(index => index*3);
        const ux = world[b]-world[a], uy = world[b+1]-world[a+1], uz = world[b+2]-world[a+2];
        const vx = world[c]-world[a], vy = world[c+1]-world[a+1], vz = world[c+2]-world[a+2];
        const nx = uy*vz-uz*vy, ny = uz*vx-ux*vz, nz = ux*vy-uy*vx;
        const n = Math.hypot(nx,ny,nz);
        if (n < .0000001) continue;
        const light = .76+.24*(ny*.81+nz*.40-nx*.42)/n;
        materialRows.push(prim.material);faceLight.push(light);
        if(screen)glassTriangles.push(vertices.length/30);
        for (const j of tri) {
          vertices.push(world[j*3],world[j*3+1],world[j*3+2], color[0]*light,color[1]*light,color[2]*light,
            mappedUV ? mappedUV[j*2] : 0, mappedUV ? mappedUV[j*2+1] : 0, screen, antenna ? 1 : 0);
        }
      }
    }
    function visit(index, parent, onAntenna) {
      const node = gltf.nodes[index], name = node.name || '';
      if (node.scale?.every(n => n === 0)) return;
      // Match the app's rear rail: actions at its outer ends, sockets and their cables in between.
      const rearAction = node.extras?.action;
      const port = /^(wan|lan[1-4])_(Socket|ConnectedCable)$/.exec(name);
      let part = node;
      if (rearAction?.source === 'rear' && ['reboot','reset'].includes(rearAction.type)) {
        part = {...node, translation:[rearAction.type === 'reboot' ? -2.61 : 2.61, .01, -1.61], scale:[2.4,1.38,1]};
      } else if (port && node.translation) {
        const x = port[1]==='wan' ? 1.82 : .58-.79*(Number(port[1].slice(3))-1);
        part = {...node,translation:[x,node.translation[1],node.translation[2]],scale:[.60,.79,.80]};
      } else if (/^Action_(reboot|reset)_rear_Label$/.test(name)) {
        part = {...node,translation:[0,-.177,.089],scale:[1.08,2,1]};
      }
      const matrix = multiply(parent, localMatrix(part));
      const antenna = onAntenna || (name.startsWith('Antenna_') && name.includes('_Stage_'));
      if (name === 'Monochrome_Pixel_Display') anchors[0] = transform(matrix, 0, 0, .01);
      if (name === 'Router_VPN_Uptime_Display') clockAnchor = transform(matrix,0,0,.01);
      if (name === 'Antenna_Right_SignalOrigin') anchors[1] = transform(matrix, 0, -.19, 0);
      if (name === 'Antenna_Left_SignalOrigin') anchors[4] = transform(matrix,0,-.19,0);
      if (name === 'Action_reboot_rear_Face') anchors[5] = transform(matrix,0,0,.025);
      if (name === 'Action_reset_rear_Face') anchors[6] = transform(matrix,0,0,.025);
      if (name === 'wan_Socket') anchors[2] = transform(matrix, 0, .12, -1.73);
      if (name === 'lan1_Socket') anchors[3] = transform(matrix, 0, .12, -1.73);
      const portIndex={lan2:8,lan3:9,lan4:10}[port?.[1]];
      if (portIndex && port[2]==='Socket') anchors[portIndex]=transform(matrix,0,.12,-1.73);
      if (name==='Pixel_Top_Blank_Center_Plate') anchors[14]=transform(matrix,0,.05,0);
      const cable=/^(wan|lan1|lan3)_Pixel_Cable_Step_3$/.exec(name);
      if(cable)anchors[{wan:11,lan1:12,lan3:13}[cable[1]]]=transform(matrix,0,0,-.065);
      if (node.mesh != null) {
        for (const p of gltf.meshes[node.mesh].primitives) append(p, name, matrix, antenna);
      }
      for (const child of node.children || []) visit(child, matrix, antenna);
    }
    for (const root of gltf.scenes[gltf.scene].nodes) visit(root, identity, false);
    cachedScene = { vertices: new Float32Array(vertices), anchors, clockAnchor, snapshot, glassTriangles };
    cachedScene.materialRows=new Uint16Array(materialRows);
    cachedScene.faceLight=new Float32Array(faceLight);cachedScene.roleNames=roles;
    return cachedScene;
  }

  // The same five-by-seven cell layout as the native router displays.
  const glyphs = {
    '0':[14,17,19,21,25,17,14],'1':[4,12,4,4,4,4,14],'2':[14,17,1,2,4,8,31],
    '3':[30,1,1,14,1,1,30],'4':[2,6,10,18,31,2,2],'5':[31,16,16,30,1,1,30],
    '6':[6,8,16,30,17,17,14],'7':[31,1,2,4,8,8,8],'8':[14,17,17,14,17,17,14],
    '9':[14,17,17,15,1,2,12], A:[14,17,17,31,17,17,17], B:[30,17,17,30,17,17,30],
    C:[14,17,16,16,16,17,14], D:[30,17,17,17,17,17,30], E:[31,16,16,30,16,16,31],
    F:[31,16,16,30,16,16,16], G:[14,17,16,23,17,17,15], H:[17,17,17,31,17,17,17],
    I:[14,4,4,4,4,4,14], L:[16,16,16,16,16,16,31], M:[17,27,21,21,17,17,17],
    N:[17,25,25,21,19,19,17], O:[14,17,17,17,17,17,14], P:[30,17,17,30,16,16,16],
    R:[30,17,17,30,20,18,17], S:[15,16,16,14,1,1,30], T:[31,4,4,4,4,4,4],
    U:[17,17,17,17,17,17,14], V:[17,17,17,17,17,10,4], W:[17,17,17,21,21,21,10],
    Y:[17,17,10,4,4,4,4], '.':[0,0,0,0,0,12,12], '/':[1,2,2,4,8,8,16],
    '%':[25,26,2,4,8,11,19], '°':[6,9,9,6,0,0,0], '?':[14,17,1,2,4,0,4],
    '↓':[4,4,4,4,21,14,4], '↑':[4,14,21,4,4,4,4]
  };
  // Three-by-five lettering keeps full speed units and both clock fields on the phone thumbnail.
  const compactGlyphs = {
    '0':[7,5,5,5,7],'1':[2,6,2,2,7],'2':[7,1,7,4,7],'3':[7,1,7,1,7],
    '4':[5,5,7,1,1],'5':[7,4,7,1,7],'6':[7,4,7,5,7],'7':[7,1,2,2,2],
    '8':[7,5,7,5,7],'9':[7,5,7,1,7],A:[2,5,7,5,5],B:[6,5,6,5,6],C:[7,4,4,4,7],
    D:[6,5,5,5,6],E:[7,4,6,4,7],F:[7,4,6,4,4],G:[7,4,5,5,7],H:[5,5,7,5,5],
    I:[7,2,2,2,7],L:[4,4,4,4,7],M:[5,7,7,5,5],N:[5,7,7,7,5],O:[7,5,5,5,7],
    P:[7,5,7,4,4],R:[6,5,6,5,5],S:[7,4,7,1,7],T:[7,2,2,2,2],U:[5,5,5,5,7],
    V:[5,5,5,5,2],Y:[5,5,2,2,2],'/':[1,1,2,4,4],'.':[0,0,0,0,2],'%':[5,1,2,4,5],
    '°':[6,6,0,0,0],'?':[7,1,2,0,2],'↓':[2,2,2,7,2],'↑':[2,7,2,2,2]
  };
  const lcdImages=new Map(), atlasScale=2, atlasWidth=1024*atlasScale, atlasHeight=256*atlasScale;
  // Main glass measures 3.04 × .76 model units; the clock is .80 × .30.
  const glassTiles=[null,{x:8,y:8,w:600,h:150},{x:640,y:8,w:224,h:84}];
  function textureWindow(panel) {
    const {x,y,w,h}=glassTiles[panel],s=atlasScale;
    return [(x*s+.5)/atlasWidth,(y*s+.5)/atlasHeight,(w*s-1)/atlasWidth,(h*s-1)/atlasHeight];
  }
  function displayAtlas(sample,tint,vpnClock=false) {
    const miniature=sample.miniature===true;
    const key=(tint||'night')+(sample.demoSearch?':ready':vpnClock?':vpn':':uptime')+(miniature?':small':'');
    if(lcdImages.has(key))return lcdImages.get(key);
    const atlas=document.createElement('canvas');
    atlas.width=atlasWidth;atlas.height=atlasHeight;
    const c=atlas.getContext('2d');
    c.scale(atlasScale,atlasScale);
    const ink=tint?'#253c45':'#dce8e7';
    function face(index) {
      const tile=glassTiles[index];
      c.save();c.translate(tile.x,tile.y);
      if(tint){
        const light=c.createLinearGradient(0,0,tile.w*.18,tile.h);
        const blend=(base,amount)=>{
          const a=parseInt(base,16),b=parseInt(tint.slice(1),16);
          const swatch=[16,8,0].map(shift=>Math.round(((a>>shift)&255)*(1-amount)+((b>>shift)&255)*amount));
          return 'rgb('+swatch.join(',')+')';
        };
        light.addColorStop(0,blend('95bac9',.28));light.addColorStop(.5,blend('e0ecef',.18));light.addColorStop(1,blend('a7ced9',.25));
        c.fillStyle=light;
      }else c.fillStyle='#000';
      // Extrude glass into the gutter to prevent adjacent panels bleeding into edge mip samples.
      c.fillRect(-6,-6,tile.w+12,tile.h+12);
      if(tint){
        c.fillStyle='rgba(36,64,75,.034)';
        for(let y=4;y<tile.h;y+=6)c.fillRect(0,y,tile.w,.5);
      }
      c.fillStyle=ink;
    }
    function cells(rows,left,top,pitch,width=5,solid=false) {
      const inset=solid?0:Math.min(miniature ? .30 : .48, pitch*(miniature ? .06 : .085));
      const lit=(x,y)=>x>=0&&x<width&&y>=0&&y<rows.length&&(rows[y]&(1<<(width-1-x)));
      // Thin only exposed edges. Adjacent lit cells still share their full boundary.
      for(let y=0;y<rows.length;y++)for(let x=0;x<width;x++){
        if(!lit(x,y))continue;
        const l=lit(x-1,y)?0:inset,r=lit(x+1,y)?0:inset,t=lit(x,y-1)?0:inset,b=lit(x,y+1)?0:inset;
        c.fillRect(left+x*pitch+l,top+y*pitch+t,pitch-l-r,pitch-t-b);
      }
    }
    function text(value,x,top,preferred,available=570,condensed=miniature) {
      const letters=condensed?compactGlyphs:glyphs,width=condensed?3:5,str=String(value);
      const columns=str.length*(width+1)-1;
      const pitch=Math.max(1,Math.floor(2*Math.min(preferred,available/columns))/2);
      const left=Math.round(2*x-columns*pitch)/2;
      Array.from(str).forEach((char,i)=>{
        if(char!==' ')cells(letters[char]||letters['?'],left+i*(width+1)*pitch,top,pitch,width);
      });
    }
    function heart(x,y,pitch) {
      const rows=[54,127,127,62,28,8],opacity=[.89,1,1,.95,.87,.80];
      rows.forEach((row,index)=>{
        c.globalAlpha=opacity[index];cells([row],x,y+index*pitch,pitch,7,true);
      });
      c.globalAlpha=1;
    }
    face(1);
    if(sample.demoSearch){
      text('READY',300,16,miniature?8:6);
      for(let i=0;i<24;i++)c.fillRect(76+i*19,79,13,17);
      text('DISCOVERY',300,113,miniature?4.5:3);
    }else{
      const game=miniature?'GAME':'GAME MODE',bypass=miniature?'BYP':'BYPASS';
      [game+(sample.gameMode?' ON':' OFF'),'VPN '+sample.vpn.toUpperCase(),bypass+' N/A'].forEach((v,i)=>{
        c.globalAlpha=(i===0 && !sample.gameMode) ? .80 : .96;
        text(v,102+i*198,10,2,182,false);
      });
      c.globalAlpha=.58;c.fillRect(12,40,576,1);c.fillRect(12,113,576,1);c.globalAlpha=1;
      const headings=miniature?['↓MBIT/S','↑MBIT/S','PING MS']:['↓ MBIT/S','↑ MBIT/S','PING MS'];
      [sample.downloadMbps,sample.uploadMbps,sample.latencyMs].forEach((v,i)=>{
        const center=[111,321,510][i],room=[198,196,150][i];
        c.globalAlpha=.92;text(headings[i],center,44,miniature?5.5:3.5,room,true);
        c.globalAlpha=1;text(v,center,miniature?72:70,miniature?7.5:5.5,room);
      });
      ['CPU '+(vpnClock?23:sample.cpuPercent)+'%','RAM '+sample.ramPercent+'%','FLASH '+sample.flashUsedPercent+'%','TEMP '+sample.temperatureC+'°C'].forEach((v,i)=>{
        text(v,82+i*145,121,2,134,false);
      });
    }
    c.restore();
    face(2);
    if(sample.demoSearch)heart(87,20,7);
    else {
      const days=Math.floor(sample.routerUptimeSeconds/86400),hours=Math.floor(sample.routerUptimeSeconds/3600)%24;
      const session=sample.vpnUptimeSeconds,timer=vpnClock?Math.floor(session/60)+'M '+session%60+'S':days+'D '+hours+'H';
      if(miniature){
        heart(13,21,6.5);text(timer.replace(' ',''),139,22,8,140);
      }else{
        heart(43,9,4);text(vpnClock?'VPN':'LIVE',145,11,3.5,105);
        text(timer,112,44,4.5,194);
      }
    }
    c.restore();
    if(lcdImages.size>=3)lcdImages.delete(lcdImages.keys().next().value);
    lcdImages.set(key,atlas);
    return atlas;
  }

  function camera(width, height, position, path=poses) {
    const segment = Math.min(Math.floor(position), path.length-2);
    let t = position-segment;
    t = t*t*(3-2*t);
    const lerp = prop => path[segment][prop]*(1-t)+path[segment+1][prop]*t;
    const yaw = lerp('yaw'), tilt = lerp('tilt');
    const scale = Math.min(width/8.4,height/5.65)*lerp('zoom');
    return {cy:Math.cos(yaw),sy:Math.sin(yaw),ct:Math.cos(tilt),st:Math.sin(tilt), scale,width,height, extension:lerp('extension')};
  }
  function project(cam, x, y, z) {
    const d = -cam.sy*x+cam.cy*z, h = y-1.48, depth = cam.st*h+cam.ct*d;
    const unit = cam.scale/(1-depth*.028);
    return [cam.width*.5+(cam.cy*x+cam.sy*z)*unit, cam.height*.5-(cam.ct*h-cam.st*d)*unit,depth];
  }

  function fitTourHandles(cam,scene){
    // The cable endpoints extend below the rear sockets. Keep the full touch targets inside the stage.
    const cx=cam.width/2,cy=cam.height/2,limitX=Math.max(1,cx-24),limitY=Math.max(1,cy-24);
    let fit=1;
    for(const point of scene.anchors){
      if(!point)continue;
      const [x,y]=project(cam,...point);
      fit=Math.min(fit,limitX/Math.max(1,Math.abs(x-cx)),limitY/Math.max(1,Math.abs(y-cy)));
    }
    cam.scale*=fit;
  }

  const nativeMaterials={
    inset:0x10171d,darkMetal:0x36434c,body:0x263039,edge:0x77868c,topShade:0x99502a,top:0xcf682d,
    edgeHi:0xa6b4b5,rubber:0x202b32,metal:0x596970,screw:0x95a3a5,displayFrame:0x141c22,ink:0xbcc8c8,
    contact:0xc59851,accent:0xf08a3b,cable:0x3a4a53,lcd:0x19160e,clock:0x19160e
  };
  const shadeCache=new WeakMap();
  function colorNumber(value,fallback){
    if(/^#[a-f0-9]{6}$/i.test(value))return parseInt(value.slice(1),16);
    if(/^#[a-f0-9]{3}$/i.test(value))return parseInt(value.slice(1).replace(/./g,x=>x+x),16);
    const rgb=/^rgba?\(\s*(\d+)[, ]+\s*(\d+)[, ]+\s*(\d+)/i.exec(value);
    return rgb ? ((rgb[1]<<16)|(rgb[2]<<8)|+rgb[3]) : fallback;
  }
  function surfaceAppearance(host){
    const css=getComputedStyle(host),d=document.documentElement.dataset;
    const panel=colorNumber(css.getPropertyValue('--surface').trim(),0x14120e),ink=colorNumber(css.getPropertyValue('--text').trim(),0xf2ece1);
    const accent=colorNumber(css.getPropertyValue('--accent').trim(),0xf68b3d),theme=d.theme||'dark',palette=d.palette||'';
    return {theme,panel,ink,accent,palette,tint:theme==='night'?null:'#'+accent.toString(16).padStart(6,'0'),
      key:[theme,palette,panel,ink,accent].join('/')};
  }
  function mixedColor(first,second,t){
    const ch=shift=>Math.floor(((first>>>shift)&255)*(1-t)+((second>>>shift)&255)*t);
    return (ch(16)<<16)|(ch(8)<<8)|ch(0);
  }
  function nativeSurfaceColor(role,look,sample){
    const {panel,ink,accent,theme,palette}=look,mono=theme==='night';
    const original=!palette && !mono && (accent===0xf07a14 || accent===0xa94e00);
    if(role==='clock'||role==='lcd')return mono?0:0x586a70;
    if(Object.hasOwn(nativeMaterials,role)){
      const c=nativeMaterials[role],gray=Math.floor((c>>>16)*.2126+((c>>>8)&255)*.7152+(c&255)*.0722);
      if(mono)return gray*0x010101;
      if(original)return c;
      if(['top','topShade','accent','contact'].includes(role))return mixedColor(panel,accent,role==='topShade'?.58:.90);
      return mixedColor(panel,ink,clamp(gray/255,.04,.84));
    }
    const lit=mono?ink:original?0xffb55b:accent;
    let active=false;
    if(!sample.demoSearch){
      const ports=sample.ports||[];
      if(role.startsWith('Status_wan'))active=ports.some(p=>p.id==='wan'&&p.connected);
      else if(role.startsWith('Status_lan'))active=ports.some(p=>p.id.startsWith('lan')&&p.connected);
      else if(role.startsWith('Status_vpn'))active=sample.vpn==='on';
      else if(role.includes('Terminal'))active=sample.wifiEnabled===true;
      else active=ports.some(p=>role.startsWith(p.id+'_')&&p.connected);
    }
    return active?lit:mixedColor(panel,lit,.16);
  }
  function shadedGeometry(scene,look,sample){
    let cache=shadeCache.get(scene);if(!cache){cache=new Map();shadeCache.set(scene,cache);}
    const key=look.key+'/'+Boolean(sample.demoSearch);
    if(cache.has(key))return cache.get(key);
    const colors=scene.roleNames.map(role=>nativeSurfaceColor(role,look,sample)),v=scene.vertices.slice();
    for(let tri=0;tri<scene.materialRows.length;tri++){
      const rgb=colors[scene.materialRows[tri]],light=scene.faceLight[tri]/255;
      const r=(rgb>>>16)*light,g=((rgb>>>8)&255)*light,b=(rgb&255)*light;
      for(let j=tri*30+3,end=j+30;j<end;j+=10){v[j]=r;v[j+1]=g;v[j+2]=b;}
    }
    if(cache.size>=3)cache.delete(cache.keys().next().value);
    cache.set(key,v);return v;
  }
  const vertexShader = `
    attribute vec3 aPosition; attribute vec3 aColor;
    attribute vec2 aUV; attribute float aDisplay; attribute float aAntenna;
    uniform vec4 uAngle; uniform vec2 uScale; uniform float uExtension;
    varying vec3 vColor; varying vec2 vUV; varying float vDisplay;
    void main() {
      vec3 p = aPosition;
      if (aAntenna > 0.5) p.y = .84 + (p.y-.84)*uExtension;
      float d = -uAngle.y*p.x+uAngle.x*p.z;
      float h = p.y-1.48;
      float depth = uAngle.w*h+uAngle.z*d;
      gl_Position = vec4((uAngle.x*p.x+uAngle.y*p.z)*uScale.x, (uAngle.z*h-uAngle.w*d)*uScale.y,
                         -depth*.10, 1.-depth*.028);
      vColor = aColor; vUV = aUV; vDisplay = aDisplay;
    }`;
  const fragmentShader = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    #endif
    uniform sampler2D uLcd;
    varying vec3 vColor; varying vec2 vUV; varying float vDisplay;
    void main() {
      if (vDisplay < .5) {
        gl_FragColor = vec4(vColor,1.);
      }
      else {
        vec4 tile = vDisplay < 1.5 ? vec4(${textureWindow(1).map(n=>n.toFixed(10)).join(',')})
                                   : vec4(${textureWindow(2).map(n=>n.toFixed(10)).join(',')});
        vec2 uv=clamp(vec2(vUV.x,1.-vUV.y),0.,1.);
        gl_FragColor=texture2D(uLcd,tile.xy+uv*tile.zw,-.48);
      }
    }`;

  class GpuRenderer {
    constructor(canvas, scene, gl) {
      this.gl=gl;this.scene=scene;
      const program = this.program = gl.createProgram();
      const shaders = [[gl.VERTEX_SHADER,vertexShader],[gl.FRAGMENT_SHADER,fragmentShader]].map(([type, source]) => {
        const shader = gl.createShader(type);
        gl.shaderSource(shader,source); gl.compileShader(shader);
        if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error('Router shader unavailable');
        gl.attachShader(program,shader);
        return shader;
      });
      gl.linkProgram(program);
      shaders.forEach(s => gl.deleteShader(s));
      if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error('Router renderer unavailable');
      gl.useProgram(program);
      this.buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);
      gl.bufferData(gl.ARRAY_BUFFER,scene.vertices,gl.STATIC_DRAW);
      for (const [key,size,offset] of [['aPosition',3,0],['aColor',3,3],['aUV',2,6],['aDisplay',1,8],['aAntenna',1,9]]) {
        const index = gl.getAttribLocation(program,key);
        gl.enableVertexAttribArray(index); gl.vertexAttribPointer(index,size,gl.FLOAT,false,40,offset*4);
      }
      this.u = Object.fromEntries(['uAngle','uScale','uExtension'].map(k => [k,gl.getUniformLocation(program,k)]));
      this.sample = scene.snapshot; this.texture = gl.createTexture();
      this.aniso = gl.getExtension('EXT_texture_filter_anisotropic');
      gl.enable(gl.DEPTH_TEST); gl.clearColor(0,0,0,0);
      this.count = scene.vertices.length/10;
    }
    setTheme(look, vpnClock = false) {
      const {tint}=look,gl=this.gl;
      const vertices=shadedGeometry(this.scene,look,this.sample);
      if(vertices!==this.materialVertices){
        gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,vertices);
        this.materialVertices=vertices;
      }
      gl.bindTexture(gl.TEXTURE_2D,this.texture);
      if (this.textureTint !== tint || this.vpnClock !== vpnClock) {
        this.vpnClock = vpnClock;
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,displayAtlas(this.sample,tint,vpnClock));
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST_MIPMAP_NEAREST);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        if(this.aniso) gl.texParameterf(gl.TEXTURE_2D,this.aniso.TEXTURE_MAX_ANISOTROPY_EXT,
          Math.min(4,gl.getParameter(this.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
        gl.generateMipmap(gl.TEXTURE_2D);
        this.textureTint = tint;
      }
    }
    draw(cam) {
      const {gl,u} = this;
      gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(u.uAngle,cam.cy,cam.sy,cam.ct,cam.st);
      gl.uniform2f(u.uScale,2*cam.scale/cam.width,2*cam.scale/cam.height);
      gl.uniform1f(u.uExtension,cam.extension);
      gl.drawArrays(gl.TRIANGLES,0,this.count);
      // Native paints calibrated glass after the chassis; the WebGL and Canvas passes use the same quad.
      if(cam.cy>.24) {
        gl.disable(gl.DEPTH_TEST);
        for(const tri of this.scene.glassTriangles)gl.drawArrays(gl.TRIANGLES,tri*3,3);
        gl.enable(gl.DEPTH_TEST);
      }
    }
    dispose() {
      this.gl.deleteBuffer(this.buffer); this.gl.deleteTexture(this.texture); this.gl.deleteProgram(this.program);
    }
  }

  // Software fallback projects the same mesh continuously and resolves depth in a bounded local image.
  const littleEndian=new Uint8Array(new Uint32Array([0x01020304]).buffer)[0]===4;
  const rgbaWord=(r,g,b)=>littleEndian ? (255<<24)|(b<<16)|(g<<8)|r : (r<<24)|(g<<16)|(b<<8)|255;
  function lcdTextureIndex(panel,u,v) {
    const tile=glassTiles[panel],s=atlasScale;
    const x=tile.x*s+Math.round(clamp(u,0,1)*(tile.w*s-1));
    const y=tile.y*s+Math.round(clamp(1-v,0,1)*(tile.h*s-1));
    return atlasWidth*y+x;
  }

  // Paint only the two tiny glass faces in output pixels while the chassis uses its bounded buffer.
  function paintGlass(renderer,tri,w,h) {
    const v=renderer.materialVertices,p=renderer.projected,i=tri*30,j=tri*12,panel=v[i+8];
    const width=renderer.c.canvas.width,height=renderer.c.canvas.height;
    const sx=width/w,sy=height/h,ax=p[j]*sx,ay=p[j+1]*sy;
    const ux=p[j+4]*sx-ax,uy=p[j+5]*sy-ay,vx=p[j+8]*sx-ax,vy=p[j+9]*sy-ay;
    const area=ux*vy-uy*vx;
    if(area>=-.0001)return;
    const left=Math.max(0,Math.floor(ax+Math.min(0,ux,vx))),right=Math.min(width,Math.ceil(ax+Math.max(0,ux,vx)));
    const top=Math.max(0,Math.floor(ay+Math.min(0,uy,vy))),bottom=Math.min(height,Math.ceil(ay+Math.max(0,uy,vy)));
    const cols=right-left,rows=bottom-top;
    if(cols<1||rows<1)return;
    const layer=renderer.glassLayer;
    if(layer.width<cols||layer.height<rows||!renderer.glassImage){
      layer.width=Math.max(layer.width,Math.ceil(cols/32)*32);
      layer.height=Math.max(layer.height,Math.ceil(rows/16)*16);
      renderer.glassImage=renderer.glassContext.createImageData(layer.width,layer.height);
      renderer.glassPixels=new Uint32Array(renderer.glassImage.data.buffer);
    }
    const pixels=renderer.glassPixels,stride=layer.width,texture=renderer.texture;
    const stepB=vy/area,stepC=-uy/area;
    const uv=(b,c)=>{
      const f0=(1-b-c)*p[j+3],f1=b*p[j+7],f2=c*p[j+11],f=1/(f0+f1+f2);
      return texture[lcdTextureIndex(panel,(v[i+6]*f0+v[i+16]*f1+v[i+26]*f2)*f,
        (v[i+7]*f0+v[i+17]*f1+v[i+27]*f2)*f)];
    };
    // Four subpixel samples preserve the coverage of tiny square strokes at oblique angles.
    const db=[-.25*vy+.25*vx,.25*vy+.25*vx,-.25*vy-.25*vx,.25*vy-.25*vx].map(n=>n/area);
    const dc=[.25*uy-.25*ux,-.25*uy-.25*ux,.25*uy+.25*ux,-.25*uy+.25*ux].map(n=>n/area);
    for(let y=top;y<bottom;y++){
      const dst=(y-top)*stride;
      pixels.fill(0,dst,dst+cols);
      const dx=left+.5-ax,dy=y+.5-ay;
      let b=(dx*vy-dy*vx)/area,c=(ux*dy-uy*dx)/area;

      for(let x=left;x<right;x++,b+=stepB,c+=stepC){
        if(b<0||c<0||b+c>1)continue;
        let rb=0,g=0;
        for(let k=0;k<4;k++){
          const color=uv(b+db[k],c+dc[k]);
          rb+=color&0x00ff00ff;g+=color&0x0000ff00;
        }
        pixels[dst+x-left]=0xff000000|((rb>>>2)&0x00ff00ff)|((g>>>2)&0x0000ff00);
      }
    }
    renderer.glassContext.putImageData(renderer.glassImage,0,0,0,0,cols,rows);
    renderer.c.drawImage(layer,0,0,cols,rows,left,top,cols,rows);
  }
  class FlatRenderer {
    constructor(canvas,scene,still=false){
      this.c=canvas.getContext('2d');this.scene=scene;this.sample=scene.snapshot;
      this.scratch=document.createElement('canvas');this.sctx=this.scratch.getContext('2d');
      this.projected=new Float32Array(scene.vertices.length/10*4);
      this.glassTriangles=scene.glassTriangles;
      this.glassLayer=document.createElement('canvas');this.glassLayer.width=this.glassLayer.height=1;
      this.glassContext=this.glassLayer.getContext('2d');
      this.inks=new Uint32Array(scene.vertices.length/30);
      this.still=still;this.frameInterval=1000/30;
      this.discrete=false;
    }
    setTheme(look,vpnClock=false){
      const vertices=shadedGeometry(this.scene,look,this.sample);
      if(vertices!==this.materialVertices){
        this.materialVertices=vertices;
        for(let tri=0,i=3;tri<this.inks.length;tri++,i+=30){
          this.inks[tri]=rgbaWord(Math.round(vertices[i]*255),Math.round(vertices[i+1]*255),Math.round(vertices[i+2]*255));
        }
      }
      const atlas=displayAtlas(this.sample,look.tint,vpnClock);
      if(atlas!==this.atlas){
        this.atlas=atlas;
        const pixels=atlas.getContext('2d').getImageData(0,0,atlas.width,atlas.height);
        this.texture=new Uint32Array(pixels.data.buffer);
      }
    }
    draw(cam,moving=false){
      const start=performance.now(),canvas=this.c.canvas,v=this.materialVertices,p=this.projected;
      // Rasterize fewer pixels during motion and restore fine port detail on the final frame.
      const pixelBudget=moving ? 360000 : 1600000;
      const fit=this.still ? 1 : Math.min(1,Math.sqrt(pixelBudget/(canvas.width*canvas.height)));
      const w=Math.max(1,Math.round(canvas.width*fit)),h=Math.max(1,Math.round(canvas.height*fit));
      if(!this.frame || this.frame.width!==w || this.frame.height!==h){
        this.scratch.width=w;this.scratch.height=h;this.frame=this.sctx.createImageData(w,h);
        this.pixels=new Uint32Array(this.frame.data.buffer);this.depth=new Float32Array(w*h);
      }
      this.pixels.fill(0);this.depth.fill(-Infinity);
      const scaleX=cam.scale*w/cam.width,scaleY=cam.scale*h/cam.height;
      for(let i=0,j=0;i<v.length;i+=10,j+=4){
        const x=v[i],z=v[i+2],y=(v[i+9]>.5 ? .84+(v[i+1]-.84)*cam.extension : v[i+1])-1.48;
        const d=-cam.sy*x+cam.cy*z,depth=cam.st*y+cam.ct*d,inv=1/(1-depth*.028);
        p[j]=w*.5+scaleX*(cam.cy*x+cam.sy*z)*inv;p[j+1]=h*.5-scaleY*(cam.ct*y-cam.st*d)*inv;
        p[j+2]=depth*inv;p[j+3]=inv;
      }
      for(let tri=0,j=0,i=0;j<p.length;j+=12,i+=30,tri++){
        const ax=p[j],ay=p[j+1],bx=p[j+4],by=p[j+5],cx=p[j+8],cy=p[j+9];
        const ux=bx-ax,uy=by-ay,vx=cx-ax,vy=cy-ay,area=ux*vy-uy*vx;
        if(area>=-.0001)continue;
        const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)-.5));
        const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(h-1,Math.floor(Math.max(ay,by,cy)-.5));
        const dzB=p[j+6]-p[j+2],dzC=p[j+10]-p[j+2],zA=p[j+2];
        const db=vy/area,dc=-uy/area,ink=this.inks[tri],panel=v[i+8];
        for(let y=y0;y<=y1;y++){
          const dx=x0+.5-ax,dy=y+.5-ay;
          let b=(dx*vy-dy*vx)/area,c=(ux*dy-uy*dx)/area;
          for(let x=x0,n=y*w+x0;x<=x1;x++,n++,b+=db,c+=dc){
            const a=1-b-c;if(a<-.00001||b<-.00001||c<-.00001)continue;
            const depth=zA+b*dzB+c*dzC;if(depth<=this.depth[n])continue;
            this.depth[n]=depth;
            if(!panel){this.pixels[n]=ink;continue;}
            const f0=a*p[j+3],f1=b*p[j+7],f2=c*p[j+11],f=1/(f0+f1+f2);
            const u=(v[i+6]*f0+v[i+16]*f1+v[i+26]*f2)*f,vt=(v[i+7]*f0+v[i+17]*f1+v[i+27]*f2)*f;
            this.pixels[n]=this.texture[lcdTextureIndex(panel,u,vt)];
          }
        }
      }
      this.sctx.putImageData(this.frame,0,0);this.c.clearRect(0,0,canvas.width,canvas.height);
      this.c.drawImage(this.scratch,0,0,canvas.width,canvas.height);
      if(littleEndian && cam.cy>.24)for(const tri of this.glassTriangles)paintGlass(this,tri,w,h);
      if(!this.still){
        const took=performance.now()-start;
        this.frameInterval=.75*this.frameInterval+.25*clamp(took*1.15,1000/60,1000/18);
      }
    }
    dispose(){}
  }

  const defaultCopy = {
    label:'Router tour', previous:'Previous detail', next:'Next detail', demo:'Demo data',
    fields:{band:'Band',signal:'Signal',security:'Security',clients:'Clients',protocol:'Protocol',speed:'Link',dhcp:'DHCP clients'},
    steps:[
      {title:'Front display',body:'Read the tunnel status, throughput, and latency on the front LCD.'},
      {title:'Wireless radios',body:'The antennas show the wireless bands. Select a radio to view its network and channel.'},
      {title:'WAN port',body:'The WAN socket connects the router to its upstream network.'},
      {title:'LAN ports',body:'The LAN sockets connect local devices. Each link reports its own speed.'}
    ]
  };
  function copyForLanguage() {
    const all = window.FH_ROUTER_TOUR_COPY || {};
    const lang = document.documentElement.lang || 'en';
    const copy = all[lang] || all[lang.split('-')[0]] || all.en || defaultCopy;
    return {...defaultCopy,...copy,fields:{...defaultCopy.fields,...copy.fields}};
  }
  function sampleRows(part,sample,lang,fields) {
    const number = n => new Intl.NumberFormat(lang,{maximumFractionDigits:1}).format(n);
    const units={ru:'Мбит/с',en:'Mbit/s',de:'Mbit/s',fr:'Mbit/s',es:'Mbit/s',ja:'Mbit/s',zh:'Mbit/s',ar:'ميغابت/ث'};
    const unit=units[lang.split('-')[0]] || 'Mbit/s';
    const speed=value=>Number.isFinite(value)?number(value)+' '+unit:'—';
    if(part.key==='lcd')return [
      ['VPN',sample.vpn.toUpperCase()],['↓',speed(sample.downloadMbps)],['↑',speed(sample.uploadMbps)],
      ['Ping',number(sample.latencyMs)+' ms']
    ];
    if(part.family===1)return [['SSID','FoxHole'],[fields.band,number(part.key==='radio0'?2.4:5)+' '+(fields.ghz||'GHz')],[fields.signal,part.key==='radio0'?'−46 dBm':'−54 dBm'],
      [fields.security,'WPA3-SAE'],[fields.clients,number(3)]];
    if(!part.port)return [];
    const port=sample.ports.find(p=>p.id===part.port);if(!port)return [];
    const link=port.connected?speed(port.linkMbps):'—';
    if(part.port==='wan')return [['WAN','eth0'],[fields.protocol,'DHCP'],[fields.speed,link],['IPv4','1.1.1.1']];
    return [];
  }
  function element(tag, className, parent) {
    const child = document.createElement(tag);
    if (className) child.className = className;
    if (parent) parent.append(child);
    return child;
  }

  class RouterTour extends HTMLElement {
    connectedCallback() {
      if (this.abort) return;
      this.abort = new AbortController();
      const opts = {signal:this.abort.signal};
      this.position = this.target = this.step = this.offset = this.targetOffset = 0;
      this.style.setProperty('--fh-tour-stop-count',String(finalStop));
      this.frame = 0; this.tickTime = 0; this.openCard = true; this.drawn = false;
      this.replaceChildren();
      const sticky = this.sticky = element('div','fh-tour-sticky',this);
      const deck = element('div','fh-tour-deck',sticky);
      this.viewport = element('div','fh-tour-viewport',deck);
      const track = element('div','fh-tour-runway',this.viewport);
      this.stage = element('div','fh-tour-stage',track);
      this.stage.dir = 'ltr';
      this.canvas = element('canvas','fh-tour-canvas',this.stage);
      this.canvas.setAttribute('aria-hidden','true');
      this.clockButton = element('button','fh-tour-clock',this.stage);
      this.clockButton.type='button'; this.clockButton.hidden=true;
      try { this.vpnClock = localStorage.getItem('fh-guide-router-clock') === 'vpn'; } catch { this.vpnClock=false; }
      this.clockButton.dataset.part='clock';
      this.clockButton.addEventListener('click',e=>this.activatePart(7,e),opts);
      this.leader = element('span','fh-tour-leader',this.stage);
      this.leader.setAttribute('aria-hidden','true');
      this.pins = [];
      tourStops.forEach(part=>{
        const i=part.detail;if(i===7)return;
        const button=element('button','fh-tour-pin',this.stage);
        this.pins[i]=button;button.type='button';button.hidden=true;button.dataset.part=part.key;
        if(i===5||i===6){button.classList.add('fh-tour-rear-action');button.dataset.caption=part.key.toUpperCase();}
        button.addEventListener('click',event=>this.activatePart(i,event),opts);
      });
      this.card = element('div','fh-tour-popover',this.stage);
      this.card.dir='ltr';
      this.cardNote = element('p','fh-tour-card-note',this.card);
      this.cardRows = element('dl','fh-tour-readings',this.card);
      this.stage.tabIndex=0;
      this.stage.setAttribute('role','region');
      this.media = matchMedia('(prefers-reduced-motion: reduce)');
      this.media.addEventListener('change',() => this.measure(),opts);
      this.refreshCopy();
      this.observer = new MutationObserver(changes => {
        if (changes.some(change => change.attributeName === 'lang')) this.refreshCopy();
        if (changes.some(change => change.attributeName !== 'lang')) this.refreshTheme();
      });
      this.observer.observe(document.documentElement,{attributes:true,attributeFilter:['lang','data-theme','data-palette','data-accent']});
      this.resize = new ResizeObserver(() => this.measure());
      this.cardMeasure=new ResizeObserver(([entry])=>{
        const box=entry.borderBoxSize?.[0];
        if(box?.inlineSize && box.blockSize){this.cardSize={width:box.inlineSize,height:box.blockSize};this.schedule(true);}
      });
      this.cardMeasure.observe(this.card);
      this.resize.observe(this.stage); this.resize.observe(this.sticky); this.resize.observe(document.body);
      this.observed = new IntersectionObserver(([entry]) => {
        this.visible = entry.isIntersecting;
        if (this.visible) this.measure();
        else {
          document.documentElement.removeAttribute('data-router-reading');
          if (this.frame) { cancelAnimationFrame(this.frame); this.frame = 0; }
        }
      },{rootMargin:'200px 0px'});
      this.observed.observe(this);
      window.addEventListener('scroll',() => {
        if (!this.visible || this.media.matches) return;
        this.targetOffset = 0;
        this.scrollPending=true;
        this.schedule();
      },{passive:true,signal:this.abort.signal});
      window.addEventListener('resize',() => this.measure(),opts);
      this.stage.addEventListener('keydown',event=>{
        const rtl=document.documentElement.dir==='rtl';
        const delta=event.key==='ArrowRight'?(rtl?-1:1):event.key==='ArrowLeft'?(rtl?1:-1):0;
        if(delta){event.preventDefault();this.select(clamp(this.step+delta,0,finalStop));}
      },opts);
      this.enableDrag(opts);
    }

    refreshCopy() {
      this.copy = copyForLanguage();
      this.stage.setAttribute('aria-label',this.copy.label);
      this.updateReadout();
    }
    updateReadout() {
      const part=tourStops[this.step], detail=part.detail, texts=this.copy.actions||{}, fields=this.copy.fields;
      const lang=document.documentElement.lang||'en', unit=fields.ghz||'GHz';
      const labels=tourStops.map(p=>{
        if(p.family===1)return 'Wi-Fi · '+new Intl.NumberFormat(lang).format(p.key==='radio0'?2.4:5)+' '+unit;
        if(p.port){const id=p.port.toUpperCase().replace(/^LAN(\d)$/,'LAN $1');return p.cable?(fields.cable||'Cable')+' · '+id:id;}
        if(p.key==='clock')return texts.clock||'Uptime';
        if(p.key==='body')return fields.chassis||'Chassis';
        if(p.key==='reset'||p.key==='reboot')return p.key.toUpperCase();
        return this.copy.steps[p.family].title;
      });
      const authored=this.copy.partNotes || {};
      const noteKey={lcd:'lcd',radio0:'radio24',radio1:'radio5',reboot:'reboot',reset:'reset',clock:'clock',body:'body',lan1:'ports',wan:'wan'}[part.key];
      const fallback={radio0:texts.radio24,radio1:texts.radio5,reboot:texts.reboot,reset:texts.reset,clock:texts.clockHelp,wan:''};
      const note=authored[noteKey] ?? fallback[part.key] ?? this.copy.steps[part.family].body;
      const clockLabel=this.vpnClock?fields.uptime:fields.vpnTime;
      this.clockButton.setAttribute('aria-label',clockLabel);this.clockButton.title=(texts.clockHelp||'')+' '+clockLabel;
      this.clockButton.setAttribute('aria-pressed',String(this.vpnClock));this.clockButton.setAttribute('aria-expanded',String(detail===7&&this.openCard));
      tourStops.forEach((stop,index)=>{
        const pin=this.pins[stop.detail];
        if(pin){pin.setAttribute('aria-label',labels[index]);pin.title=labels[index];pin.setAttribute('aria-expanded',String(index===this.step && this.openCard));}
      });
      this.cardNote.textContent=note;
      this.cardNote.hidden=!this.cardNote.textContent;
      this.card.dir=document.documentElement.dir||'ltr';this.cardRows.replaceChildren();
      if(this.scene && detail!==7){
        for(const [key,value] of sampleRows(part,this.scene.snapshot,lang,fields)){
          const row=element('div','',this.cardRows);
          element('dt','',row).textContent=key;element('dd','',row).textContent=value;
        }
      } else if (this.scene && detail===7) {
        const sample=this.scene.snapshot;
        const seconds=this.vpnClock ? sample.vpnUptimeSeconds : sample.routerUptimeSeconds;
        const row=element('div','',this.cardRows);
        element('dt','',row).textContent=this.vpnClock ? fields.vpnTime : fields.uptime;
        element('dd','',row).textContent=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
      }
    }

    refreshTheme() {
      this.renderer?.setTheme(surfaceAppearance(this),this.vpnClock);
      this.schedule(true);
    }
    restoreCanvas() {
      const next = element('canvas','fh-tour-canvas');
      next.setAttribute('aria-hidden','true');
      this.canvas.replaceWith(next); this.canvas = next;
      return next;
    }
    initialise() {
      if (this.renderer || this.failed) return;
      try {
        this.scene = readScene();
        const gl = this.canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'high-performance'});
        if (gl) {
          try {
            this.renderer = new GpuRenderer(this.canvas,this.scene,gl);
            this.canvas.addEventListener('webglcontextlost',e => {
              e.preventDefault();
              this.renderer = new FlatRenderer(this.restoreCanvas(),this.scene);
              this.refreshTheme();
            },{once:true,signal:this.abort.signal});
          } catch {
            this.renderer = new FlatRenderer(this.restoreCanvas(),this.scene);
          }
        } else this.renderer = new FlatRenderer(this.canvas,this.scene);
        this.refreshTheme(); this.updateReadout();
      } catch {
        this.failed = true; this.stage.classList.add('fh-tour-unavailable');
      }
    }
    measure() {
      if (!this.isConnected || !this.visible) return;
      this.initialise();
      const {width,height} = this.stage.getBoundingClientRect();
      if (!width || !height) return;
      this.w = width; this.h = height;
      const ratio = Math.min(window.devicePixelRatio || 1,3,Math.sqrt(3000000/(width*height)));
      const w = Math.round(width*ratio), h = Math.round(height*ratio);
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w; this.canvas.height = h;
      }
      const top = this.getBoundingClientRect().top + window.scrollY;
      this.pageStart = top - window.innerHeight * .70;
      this.travel = this.offsetHeight + window.innerHeight * .38;
      if (!this.media.matches) this.updateScroll();
      this.schedule(true);
    }
    scrollValue() {
      if (!this.travel || this.travel<=0) return this.target;
      return clamp(finalStop*(window.scrollY-this.pageStart)/this.travel,0,finalStop);
    }
    updateScroll() {
      const raw=this.scrollValue();
      if(this.lastScrollValue===undefined || raw>this.lastScrollValue){
        this.target=raw;
        this.overrideStep=null;
      } else if(raw<this.lastScrollValue){
        // Scrolling back releases the page. Resume from the front on a fresh visit.
        if(raw===0){this.target=0;this.overrideStep=null;}
      }
      this.lastScrollValue=raw;
    }
    select(i) {
      this.lcdZoom=false;this.overrideStep=i;
      this.target = i; this.step = i; this.openCard = true;
      this.targetOffset = 0; this.updateReadout(); this.schedule(true);
    }
    enableDrag(opts) {
      let drag,dragged=false;
      this.stage.addEventListener('click',e=>{
        if(e.target===this.canvas && !dragged && this.hitsBody(e))this.select(visitIndex.get(14));
      },opts);
      this.stage.addEventListener('pointerdown',e => {
        dragged=false;
        if (e.button !== 0 || e.target !== this.canvas || !this.renderer || this.renderer.discrete) return;
        drag = {id:e.pointerId,x:e.clientX,y:e.clientY,offset:this.targetOffset,locked:false};
      },opts);
      this.stage.addEventListener('pointermove',e => {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX-drag.x, dy = e.clientY-drag.y;
        if (!drag.locked) {
          if (Math.abs(dy)>8 && Math.abs(dy)>Math.abs(dx)) { drag = null; return; }
          if (Math.abs(dx)<8) return;
          drag.locked = true;dragged=true;this.dragging=true;this.lcdZoom=false;
          this.stage.setPointerCapture(e.pointerId);
        }
        this.targetOffset = drag.offset+dx*2*Math.PI/Math.max(220,this.w);
        this.schedule();
      },opts);
      const release = event => {
        if (!drag || (event && event.pointerId !== drag.id)) return;
        drag = null;
        if (this.dragging) { this.dragging=false; this.schedule(true); }
      };
      this.stage.addEventListener('pointerup',release,opts);
      this.stage.addEventListener('lostpointercapture',release,opts);
      this.stage.addEventListener('pointercancel',release,opts);
      this.stage.addEventListener('pointerleave',() => { if (!drag?.locked) release(); },opts);
    }

    schedule(force=false) {
      this.dirty ||= force;
      if (!this.visible || this.frame || !this.renderer || !this.w) return;
      this.frame = requestAnimationFrame(time => this.draw(time));
    }
    draw(time) {
      this.frame = 0;
      if (this.scrollPending) { this.scrollPending=false; this.updateScroll(); }
      if (this.drawn && !this.dragging && this.renderer.frameInterval && time-this.tickTime<this.renderer.frameInterval) { this.schedule(); return; }
      const snap = this.media.matches || this.renderer.discrete || !this.drawn;
      const delta = this.target-this.position, offsetDelta = this.targetOffset-this.offset;
      const factor = snap ? 1 : 1-Math.exp(-clamp(time-this.tickTime,1,64)/85);
      const last = this.position, lastOffset = this.offset;
      this.position = Math.abs(delta)<.001 ? this.target : this.position+delta*factor;
      this.offset = this.dragging || Math.abs(offsetDelta)<.001 ? this.targetOffset : this.offset+offsetDelta*factor;
      this.tickTime = time;
      const i = this.overrideStep??Math.round(this.position);
      if (i !== this.step) { this.step=i; this.lcdZoom=false; this.openCard=true; this.updateReadout(); this.dirty=true; }
      const pos = this.renderer.discrete || this.media.matches ? i : this.position;
      const moving=this.dragging || this.position!==this.target || this.offset!==this.targetOffset;
      if (this.dirty || (!this.renderer.discrete && (last !== this.position || lastOffset !== this.offset))) {
        const cam = camera(this.w,this.h,pos,tourPoses);
        const yaw = Math.atan2(cam.sy,cam.cy)+this.offset;
        cam.sy=Math.sin(yaw); cam.cy=Math.cos(yaw);
        if(this.lcdZoom && i===0 && this.position<.02){cam.cy=1;cam.sy=0;cam.ct=1;cam.st=0;cam.scale*=1.18;}
        else fitTourHandles(cam,this.scene);
        this.renderer.draw(cam,moving); this.placePins(cam);
        this.drawn=true; this.dirty=false;
      }
      if (!snap && (this.position !== this.target || this.offset !== this.targetOffset)) this.schedule();
    }
    activatePart(detail,event){
      if(event?.detail)detail=this.nearestPin(event,detail);
      const index=visitIndex.get(detail);
      if(detail===7){
        this.vpnClock=!this.vpnClock;
        try {localStorage.setItem('fh-guide-router-clock',this.vpnClock?'vpn':'uptime');} catch {}
        this.select(index);this.refreshTheme();return;
      }
      if(detail===0){
        const zoom=this.step!==index || !this.lcdZoom;
        this.select(index);this.lcdZoom=zoom;this.schedule(true);return;
      }
      if(detail===14){this.select(index);return;}
      if(index===this.step){this.openCard=!this.openCard;this.updateReadout();this.schedule(true);}
      else this.select(index);
    }
    nearestPin(event,fallback){
      if(!this.hitPoints)return fallback;
      const rect=this.stage.getBoundingClientRect(),x=event.clientX-rect.left,y=event.clientY-rect.top;
      let best=fallback,distance=Infinity;
      for(const part of tourStops){
        const k=part.detail,point=this.hitPoints[k],pin=k===7?this.clockButton:this.pins[k];
        if(!point || pin.hidden)continue;
        const d=Math.hypot(point[0]-x,point[1]-y);if(d<distance){distance=d;best=k;}
      }
      return best;
    }
    hitsBody(event){
      if(!this.lastCam)return false;
      const rect=this.stage.getBoundingClientRect(),x=event.clientX-rect.left,y=event.clientY-rect.top;
      const vertices=[];
      for(const z of [-1.65,1.60])for(const h of [-.69,.80])for(const w of [-3.24,3.24])vertices.push(project(this.lastCam,w,h,z));
      return [[0,1,3,2],[4,5,7,6],[0,2,6,4],[1,3,7,5],[0,1,5,4],[2,3,7,6]].some(face=>{
        const cross=face.map((k,i)=>{const a=vertices[k],b=vertices[face[(i+1)%4]];return (b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);});
        return cross.every(c=>c>=0)||cross.every(c=>c<=0);
      });
    }
    placePins(cam) {
      const front=cam.cy>.30,rear=cam.cy<-.38;
      const points=this.scene.anchors.map(point=>project(cam,...point));
      if(this.scene.clockAnchor)points[7]=project(cam,...this.scene.clockAnchor);
      this.hitPoints=points;this.lastCam=cam;
      for(const part of tourStops){
        const i=part.detail,point=points[i],pin=i===7?this.clockButton:this.pins[i];
        pin.hidden=!point || (part.side==='front'&&!front) || (part.side==='rear'&&!rear);
        if(!pin.hidden)pin.style.transform=`translate3d(${point[0]}px,${point[1]}px,0) translate(-50%,-50%)`;
      }
      const detail=tourStops[this.step].detail,marker=detail===7?this.clockButton:this.pins[detail];
      const show=this.openCard && !marker.hidden;
      this.card.hidden=this.leader.hidden=!show;if(!show)return;
      const [x,y]=points[detail];
      const w=this.cardSize?.width || 150, h=this.cardSize?.height || 72;
      const left=clamp(x<this.w*.5?x+31:x-w-31,8,Math.max(8,this.w-w-8));
      const top=clamp(y-h-22,8,Math.max(8,this.h-h-12));
      this.card.style.transform=`translate3d(${left}px,${top}px,0)`;
      const dx=clamp(x,left+6,left+w-6)-x,dy=top+h-4-y;
      this.leader.style.transform=`translate3d(${x}px,${y}px,0) rotate(${Math.atan2(dy,dx)}rad) scaleX(${Math.hypot(dx,dy)})`;
    }

    disconnectedCallback() {
      this.abort?.abort(); this.abort=null;
      document.documentElement.removeAttribute('data-router-reading');
      this.observed?.disconnect(); this.cardMeasure?.disconnect(); this.resize?.disconnect(); this.observer?.disconnect();
      if (this.frame) cancelAnimationFrame(this.frame);
      this.renderer?.dispose(); this.renderer=null; this.failed=false;
      this.lastScrollValue=undefined;this.overrideStep=null;this.visible=false;this.dragging=false;
    }
  }
  // Inline phone examples share a single offscreen render, independently of the tour camera.
  let miniRenderer, miniCanvas, miniAppearance;
  const miniFrames=new Map();
  function trimModel(canvas) {
    const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
    const data=c.getImageData(0,0,w,h).data;
    let left=w,right=0,top=h,bottom=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      if(data[(y*w+x)*4+3]<8)continue;
      left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
    }
    const result=document.createElement('canvas');
    result.width=Math.max(1,right-left+5);result.height=Math.max(1,bottom-top+5);
    result.getContext('2d').drawImage(canvas,2-left,2-top);return result;
  }
  function miniFrame(host) {
    const look=surfaceAppearance(host),key=look.key;
    const search=host.getAttribute('state')==='ready';
    if(miniAppearance!==key){miniAppearance=key;miniFrames.clear();}
    if(miniFrames.has(search))return miniFrames.get(search);
    const scene=readScene();
    if (!miniRenderer) {
      miniCanvas=document.createElement('canvas'); miniCanvas.width=720; miniCanvas.height=560;
      const gl=miniCanvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'low-power'});
      try { if(gl) miniRenderer=new GpuRenderer(miniCanvas,scene,gl); } catch { miniRenderer=null; }
      if(!miniRenderer) {
        miniCanvas=document.createElement('canvas');miniCanvas.width=720;miniCanvas.height=560;
        miniRenderer=new FlatRenderer(miniCanvas,scene,true);
      }
    }
    miniRenderer.sample={...scene.snapshot,miniature:true,demoSearch:search};
    miniRenderer.setTheme(look,search);
    const cam=camera(720,560,0);miniRenderer.draw(cam);
    const image=document.createElement('canvas');image.width=720;image.height=560;
    const ctx=image.getContext('2d');
    ctx.drawImage(miniCanvas,0,0);
    const result=trimModel(image);miniFrames.set(search,result);return result;
  }
  class RouterModel extends HTMLElement {
    connectedCallback() {
      if(this.observer)return;
      this.canvas=document.createElement('canvas');this.canvas.width=720;this.canvas.height=390;this.replaceChildren(this.canvas);
      this.dirty=true;
      this.observer=new MutationObserver(()=>{this.dirty=true;this.queuePaint();});
      this.observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','data-palette','data-accent','data-startup']});
      this.intersection=new IntersectionObserver(()=>this.queuePaint(),{rootMargin:'140px 0px'});this.intersection.observe(this);
      this.sizing=new ResizeObserver(()=>this.queuePaint());this.sizing.observe(this);
      this.queuePaint();
    }
    queuePaint(){
      if(!this.isConnected || !this.dirty || this.paintTimer)return;
      this.paintTimer=setTimeout(()=>{this.paintTimer=0;this.paint();},0);
    }
    paint(){
      if(!this.dirty || ['loading','settings'].includes(document.documentElement.dataset.startup))return;
      const r=this.getBoundingClientRect();
      if(!r.width || !r.height || r.bottom< -140 || r.top>innerHeight+140)return;
      const image=miniFrame(this);this.canvas.width=image.width;this.canvas.height=image.height;
      this.canvas.getContext('2d').drawImage(image,0,0);this.dirty=false;
    }
    disconnectedCallback(){
      this.observer?.disconnect();this.sizing?.disconnect();this.intersection?.disconnect();
      clearTimeout(this.paintTimer);this.paintTimer=0;this.observer=null;
    }
  }
  if (!customElements.get('fh-router-model')) customElements.define('fh-router-model',RouterModel);
  if (!customElements.get('fh-router-tour')) customElements.define('fh-router-tour',RouterTour);
})();
