// Offline viewer for the bundled FoxHole GLB. No loader, worker, or remote resources are required.
(() => {
  'use strict';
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
  // Re-surface solid trim within its GLB bounds. Keep the sockets, pins,
  // labels, LCD planes and antenna pivots in their authored coordinates.
  function machinedPart(name,world) {
    const shell=/^Pixel_(Base_Shadow|Lower_Armor|Core_Housing|Upper_Gasket|Stepped_Lid_Rim|Orange_Lid(_Understep)?)$/.test(name);
    const led=/_LED$|_Terminal_Light$/.test(name);
    const aerial=/_Spine$|_Terminal$|_Joint$/.test(name);
    const trim=/_Frame_(Top|Bottom|Left|Right)$|_Bezel(_(Top|Bottom|Left|Right))?$|_Boot$|_Plug_Body$|_Square_Head$|_Face$|_Recess$|_Cavity$|_Cartridge$/.test(name);
    if(!shell&&!led&&!aerial&&!trim)return;
    const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
    for(let i=0;i<world.length;i++){
      const k=i%3;lo[k]=Math.min(lo[k],world[i]);hi[k]=Math.max(hi[k],world[i]);
    }
    const center=hi.map((x,k)=>(x+lo[k])*.5),extent=hi.map((x,k)=>(x-lo[k])*.5);
    if(Math.min(...extent)<.008)return;
    const axis=shell||aerial||/_Cartridge$/.test(name)?1:2,a=(axis+1)%3,b=(axis+2)%3;
    const minor=Math.min(extent[a],extent[b]),h=extent[axis];
    const radius=Math.min(minor*.96,shell?.235:led?minor:Math.min(.055,minor*.48));
    const bevel=Math.min(radius*.78,h*.58,shell?.045:led?.018:.016);
    const steps=shell?6:led?3:aerial?2:1,ring=4*(steps+1);
    const positions=[],normals=[],indices=[];
    const profile=shell?[-90,-45,0,0,45,90]:[-90,0,0,90];
    for(let row=0;row<profile.length;row++){
      const t=profile[row]*Math.PI/180,s=Math.sin(t),c=Math.cos(t);
      const d=(row<profile.length/2?-1:1)*(h-bevel)+bevel*s;
      const r=radius-bevel*(1-c);
      for(let k=0;k<4;k++)for(let j=0;j<=steps;j++){
        const angle=(k+j/steps)*Math.PI/2,x=Math.cos(angle),y=Math.sin(angle);
        const p=positions.length;
        positions[p+axis]=center[axis]+d;
        positions[p+a]=center[a]+(k===0||k===3?1:-1)*(extent[a]-radius)+x*r;
        positions[p+b]=center[b]+(k<2?1:-1)*(extent[b]-radius)+y*r;
        normals[p+axis]=s;normals[p+a]=x*c;normals[p+b]=y*c;
      }
      if(row)for(let j=0;j<ring;j++){
        const u=(row-1)*ring+j,v=(row-1)*ring+(j+1)%ring;
        indices.push(u,v,v+ring,u,v+ring,u+ring);
      }
    }
    const top=(profile.length-1)*ring;
    for(let j=1;j<ring-1;j++)indices.push(0,j+1,j,top,top+j,top+j+1);
    return {positions,normals,indices};
  }
  // Roughness, metal fraction and cavity visibility.
  const finishes={
    inset:[.84,0,.56],darkMetal:[.48,.38,.84],body:[.60,.12,1],edge:[.36,.66,1],
    top:[.49,.17,1],topShade:[.56,.15,.83],edgeHi:[.28,.76,1],rubber:[.85,0,.82],
    metal:[.35,.69,.96],screw:[.29,.82,.93],displayFrame:[.49,.32,.72],ink:[.72,0,1],
    contact:[.24,.79,.99],accent:[.42,.16,1],cable:[.68,.01,.94]
  };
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
    const vertices = [], surfaces = [], faceNormals=[], anchors = [], glassTriangles=[];
    const snapshot=demoInstruments(gltf.nodes[gltf.scenes[gltf.scene].nodes[0]].extras.displaySnapshot);
    const materialRows=[],faceLight=[],roles=gltf.materials.map(m=>(m.name||'').replace(/^pixel:/,''));
    function append(prim, name, matrix, antenna) {
      const attr = prim.attributes;
      const p = accessor(attr.POSITION);
      const uv = attr.TEXCOORD_0 == null ? null : accessor(attr.TEXCOORD_0);
      let indices = prim.indices == null ? null : accessor(prim.indices);
      const color = (gltf.materials[prim.material].pbrMetallicRoughness?.baseColorFactor || [1,1,1]).slice(0,3).map(srgb);
      const screen = name === 'Monochrome_Pixel_Display' ? 1 : name === 'Router_VPN_Uptime_Display' ? 2 : 0;
      if(screen)roles[prim.material]=screen===1?'lcd':'clock';
      let world = new Float32Array(p.length);
      for (let i = 0; i < p.length; i += 3) world.set(transform(matrix, p[i], p[i+1], p[i+2]), i);
      const part=!screen&&machinedPart(name,world);
      if(part){world=part.positions;indices=part.indices;}
      const mappedUV=screen ? glassCoordinates(world) : part?null:uv;
      const count = indices ? indices.length : world.length/3;
      const role=roles[prim.material],finish=finishes[role]||[.29,.03,1];
      const cavity=/_Cavity$/.test(name)?.24:/_Inner_|_Pocket$|_Latch_Wall/.test(name)?.66:1;
      for (let i = 0; i < count; i += 3) {
        const tri = indices ? [indices[i],indices[i+1],indices[i+2]] : [i,i+1,i+2];
        const [a,b,c] = tri.map(index => index*3);
        const ux = world[b]-world[a], uy = world[b+1]-world[a+1], uz = world[b+2]-world[a+2];
        const vx = world[c]-world[a], vy = world[c+1]-world[a+1], vz = world[c+2]-world[a+2];
        const nx = uy*vz-uz*vy, ny = uz*vx-ux*vz, nz = ux*vy-uy*vx;
        const n = Math.hypot(nx,ny,nz);
        if (n < .0000001) continue;
        const light = .76+.24*(ny*.81+nz*.40-nx*.42)/n;
        faceNormals.push(nx/n,ny/n,nz/n);
        materialRows.push(prim.material);faceLight.push(light);
        if(screen)glassTriangles.push(vertices.length/30);
        for (const j of tri) {
          const k=j*3;
          if(part)surfaces.push(part.normals[k],part.normals[k+1],part.normals[k+2]);
          else surfaces.push(nx/n,ny/n,nz/n);
          surfaces.push(finish[0],finish[1],finish[2]*cavity);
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
    cachedScene.surfaces=new Float32Array(surfaces);
    cachedScene.faceNormals=new Float32Array(faceNormals);
    cachedScene.faceLight=new Float32Array(faceLight);cachedScene.roleNames=roles;
    return cachedScene;
  }

  const lcdImages=new Map(), atlasScale=2, atlasWidth=1024*atlasScale, atlasHeight=256*atlasScale;
  // Main glass measures 3.04 × .76 model units; the clock is .80 × .30.
  const glassTiles=[null,{x:8,y:8,w:600,h:150},{x:640,y:8,w:224,h:84}];
  function textureWindow(panel) {
    const {x,y,w,h}=glassTiles[panel],s=atlasScale;
    return [(x*s+.5)/atlasWidth,(y*s+.5)/atlasHeight,(w*s-1)/atlasWidth,(h*s-1)/atlasHeight];
  }
  function displayAtlas(sample,tint,vpnClock=false) {
    const mini=sample.miniature===true;
    const history=(sample.trafficHistoryMbps||[]).filter(Number.isFinite);
    const key=JSON.stringify([tint,mini,sample.demoSearch,vpnClock,sample.gameMode,sample.vpn,
      sample.downloadMbps,sample.uploadMbps,sample.latencyMs,history,sample.cpuPercent,
      sample.ramPercent,sample.flashUsedPercent,sample.temperatureC,sample.routerUptimeSeconds,sample.vpnUptimeSeconds]);
    if(lcdImages.has(key))return lcdImages.get(key);
    const atlas=document.createElement('canvas');
    atlas.width=atlasWidth;atlas.height=atlasHeight;
    const c=atlas.getContext('2d');
    c.scale(atlasScale,atlasScale);
    const tone=(base,amount)=>'#'+mixedColor(base,parseInt(tint.slice(1),16),amount).toString(16).padStart(6,'0');
    const ink=tint?'#071b24':'#f3f9f9',signal=tint?tone(0x061827,.38):'#f5fbfb';
    const muted=tint?'#253c43':'#c0cfcf',white='#f7fcfd';
    const band=tint?tone(0x081b26,.14):'#080c0d';
    function face(index,header) {
      const tile=glassTiles[index],w=tile.w,h=tile.h;
      c.save();c.translate(tile.x,tile.y);
      // Extend both substrate and header under the bezel for mipmap sampling.
      const glass=c.createLinearGradient(0,0,w*.07,h);
      glass.addColorStop(0,tint?tone(0xb9d1da,.16):'#101819');
      glass.addColorStop(.36,tint?tone(0xf2fcfc,.085):'#030607');
      glass.addColorStop(1,tint?tone(0xd2e7eb,.14):'#000000');
      c.fillStyle=glass;c.fillRect(-6,-6,w+12,h+12);
      if(header){
        c.fillStyle=band;c.fillRect(-6,-6,w+12,header+6);
        c.fillStyle=tint?'#ffffff9c':'#def6f641';c.fillRect(0,header,w,1);
      }
      c.beginPath();c.rect(0,0,w,h);c.clip();
      c.lineCap='round';c.lineJoin='round';
      c.textAlign='center';c.textBaseline='alphabetic';
      c.direction='ltr';
    }
    function label(value,x,y,size,room,color=ink) {
      c.font='700 '+size+'px Arial, Helvetica, sans-serif';
      c.fillStyle=color;
      c.fillText(value,x,Math.round((y+size*.355)*2)/2,room);
    }
    function stroke(path,color,width) {
      c.strokeStyle=color;c.lineWidth=width;c.stroke(new Path2D(path));
    }
    // Hand-drawn instrument figures use a shared cap height, baseline and stroke.
    const figures=[
      'M10 4H24L30 10V40L24 46H10L4 40V10Z',
      'M6 13L17 4V46M6 46H28',
      'M4 13V10L10 4H24L30 10V18L26 23L8 34L4 39V46H30',
      'M4 4H30V10L16 24H24L30 30V40L24 46H10L4 40',
      'M22 4L4 29V32H32M25 18V46',
      'M30 4H5V23H24L30 29V40L24 46H10L4 40',
      'M28 4H17L4 18V40L10 46H24L30 40V29L24 23H4',
      'M4 11V4H30V10L12 46',
      'M10 4H24L30 10V18L24 24H10L4 18V10ZM10 24L4 30V40L10 46H24L30 40V30L24 24',
      'M6 46H17L30 32V10L24 4H10L4 10V21L10 27H30'
    ];
    function digits(value,x,y,height,room) {
      const chars=String(value).split('');
      if(!/^\d+(\.\d+)?$/.test(value)){label('—',x,y,height,room);return;}
      const advance=ch=>ch==='.'?17:41;
      const width=chars.reduce((n,ch)=>n+advance(ch),-7);
      const scale=Math.min(height/50,room/width);
      c.save();c.translate(x-width*scale/2,y-25*scale);c.scale(scale,scale);
      c.lineJoin='bevel';c.lineCap='square';
      for(const ch of chars){
        if(ch==='.'){c.fillStyle=ink;c.fillRect(0,40,10,10);}
        else stroke(figures[Number(ch)],ink,7.5);
        c.translate(advance(ch),0);
      }
      c.restore();
    }
    function mark(kind,x,y,color) {
      c.save();c.translate(x,y);
      if(kind==='heart'){
        c.fillStyle=color;
        c.fill(new Path2D('M0 9L-9 0Q-14 -6 -7 -9Q-3 -11 0 -7Q3 -11 7 -9Q14 -6 9 0Z'));
      }else{
        const paths={
          down:'M0 -10V5M-7 -2L0 5L7 -2M-9 10H9',
          up:'M0 5V-10M-7 -3L0 -10L7 -3M-9 10H9',
          pulse:'M-13 0H-7L-3 -9L3 9L7 0H13',
          shield:'M0 -10L9 -7V-1Q9 6 0 10Q-9 6 -9 -1V-7Z'+(sample.vpn==='on'?'M-4 0L-1 3L4 -3':''),
          pad:'M-6 -7H6Q10 -7 11 -2L13 6Q13 10 9 8L5 4H-5L-9 8Q-13 10 -13 6L-11 -2Q-10 -7 -6 -7ZM-7 -1H-3M-5 -3V1M4 0H4.5M7 -3H7.5',
          route:'M-10 7H-6Q-3 7 0 0T6 -7H10M5 -11L10 -7L5 -3M-10 -7H-6L-4 -6M4 6L6 7H10M5 3L10 7L5 11'
        };
        stroke(paths[kind],color,kind==='pad'||kind==='route'?2.6:3.4);
      }
      c.restore();
    }
    function plot(x,y,w,h) {
      if(history.length<2)return;
      const low=Math.min(...history),high=Math.max(...history);
      const points=history.map((n,i)=>[x+w*i/(history.length-1),y+h*(high===low ? .5 : (high-n)/(high-low))]);
      const [endX,endY]=points[points.length-1];
      c.save();c.beginPath();c.moveTo(...points[0]);
      for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
      c.strokeStyle=signal;c.lineWidth=3;c.stroke();
      c.lineTo(endX,y+h+3);c.lineTo(x,y+h+3);c.closePath();
      c.fillStyle=signal;c.globalAlpha=.15;c.fill();c.globalAlpha=1;
      c.beginPath();c.arc(endX,endY,4,0,Math.PI*2);c.fill();c.restore();
    }
    face(1,sample.demoSearch?0:30);
    if(sample.demoSearch){
      label('READY',300,42,mini?64:57,460);
      c.fillStyle=signal;
      for(let i=0;i<24;i++)c.fillRect(75+i*19,81,13,12);
      label('DISCOVERY',300,120,mini?30:25,420,muted);
    }else{
      const statusSize=mini?23:20;
      mark('pad',35,15,white);
      label((mini?'GAME':'GAME MODE')+(sample.gameMode?' ON':' OFF'),137,15,statusSize,163,white);
      mark('shield',275,15,tint&&sample.vpn==='on'?tone(0xffffff,.31):white);label('VPN '+sample.vpn.toUpperCase(),344,15,statusSize,102,white);
      mark('route',450,15,white);label(mini?'BYP N/A':'BYPASS N/A',527,15,statusSize,122,white);
      c.fillStyle=tint?'#162e423b':'#e1faff40';
      for(const x of [235,433])c.fillRect(x,40,2,70);
      c.fillRect(12,118,576,2);
      const unitSize=mini?25:22;
      mark('down',25,48,signal);label('MBIT/S',81,48,unitSize,80,signal);
      plot(131,39,88,17);
      mark('up',288,48,signal);label('MBIT/S',345,48,unitSize,82,signal);
      mark('pulse',460,48,signal);label('PING ms',528,48,unitSize,92,signal);
      const height=mini?54:51;
      digits(sample.downloadMbps,118,87,height,208);
      digits(sample.uploadMbps,335,87,height,172);
      digits(sample.latencyMs,516,87,height,137);
      const usage=['CPU '+sample.cpuPercent+'%','RAM '+sample.ramPercent+'%',
        'FLASH '+sample.flashUsedPercent+'%','TEMP '+sample.temperatureC+'°C'];
      usage.forEach((text,i)=>label(text,75+150*i,134,mini?23:20,142,muted));
    }
    c.restore();
    face(2,sample.demoSearch?0:26);
    if(sample.demoSearch){
      c.save();c.translate(112,42);c.scale(3.2,3.2);mark('heart',0,0,signal);c.restore();
    }else{
      const elapsed=vpnClock?sample.vpnUptimeSeconds:sample.routerUptimeSeconds;
      const first=Math.floor(elapsed/(vpnClock?60:86400));
      const second=Math.floor(elapsed/(vpnClock?1:3600))%(vpnClock?60:24);
      mark('heart',48,13,white);
      label(vpnClock?'VPN TIME':'UPTIME',131,13,mini?23:20,128,white);
      digits(first,49,55,43,68);label(vpnClock?'M':'D',98,63,30,26,signal);
      digits(String(second).padStart(2,'0'),151,55,43,68);
      label(vpnClock?'S':'H',201,63,30,26,signal);
    }
    c.restore();
    if(lcdImages.size>=3)lcdImages.delete(lcdImages.keys().next().value);
    lcdImages.set(key,atlas);
    return atlas;
  }

  function camera(width, height, {yaw,tilt,zoom,extension} = tourPoses[0]) {
    const scale = Math.min(width/8.4,height/5.65)*zoom;
    return {cy:Math.cos(yaw),sy:Math.sin(yaw),ct:Math.cos(tilt),st:Math.sin(tilt),scale,width,height,extension};
  }
  function project(cam, x, y, z) {
    const d = -cam.sy*x+cam.cy*z, h = y-1.48, depth = cam.st*h+cam.ct*d;
    const unit = cam.scale/(1-depth*.028);
    return [cam.width*.5+(cam.dx||0)+(cam.cy*x+cam.sy*z)*unit, cam.height*.5+(cam.dy||0)-(cam.ct*h-cam.st*d)*unit,depth];
  }

  function fitTourHandles(cam,scene,radius){
    // The cable endpoints extend below the rear sockets. Keep the full touch targets inside the stage.
    const cx=cam.width/2,cy=cam.height/2,limitX=Math.max(1,cx-radius),limitY=Math.max(1,cy-radius);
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
      if(role==='contact')return c;
      if(['top','topShade','accent'].includes(role))return mixedColor(0x171c21,accent,role==='topShade'?.61:.93);
      return mixedColor(c,mixedColor(panel,ink,gray/255),theme==='light'?.12:.24);
    }
    const lit=mono?ink:original?0xffb55b:accent;
    return indicatorOn(role,sample)?lit:mixedColor(0x151b20,lit,.11);
  }
  function indicatorOn(role,sample){
    if(sample.demoSearch)return false;
    const ports=sample.ports||[];
    if(role.startsWith('Status_wan'))return ports.some(p=>p.id==='wan'&&p.connected);
    if(role.startsWith('Status_lan'))return ports.some(p=>p.id.startsWith('lan')&&p.connected);
    if(role.startsWith('Status_vpn'))return sample.vpn==='on';
    if(role.includes('Terminal'))return sample.wifiEnabled===true;
    return ports.some(p=>role.startsWith(p.id+'_')&&p.connected&&(!role.includes('Activity')||p.activity));
  }
  function shadedGeometry(scene,look,sample){
    let cache=shadeCache.get(scene);if(!cache){cache=new Map();shadeCache.set(scene,cache);}
    const leds=scene.roleNames.map(role=>!Object.hasOwn(nativeMaterials,role)&&indicatorOn(role,sample));
    const key=look.key+'/'+leds.map(Number).join('');
    if(cache.has(key))return cache.get(key);
    const colors=scene.roleNames.map(role=>nativeSurfaceColor(role,look,sample)),v=scene.vertices.slice();
    for(let tri=0;tri<scene.materialRows.length;tri++){
      const id=scene.materialRows[tri],rgb=colors[id];
      const r=(rgb>>>16)/255,g=((rgb>>>8)&255)/255,b=(rgb&255)/255;
      for(let j=tri*30+3,end=j+30;j<end;j+=10){
        v[j]=r;v[j+1]=g;v[j+2]=b;
        if(!v[j+5])v[j+3]=leds[id]?1:0;
      }
    }
    if(cache.size>=3)cache.delete(cache.keys().next().value);
    cache.set(key,v);return v;
  }
  const vertexShader = `
    attribute vec3 aPosition; attribute vec3 aColor;
    attribute vec3 aNormal; attribute vec3 aFinish;
    attribute vec2 aUV; attribute float aDisplay; attribute float aAntenna;
    uniform vec4 uAngle; uniform vec2 uScale; uniform vec2 uShift; uniform float uExtension;
    varying vec3 vColor; varying vec2 vUV; varying float vDisplay;
    varying mediump vec3 vN, vP, vFinish;
    void main() {
      vec3 p = aPosition;
      if (aAntenna > 0.5) p.y = .84 + (p.y-.84)*uExtension;
      float d = -uAngle.y*p.x+uAngle.x*p.z;
      float h = p.y-1.48;
      float depth = uAngle.w*h+uAngle.z*d;
      gl_Position = vec4((uAngle.x*p.x+uAngle.y*p.z)*uScale.x, (uAngle.z*h-uAngle.w*d)*uScale.y,
                         -depth*.10, 1.-depth*.028);
      gl_Position.xy += uShift*gl_Position.w;
      vec3 n=aNormal;
      if(aAntenna>.5)n.y/=max(.05,uExtension);
      float nz=-uAngle.y*n.x+uAngle.x*n.z;
      vN=normalize(vec3(uAngle.x*n.x+uAngle.y*n.z,uAngle.z*n.y-uAngle.w*nz,uAngle.w*n.y+uAngle.z*nz));
      vP=vec3(uAngle.x*p.x+uAngle.y*p.z,uAngle.z*h-uAngle.w*d,depth);
      vColor=aColor; vUV=aUV; vDisplay=aDisplay; vFinish=aFinish;
    }`;
  const fragmentShader = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    uniform sampler2D uLcd;
    uniform float uMono;
    varying vec3 vColor; varying vec2 vUV; varying float vDisplay;
    varying mediump vec3 vN, vP, vFinish;
    // Finite softboxes reflected by the satin finish and metal trim.
    float boxLight(vec3 ray,vec3 center,vec3 across,vec2 size,float blur) {
      vec3 delta=ray-center;
      vec2 p=vec2(dot(delta,across),dot(delta,cross(center,across)));
      vec2 edge=abs(p)-size;
      float dist=max(edge.x,edge.y);
      return (1.-smoothstep(-blur,blur,dist))*max(0.,dot(ray,center));
    }
    void main() {
      if (vDisplay < .5) {
        vec3 n=normalize(vN),eye=normalize(vec3(0.,0.,35.714)-vP);
        vec3 ray=reflect(-eye,n);
        float rough=vFinish.x,metal=vFinish.y;
        float horizon=clamp((vP.y+2.4)*.57,0.,1.);
        float ao=vFinish.z*mix(.73,1.,horizon);
        float key=max(dot(n,normalize(vec3(-.56,.79,.64)-vP*.055)),0.);
        float fill=max(dot(n,normalize(vec3(.74,.28,.61)-vP*.032)),0.);
        float rim=max(dot(n,vec3(.31,.63,-.71)),0.);
        vec3 irradiance=vec3(.35+.17*n.y)+key*vec3(.86,.82,.77)+fill*vec3(.31,.36,.44)+rim*.55;
        float blur=.09+rough*rough*.84;
        float strip=boxLight(ray,vec3(0.,.8,.6),vec3(1.,0.,0.),vec2(.82,.12),blur);
        float edge=boxLight(ray,vec3(-.96,0.,.28),vec3(0.,1.,0.),vec2(.78,.13),blur);
        float kick=boxLight(ray,vec3(.8,0.,-.6),vec3(0.,1.,0.),vec2(.7,.16),blur);
        vec3 reflection=vec3(.075+.05*n.y)+vec3(1.,.98,.94)*strip*1.28
          +vec3(.86,.93,1.)*(edge*.8+kick*1.26);
        vec3 base=vColor*vColor;
        float grazing=pow(1.-clamp(dot(n,eye),0.,1.),4.);
        vec3 f0=mix(vec3(.038),base,metal);
        vec3 spec=mix(f0,vec3(1.),grazing*(1.-rough*.76));
        vec3 radiance=base*irradiance*(1.-.36*metal)+spec*reflection*(1.24-rough);
        radiance*=ao;
        radiance+=grazing*vec3(.058,.069,.083)*(.55+.45*n.y)*ao;
        radiance+=vUV.x*(base*.86+vec3(.11,.08,.04))*max(.12,dot(n,eye));
        vec3 color=sqrt(max(radiance,vec3(0.)));
        color=mix(color,vec3(dot(color,vec3(.2126,.7152,.0722))),uMono);
        gl_FragColor=vec4(color,1.);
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
      this.surfaceBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.surfaceBuffer);
      gl.bufferData(gl.ARRAY_BUFFER,scene.surfaces,gl.STATIC_DRAW);
      for(const [key,offset] of [['aNormal',0],['aFinish',12]]){
        const index=gl.getAttribLocation(program,key);
        gl.enableVertexAttribArray(index);gl.vertexAttribPointer(index,3,gl.FLOAT,false,24,offset);
      }
      this.u = Object.fromEntries(['uAngle','uScale','uShift','uExtension','uMono'].map(k => [k,gl.getUniformLocation(program,k)]));
      this.sample = scene.snapshot; this.texture = gl.createTexture();
      this.aniso = gl.getExtension('EXT_texture_filter_anisotropic');
      gl.enable(gl.DEPTH_TEST); gl.clearColor(0,0,0,0);
      this.count = scene.vertices.length/10;
    }
    setTheme(look, vpnClock = false) {
      const {tint}=look,gl=this.gl;
      gl.uniform1f(this.u.uMono,look.theme==='night'?1:0);
      const vertices=shadedGeometry(this.scene,look,this.sample);
      if(vertices!==this.materialVertices){
        gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,vertices);
        this.materialVertices=vertices;
      }
      gl.bindTexture(gl.TEXTURE_2D,this.texture);
      if (this.textureTint !== tint || this.vpnClock !== vpnClock) {
        this.vpnClock = vpnClock;
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,displayAtlas(this.sample,tint,vpnClock));
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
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
      gl.uniform2f(u.uShift,2*(cam.dx||0)/cam.width,-2*(cam.dy||0)/cam.height);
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
      this.gl.deleteBuffer(this.buffer);this.gl.deleteBuffer(this.surfaceBuffer);
      this.gl.deleteTexture(this.texture);this.gl.deleteProgram(this.program);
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
      this.normals=scene.faceNormals;
      this.still=still;
      this.software=true;
    }
    setTheme(look,vpnClock=false){
      this.materialVertices=shadedGeometry(this.scene,look,this.sample);
      const atlas=displayAtlas(this.sample,look.tint,vpnClock);
      if(atlas!==this.atlas){
        this.atlas=atlas;
        const pixels=atlas.getContext('2d').getImageData(0,0,atlas.width,atlas.height);
        this.texture=new Uint32Array(pixels.data.buffer);
      }
    }
    draw(cam,moving=false){
      const canvas=this.c.canvas,v=this.materialVertices,p=this.projected;
      // Rasterize fewer pixels during motion and restore fine port detail on the final frame.
      const pixelBudget=moving ? 90000 : 1600000;
      const fit=this.still ? 1 : Math.min(1,Math.sqrt(pixelBudget/(canvas.width*canvas.height)));
      const w=Math.max(1,Math.round(canvas.width*fit)),h=Math.max(1,Math.round(canvas.height*fit));
      if(!this.frame || this.frame.width!==w || this.frame.height!==h){
        this.scratch.width=w;this.scratch.height=h;this.frame=this.sctx.createImageData(w,h);
        this.pixels=new Uint32Array(this.frame.data.buffer);this.depth=new Float32Array(w*h);
      }
      this.pixels.fill(0);this.depth.fill(-Infinity);
      const scaleX=cam.scale*w/cam.width,scaleY=cam.scale*h/cam.height;
      const cx=w*(.5+(cam.dx||0)/cam.width),cy=h*(.5+(cam.dy||0)/cam.height);
      for(let i=0,j=0;i<v.length;i+=10,j+=4){
        const x=v[i],z=v[i+2],y=(v[i+9]>.5 ? .84+(v[i+1]-.84)*cam.extension : v[i+1])-1.48;
        const d=-cam.sy*x+cam.cy*z,depth=cam.st*y+cam.ct*d,inv=1/(1-depth*.028);
        p[j]=cx+scaleX*(cam.cy*x+cam.sy*z)*inv;p[j+1]=cy-scaleY*(cam.ct*y-cam.st*d)*inv;
        p[j+2]=depth*inv;p[j+3]=inv;
      }
      for(let tri=0,j=0,i=0;j<p.length;j+=12,i+=30,tri++){
        const ax=p[j],ay=p[j+1],bx=p[j+4],by=p[j+5],cx=p[j+8],cy=p[j+9];
        const ux=bx-ax,uy=by-ay,vx=cx-ax,vy=cy-ay,area=ux*vy-uy*vx;
        if(area>=-.0001)continue;
        const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)-.5));
        const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(h-1,Math.floor(Math.max(ay,by,cy)-.5));
        const dzB=p[j+6]-p[j+2],dzC=p[j+10]-p[j+2],zA=p[j+2];
        const db=vy/area,dc=-uy/area,panel=v[i+8];
        const n=tri*3,surface=tri*18,f=this.scene.surfaces,normal=this.normals;
        const nx=cam.cy*normal[n]+cam.sy*normal[n+2],d=-cam.sy*normal[n]+cam.cy*normal[n+2];
        const ny=cam.ct*normal[n+1]-cam.st*d,nz=cam.st*normal[n+1]+cam.ct*d;
        const key=Math.max(0,-.48*nx+.68*ny+.55*nz),fill=Math.max(0,.74*nx+.28*ny+.61*nz);
        const ao=f[surface+5],metal=f[surface+4],finish=1-f[surface+3];
        const gain=255*Math.sqrt((.35+.17*ny+.84*key+.36*fill+v[i+6]*.82)*ao*(1-.18*metal));
        const sheen=ao*finish*(8+Math.max(0,1-Math.abs(nz-.89)*6)*(20+metal*56));
        const ink=rgbaWord(Math.min(255,Math.round(v[i+3]*gain+sheen)),
          Math.min(255,Math.round(v[i+4]*gain+sheen)),Math.min(255,Math.round(v[i+5]*gain+sheen)));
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
    return [[fields.speed,link]];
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
      this.step = 0;
      this.pose = tourPoses[0];
      this.transition = null;
      this.frame = 0; this.openCard = true; this.drawn = false;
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
      this.popup=element('div','fh-tour-pop',this.stage);
      this.popup.setAttribute('aria-live','off');
      this.calloutTitle=element('strong','',this.popup);
      this.figure=element('bdi','',this.popup);
      this.figure.dir='ltr';
      this.explain=element('span','',this.popup);
      const svg=(tag,parent)=>{
        const item=document.createElementNS('http://www.w3.org/2000/svg',tag);
        parent.append(item);return item;
      };
      this.wire=svg('svg',this.stage);
      this.wire.setAttribute('class','fh-tour-wire');
      this.wire.setAttribute('aria-hidden','true');
      this.path=svg('path',this.wire);
      this.tip=svg('g',this.wire);
      for(const r of [9,4])svg('circle',this.tip).setAttribute('r',r);
      this.pins = [];
      tourStops.forEach(part=>{
        const i=part.detail;if(i===7)return;
        const button=element('button','fh-tour-pin',this.stage);
        this.pins[i]=button;button.type='button';button.hidden=true;button.dataset.part=part.key;
        if(i===5||i===6){button.classList.add('fh-tour-rear-action');button.dataset.caption=part.key.toUpperCase();}
        button.addEventListener('click',event=>this.activatePart(i,event),opts);
      });
      // Keep descriptions outside the camera so narrow screens never hide the selected port.
      this.card = element('div','fh-tour-details',this.readout || this);
      this.card.dir='ltr';
      const description = element('div','fh-tour-description',this.card);
      this.cardTitle = element('strong','fh-tour-title',description);
      this.cardNote = element('p','fh-tour-card-note',description);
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
      this.resize.observe(this.stage);
      const updateVisibility = () => {
        this.visible = this.inView && !document.hidden;
        if (this.visible) this.measure();
        else if (this.frame) {
          cancelAnimationFrame(this.frame);
          this.frame = 0;
          if (this.transition) this.transition.last = null;
        }
      };
      this.observed = new IntersectionObserver(entries => {
        this.inView = entries[entries.length - 1].isIntersecting;
        updateVisibility();
      });
      this.observed.observe(this);
      document.addEventListener('visibilitychange',updateVisibility,opts);
      this.stage.addEventListener('keydown',event=>{
        const rtl=document.documentElement.dir==='rtl';
        const delta=event.key==='ArrowRight'?(rtl?-1:1):event.key==='ArrowLeft'?(rtl?1:-1):0;
        if(delta){event.preventDefault();this.navigate(delta);}
        else if(event.target===this.stage && (event.key==='Enter'||event.key===' ')){
          event.preventDefault();this.activatePart(tourStops[this.step].detail);
        }
      },opts);
      this.enableDrag(opts);
    }

    get tourLength(){return 6;}
    // Normalized focal points keep the selected feature in frame across aspect ratios.
    seek(p,animate=false){
      this.overviewMode=true;
      this.dataset.mode='show';
      this.progress=clamp(p,0,1);
      const order=[0,1,3,4,7,8];
      const value=this.progress*(order.length-1);
      const next=Math.round(value);
      const index=order[next];
      if(!this.focused||this.step!==index||this.position!==next){
        this.focused=true;
        this.step=index;
        this.position=next;
        this.openCard=true;
        this.updateReadout();
      }
      if(!this.scene)return;
      const narrow=this.w<=575;
      const lcd=this.scene.anchors[0],clock=this.scene.clockAnchor;
      const lan=this.scene.anchors[3],wan=this.scene.anchors[2];
      const center=[0,1.48,0];
      const pose=(yaw,tilt,zoom,target,dy,dx=0)=>({
        yaw,tilt,zoom,extension:1,x:target[0],y:target[1],z:target[2],dy,dx
      });
      const top=narrow?Math.min(this.h*.49,this.popup.offsetTop+this.popup.offsetHeight+13):this.h*.105;
      const bottom=this.h*(narrow?.937:.912);
      const extent=Math.min(this.w*(narrow?.90:.69)/6.95,(bottom-top)/5.78);
      const zoom=extent/Math.min(this.w/8.4,this.h/5.65);
      const hero=(yaw,tilt)=>pose(yaw,tilt,zoom,center,(top+bottom)/this.h*.5-.5,narrow?0:.13);
      // Short dwell windows leave each caption readable between movements.
      const stops=[
        hero(-.35,.34),
        hero(.69,.23),
        pose(2.98,.115,narrow?1.74:1.52,lan,.13),
        pose(3.46,.12,narrow?2.04:1.82,wan,.125),
        pose(6.09,.09,narrow?2.98:2.4,clock,.108),
        hero(6.63,.40)
      ];
      const detail=pose(.035,.045,narrow?2.34:1.99,lcd,.11);
      let a=stops[Math.floor(value)],b=stops[Math.min(stops.length-1,Math.floor(value)+1)];
      let t=value%1;
      if(value<1){
        if(value<.48){b=detail;t=value/.48;}
        else{a=detail;t=(value-.48)/.52;}
      }
      t=clamp((t-.08)/.84,0,1);
      t=t*t*(3-2*t);
      const frame={};
      for(const key in a)frame[key]=a[key]+(b[key]-a[key])*t;
      if(animate)this.moveTo(frame);
      else{this.pose=frame;this.transition=null;this.schedule(true);}
    }
    overview(){
      this.focused=false;
      this.overviewMode=true;
      this.dataset.mode='show';
    }
    manual(){
      if(!this.overviewMode)return;
      this.dispatchEvent(new Event('router-manual'));
      this.overviewMode=false;
      this.dataset.mode='inspect';
      this.focused=false;
      this.openCard=true;
      this.updateReadout();
    }
    updateFocus(part,labels){
      const i=this.overviewMode?this.position:this.step;
      const count=this.overviewMode?this.tourLength:tourStops.length;
      this.dispatchEvent(new CustomEvent('router-step',{detail:{position:i||0,count}}));
      if(!this.scene||!this.overviewMode)return;
      const snapshot=this.scene.snapshot;
      const lang=document.documentElement.lang||'en';
      const n=x=>new Intl.NumberFormat(lang,{maximumFractionDigits:1}).format(x);
      const unit=lang==='ru'?'Мбит/с':lang==='ar'?'ميغابت/ث':'Mbit/s';
      const port=snapshot.ports.find(row=>row.id===part.port);
      const time=this.vpnClock?snapshot.vpnUptimeSeconds:snapshot.routerUptimeSeconds;
      const timing=[Math.floor(time/3600),Math.floor(time/60)%60,time%60].map(v=>String(v).padStart(2,'0')).join(':');
      const reading={
        lcd:'↓ '+n(snapshot.downloadMbps)+'   ↑ '+n(snapshot.uploadMbps)+' '+unit,
        radio0:'WPA3-SAE  ·  −46 dBm',
        clock:timing,
        body:'CPU '+snapshot.cpuPercent+'%   RAM '+snapshot.ramPercent+'%',
      }[part.key] || (port?.connected ? n(port.linkMbps)+' '+unit : '—');
      const suffix=part.key==='body'?'FoxHole':labels[this.step];
      this.calloutTitle.textContent=suffix;
      this.figure.textContent=reading;
      this.explain.textContent=this.copy.showcase?.[part.key]||'';
      this.popup.dataset.part=part.key;
      if(this.position!==this.lastPosition&&!this.media.matches){
        this.appear?.cancel();
        this.appear=this.popup.animate?.([{opacity:.1,translate:'0 5px'},{opacity:1,translate:'0 0'}],{duration:155,easing:'ease-out'});
      }
      this.lastPosition=this.position;
      this.calloutBounds=null;
    }
    showLeader(cam){
      const part=tourStops[this.step];
      const target={lan1:3,wan:2}[part.key]??part.detail;
      const point=this.hitPoints[target];
      const width=cam.width,height=cam.height;
      const [x,y]=point||[0,0];
      const visible=x>=10&&x<=width-10&&y>=10&&y<=height-10;
      if(!this.calloutBounds)this.calloutBounds={
        left:this.popup.offsetLeft,top:this.popup.offsetTop,width:this.popup.offsetWidth,height:this.popup.offsetHeight
      };
      const box=this.calloutBounds;
      const startX=box.left+box.width*.5,startY=box.top+box.height;
      const side=x>box.left+box.width+32;
      const endY=y-(part.key==='lcd'?cam.scale*.52:part.key==='clock'?cam.scale*.25:0);
      const blocked=!visible||endY<10||(!side&&endY<startY+12);
      this.wire.style.opacity=blocked?'0':'1';
      if(blocked)return;
      const px=side?box.left+box.width:startX;
      const py=side?box.top+box.height*.55:startY;
      const midY=py+(endY-py)*.64;
      const midX=px+(x-px)*.48;
      const route=side?'M'+px+' '+py+' H'+midX+' L'+x+' '+endY:
        'M'+px+' '+py+' V'+midY+' L'+x+' '+endY;
      this.path.setAttribute('d',route);
      this.tip.setAttribute('transform','translate('+x+' '+endY+')');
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
      this.updateFocus(part,labels);
      this.card.hidden=!this.openCard;
      this.cardTitle.textContent=labels[this.step];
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
        const gl = this.canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'low-power'});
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
        this.failed = true; this.dispatchEvent(new Event('router-error'));
      }
    }
    measure() {
      if (!this.isConnected || !this.visible) return;
      this.initialise();
      const {width,height} = this.stage.getBoundingClientRect();
      if (!width || !height) return;
      this.pinRadius=Math.max(26,...this.pins.filter(Boolean).map(pin=>pin.offsetWidth/2));
      this.w = width; this.h = height;
      this.calloutBounds=null;
      if(this.overviewMode)this.seek(this.progress);
      this.schedule(true);
    }
    resizeBuffer() {
      const {w:width,h:height}=this;
      const budget = this.renderer.software ? 1050000 : 2600000;
      const ratio = Math.min(Math.max(window.devicePixelRatio || 1,1.75),2.75,Math.sqrt(budget/(width*height)));
      const w = Math.round(width*ratio), h = Math.round(height*ratio);
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w; this.canvas.height = h;
      }
    }
    navigate(delta) {
      this.manual();
      const next = this.step + delta;
      this.select((next + finalStop + 1) % (finalStop + 1));
    }
    moveTo(pose, coasting = false) {
      const from = this.pose;
      // Keep the shortest arc after a free drag or a change of direction mid-turn.
      const delta = pose.yaw - from.yaw;
      const arc = Math.atan2(Math.sin(delta), Math.cos(delta));
      const to = {...pose, yaw: from.yaw + arc};
      this.transition = {from, to, elapsed: 0, last: null, coasting,
        duration: coasting ? 234 : clamp(260 + Math.abs(arc) * 145, 260, 720)};
      this.schedule(true);
    }
    select(i, zoom = false) {
      this.manual();
      this.lcdZoom = zoom;
      this.step = i;
      this.openCard = true;
      this.updateReadout();
      const pose = tourPoses[i];
      const focus=this.scene?.anchors[0];
      this.moveTo(zoom && focus ? {...pose, tilt:.035, zoom:2.26, x:focus[0],y:focus[1],z:focus[2],dy:.02} : pose);
    }
    showFront() { this.select(finalStop); }
    enableDrag(opts) {
      let drag,dragged=false;
      this.stage.addEventListener('click',e=>{
        if(e.target!==this.canvas||dragged||!this.lastCam)return;
        const hit=this.partAt(e);
        if(hit!=null)this.activatePart(hit);
        else if(this.hitsBody(e))this.showFront();
      },opts);
      this.stage.addEventListener('pointerdown',e => {
        dragged=false;
        if (!e.isPrimary || e.button !== 0 || !this.renderer) return;
        drag = {id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,time:e.timeStamp,speed:0,locked:false};
      },opts);
      this.stage.addEventListener('pointermove',e => {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX-drag.x, dy = e.clientY-drag.y;
        if (!drag.locked) {
          if (Math.abs(dy)>8 && Math.abs(dy)>Math.abs(dx)) { drag = null; return; }
          if (Math.abs(dx)<8) return;
          drag.locked = true;dragged=true;this.dragging=true;
          if(this.overviewMode){
            this.manual();
            this.pose={...tourPoses[this.step],yaw:this.pose.yaw};
          }
          this.lcdZoom=false;
          drag.start = this.pose;
          this.transition = null;
          this.stage.setPointerCapture(e.pointerId);
        }
        const radians = 2*Math.PI/Math.max(320,this.w);
        const dt = Math.max(1,e.timeStamp - drag.time);
        const speed = clamp((e.clientX - drag.lastX)*radians/dt,-.009,.009);
        drag.speed += (speed-drag.speed)*(1-Math.exp(-dt/32));
        drag.time = e.timeStamp;
        drag.lastX = e.clientX;
        this.pose = {...drag.start,yaw:drag.start.yaw+dx*radians};
        this.schedule(true);
      },opts);
      const release = event => {
        if (!drag || (event && event.pointerId !== drag.id)) return;
        const coast = event?.type === 'pointerup' && event.timeStamp - drag.time < 60 && !this.media.matches
          ? drag.speed * 78 : 0;
        drag = null;
        if (!this.dragging) return;
        this.dragging = false;
        if (Math.abs(coast) > .015) this.moveTo({...this.pose,yaw:this.pose.yaw+coast}, true);
        else this.schedule(true);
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
      const turn = this.transition;
      if (turn) {
        // Idle time must never be charged to a newly started turn.
        turn.elapsed += Math.min(48,time-(turn.last ?? time));
        turn.last = time;
        const t = this.media.matches ? 1 : Math.min(1,turn.elapsed/turn.duration);
        const fraction = turn.coasting ? 1-(1-t)**3 : t*t*(3-2*t);
        const mix = (key,base=0) => (turn.from[key]??base)*(1-fraction)+(turn.to[key]??base)*fraction;
        this.pose = {yaw:mix('yaw'),tilt:mix('tilt'),zoom:mix('zoom'),extension:1,
          x:mix('x'),y:mix('y',1.48),z:mix('z'),dy:mix('dy'),dx:mix('dx')};
        if (t === 1) this.transition = null;
      }
      const moving = this.dragging || Boolean(this.transition);
      if (this.dirty || turn) {
        const cam = camera(this.w,this.h,this.pose);
        const pose=this.pose;
        if(this.overviewMode||this.lcdZoom||this.transition){
          const target=project(cam,pose.x??0,pose.y??1.48,pose.z??0);
          cam.dx=this.w*(.5+(pose.dx||0))-target[0];
          cam.dy=this.h*(.5+(pose.dy||0))-target[1];
        }else fitTourHandles(cam,this.scene,this.pinRadius);
        const ground=project(cam,0,-.79,0);
        this.stage.style.setProperty('--floor-x',ground[0]+'px');
        this.stage.style.setProperty('--floor-y',(ground[1]+cam.scale*.1)+'px');
        this.stage.style.setProperty('--floor-width',cam.scale*(6.4-.9*Math.abs(cam.sy))+'px');
        this.resizeBuffer();
        this.renderer.draw(cam,moving); this.placePins(cam);
        const firstDraw = !this.drawn;
        this.drawn=true; this.dirty=false;
        if (firstDraw) this.dispatchEvent(new Event('router-ready'));
      }
      if (this.transition) this.schedule();
    }
    activatePart(detail,event){
      if(this.dragging)return;
      const showing=this.overviewMode;
      if(event?.detail)detail=this.nearestPin(event,detail);
      const index=visitIndex.get(detail);
      if(detail===7){
        this.vpnClock=!this.vpnClock;
        try {localStorage.setItem('fh-guide-router-clock',this.vpnClock?'vpn':'uptime');} catch {}
        this.select(index);this.refreshTheme();return;
      }
      if(detail===0){
        const zoom=this.step!==index || !this.lcdZoom;
        this.select(index,zoom);return;
      }
      if(detail===14){this.showFront();return;}
      if(!showing&&index===this.step){this.openCard=!this.openCard;this.updateReadout();this.schedule(true);}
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
    partAt(event){
      const bounds=this.stage.getBoundingClientRect();
      const x=event.clientX-bounds.left,y=event.clientY-bounds.top,cam=this.lastCam;
      const near=(index,rx,ry)=>{
        const point=this.hitPoints[index];
        return point&&(Math.abs(point[0]-x)<rx&&Math.abs(point[1]-y)<ry);
      };
      if(cam.cy>.32){
        if(near(7,Math.max(18,cam.scale*.45),Math.max(16,cam.scale*.22)))return 7;
        if(near(0,cam.scale*1.55*Math.max(.48,cam.cy),Math.max(18,cam.scale*.5)))return 0;
      }
      for(const [k,side] of [[4,-1],[1,1]]){
        const [ax,ay]=this.hitPoints[k],base=project(cam,side*2.16,1,-.88);
        if(Math.abs(ax-x)<19&&y>=ay-22&&y<=base[1])return k;
      }
      if(cam.cy<-.38){
        const points=[[2,11],[3,12],[5,5],[6,6],[11,11],[12,12]];
        let best=24,part=null;
        for(const [i,detail] of points){
          const pt=this.hitPoints[i],distance=Math.hypot(pt[0]-x,pt[1]-y);
          if(distance<best){part=detail;best=distance;}
        }
        return part;
      }
      return null;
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
      if(this.overviewMode){
        this.showLeader(cam);
        return;
      }
      if(rear && Math.abs(points[11][0]-points[12][0])<46 && Math.abs(points[11][1]-points[12][1])<46){
        // Stagger adjacent cable controls along the two leads on phones.
        points[11]=points[2];
        if(Math.abs(points[11][1]-points[12][1])<46)
          points[12][1]=Math.min(this.h-23,points[11][1]+46);
      }
      for(const part of tourStops){
        const i=part.detail,point=points[i],pin=i===7?this.clockButton:this.pins[i];
        pin.hidden=!point || (part.side==='front'&&!front) || (part.side==='rear'&&!rear) ||
          point[0]<0 || point[1]<0 || point[0]>this.w || point[1]>this.h || (this.lcdZoom && part.key!=='lcd');
        if(!pin.hidden)pin.style.transform=`translate3d(${point[0]}px,${point[1]}px,0) translate(-50%,-50%)`;
      }
    }

    disconnectedCallback() {
      this.appear?.cancel();
      this.abort?.abort(); this.abort=null;
      this.card?.remove();
      this.observed?.disconnect(); this.resize?.disconnect(); this.observer?.disconnect();
      if (this.frame) cancelAnimationFrame(this.frame);
      this.renderer?.dispose();
      this.renderer?.gl?.getExtension('WEBGL_lose_context')?.loseContext();
      this.renderer=null; this.failed=false; this.inView=false; this.visible=false; this.dragging=false;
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
    const cam=camera(720,560);miniRenderer.draw(cam);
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
  if (!customElements.get('fh-router-interactive')) customElements.define('fh-router-interactive',RouterTour);
})();
