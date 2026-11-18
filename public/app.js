import * as THREE from '/vendor/three.module.js';
import { LENGTH, RADIUS, THEMES, world, width, height, grade, frame as trackFrame, surface, obstacles, trackLength, section, hash } from '/shared/track.mjs';

import {materialMap,landscape} from '/materials.js';

const $=id=>document.getElementById(id);
const broadcast=new URLSearchParams(location.search).has('broadcast');
if(broadcast)document.body.classList.add('broadcast');
let state=null, previous=null, receivedAt=performance.now(), token='', socket=null, lastSeq=null;
let history=[], replay=null, pendingReplay=null, focus=null, eventUntil=0, lastRound=-1, themeKey='',courseSeed;
let frameCount=0, fpsAt=performance.now(), uiAt=0, connected=false, lastPacket=0;
const logLines=[], meshes=new Map(), labels=new Map(), spinnerMeshes=[];
const canvas=$('scene'), stage=$('stage');
let renderer;
try {renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});}
catch { $('offline').hidden=false; $('offline').textContent='3D görüntü açılamadı. Tarayıcıda donanım hızlandırmayı etkinleştir.';throw new Error('WebGL unavailable'); }
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x07131d);scene.fog=new THREE.FogExp2(0x07131d,0.008);
const camera=new THREE.PerspectiveCamera(48,9/16,0.1,260);
const miniCamera=new THREE.PerspectiveCamera(55,1.5,0.1,230);
scene.add(new THREE.HemisphereLight(0xc1f5ff,0x153637,1.1));
const sun=new THREE.DirectionalLight(0xffeccb,2.1);sun.position.set(30,110,0);sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-30;sun.shadow.camera.right=30;
sun.shadow.camera.top=30;sun.shadow.camera.bottom=-30;sun.shadow.camera.near=1;sun.shadow.camera.far=180;
sun.shadow.bias=-0.0005;scene.add(sun);scene.add(sun.target);
const trackMaterial=new THREE.MeshStandardMaterial({color:0x183a48,roughness:0.55,metalness:0.3,side:THREE.DoubleSide});
const railMaterial=new THREE.MeshStandardMaterial({color:0x42ead5,emissive:0x42ead5,emissiveIntensity:0.5,roughness:0.3,metalness:0.6});
const obstacleMaterial=new THREE.MeshStandardMaterial({color:0xff9552,roughness:0.3,metalness:0.35});
const darkMaterial=new THREE.MeshStandardMaterial({color:0x0c202c,roughness:0.5,metalness:0.5});
function v(s,l=0,lift=0){const p=world(s,l,lift,themeKey||'neon',courseSeed);return new THREE.Vector3(p.x,p.y,p.z);}
function roadMesh(start,end,half,material,lift=0){
  const positions=[],indices=[],uv=[],rows=Math.ceil((end-start)/1.5),cols=10;
  for(let i=0;i<=rows;i++){const s=start+(end-start)*i/rows;for(let j=0;j<=cols;j++){
    const l=(j/cols*2-1)*(typeof half==='function'?half(s):half),p=world(s,l,lift,themeKey,courseSeed);
    positions.push(p.x,p.y,p.z);uv.push(l/3,s/3);
  }}
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const a=i*(cols+1)+j,b=a+cols+1;indices.push(a,a+1,b,b,a+1,b+1);}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,material);mesh.receiveShadow=true;environment.add(mesh);return mesh;
}
let environment=new THREE.Group(),startGate=null;
scene.add(environment);
// Studio reflections provide broad highlights like the supplied polished stone reference.
const faces=Array.from({length:6},(_,i)=>{const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');ctx.fillStyle=i===2?'#b9d7e4':'#405364';ctx.fillRect(0,0,128,128);ctx.fillStyle='#ffffff';ctx.fillRect(24,12,66,24);ctx.fillStyle='#a9c6da';ctx.fillRect(88,38,15,65);return c;});
const studio=new THREE.CubeTexture(faces);studio.needsUpdate=true;scene.environment=studio;
function buildTrack(key){
 scene.remove(environment);environment.traverse(o=>{o.geometry?.dispose();if(o.userData.ownMaterial)o.material?.dispose();});environment=new THREE.Group();scene.add(environment);spinnerMeshes.length=0;
 const t=THEMES[key],len=trackLength(key),data=surface(key,courseSeed);
 if(key==='nature'){const ground=new THREE.MeshStandardMaterial({map:materialMap('grass'),roughness:1});const m=roadMesh(-8,len+22,16,ground,-3.5);m.userData.ownMaterial=true;}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(data.vertices,3));geo.setIndex(data.indices);geo.computeVertexNormals();
 const roadUv=[];
 for(let i=0;i<data.vertices.length;i+=3)roadUv.push(data.vertices[i]/4+data.vertices[i+1]/18,data.vertices[i+2]/4);
 geo.setAttribute('uv',new THREE.Float32BufferAttribute(roadUv,2));
 trackMaterial.color.set(0xffffff);trackMaterial.map=materialMap(key);trackMaterial.bumpMap=trackMaterial.map;
 trackMaterial.bumpScale=key==='ice'?.025:.09;trackMaterial.needsUpdate=true;
 landscape(environment,key,courseSeed,len,v);
 const road=new THREE.Mesh(geo,trackMaterial);road.receiveShadow=true;environment.add(road);
 for(const side of [-1,1]){
  const points=[];for(let u=-8;u<=len+22;u+=1)points.push(v(u,side*width(u),1.6));
  const rail=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),Math.ceil(len),.08,6,false),railMaterial);environment.add(rail);
 }
 const obs=obstacles(key,courseSeed);
 for(const o of obs.bumpers){
  const column=o.sides>0;
  const geom=column?new THREE.CylinderGeometry(o.top,o.r,o.h,o.sides):new THREE.IcosahedronGeometry(o.r,2);
  const m=new THREE.Mesh(geom,obstacleMaterial);m.position.copy(v(o.s,o.l,column?o.h/2:.45));m.rotation.y=o.yaw||0;m.castShadow=true;m.receiveShadow=true;environment.add(m);
  if(key==='neon'){const band=new THREE.Mesh(new THREE.TorusGeometry(column?(o.r+o.top)/2:o.r,.042,8,24),railMaterial);band.rotation.x=Math.PI/2;m.add(band);}
 }
 for(const pad of obs.pads){
  const p=v(pad.s,pad.l,.045),f=trackFrame(pad.s,key);
  const footprint=new THREE.Group();footprint.position.copy(p);
  footprint.rotation.order='YXZ';footprint.rotation.y=Math.atan2(-f.tx,-f.tz);footprint.rotation.x=-Math.atan(grade(key,courseSeed));footprint.rotateZ(Math.atan(.018*pad.l));
  const plate=new THREE.Mesh(new THREE.BoxGeometry(2*pad.halfWidth,.055,2*pad.halfLength),darkMaterial);
  footprint.add(plate);
  for(const z of [-.82,0,.82])for(const side of [-1,1]){
    const chevron=new THREE.Mesh(new THREE.BoxGeometry(pad.halfWidth*.82,.035,.16),railMaterial);
    chevron.position.set(side*pad.halfWidth*.32,.048,z);chevron.rotation.y=-side*.55;footprint.add(chevron);
  }
  environment.add(footprint);
 }
 for(const o of obs.spinners){
  const group=new THREE.Group();group.position.copy(v(o.s,o.l,.5));
  const log=key==='nature'&&courseSeed!==null;
  const geom=log?new THREE.CylinderGeometry(.3,.3,o.length*2,12):new THREE.BoxGeometry(o.length*2,.52,.46);
  const arm=new THREE.Mesh(geom,log?darkMaterial:obstacleMaterial);
  if(log)arm.rotation.z=Math.PI/2;
  arm.castShadow=true;group.add(arm);environment.add(group);spinnerMeshes.push({group,o});
  if(key==='ice' && courseSeed!==null)group.add(new THREE.Mesh(new THREE.BoxGeometry(.4,.48,o.length*1.44),obstacleMaterial));
  if(key==='lava' && courseSeed!==null){const head=new THREE.Mesh(new THREE.SphereGeometry(.56,16,12),railMaterial);head.position.x=o.length;group.add(head);}

 }
 for(let u=0;u<len;u+=16){for(const side of [-1,1]){
  if(key!=='nature'){
   const lamp=new THREE.Mesh(new THREE.BoxGeometry(.12,2.2,.12),railMaterial);lamp.position.copy(v(u,side*6.2,1.1));environment.add(lamp);
  }
 }}
 const finish=new THREE.Group();finish.position.copy(v(len));const f=trackFrame(len,key);finish.rotation.y=Math.atan2(-f.nz,f.nx);
 for(const side of [-1,1]){const pole=new THREE.Mesh(new THREE.BoxGeometry(.3,5,.3),railMaterial);pole.position.set(side*5.5,2.5,0);finish.add(pole);}
 const arch=new THREE.Mesh(new THREE.BoxGeometry(11.3,.5,.4),railMaterial);arch.position.y=5;finish.add(arch);environment.add(finish);
 for(let j=0;j<14;j++)for(let k=0;k<2;k++){
  const m=new THREE.Mesh(new THREE.BoxGeometry(.8,.035,.7),new THREE.MeshStandardMaterial({color:(j+k)%2?0x17222b:0xeafff1}));m.userData.ownMaterial=true;m.position.copy(v(len-.35+k*.7,(j-6.5)*.8,.06));environment.add(m);
 }
 startGate=new THREE.Mesh(new THREE.BoxGeometry(11.4,.9,.18),railMaterial);startGate.position.copy(v(11.3,0,.6));environment.add(startGate);
 scene.fog.density=key==='nature'?.003:.006;
 railMaterial.emissiveIntensity=key==='nature'?0:.5;obstacleMaterial.roughness=key==='nature'?.85:.3;
 trackMaterial.roughness=key==='nature'?.95:.5;trackMaterial.metalness=key==='nature'?0:.2;
 obstacleMaterial.map=key==='nature'?materialMap('stone'):key==='lava'?materialMap('lava'):null;
 obstacleMaterial.bumpMap=obstacleMaterial.map;obstacleMaterial.bumpScale=.1;obstacleMaterial.needsUpdate=true;
 if(key==='nature')obstacleMaterial.color.setHex(0xd4caba);
 darkMaterial.color.setHex(key==='nature'?0x60452f:0x1b242c);
 cameraReady=false;
}
const sphereGeo=new THREE.SphereGeometry(RADIUS,32,24);
const textureCanvas=document.createElement('canvas');textureCanvas.width=textureCanvas.height=128;
const tc=textureCanvas.getContext('2d'),pixels=tc.createImageData(128,128);
for(let y=0;y<128;y++)for(let x=0;x<128;x++){const i=(y*128+x)*4;const u=x/128*Math.PI*2,v=y/128*Math.PI*2;
 const band=Math.sin(2*u+1.6*Math.sin(v)+.55*Math.sin(4*u-v));
 const n=249-24*Math.exp(-36*band*band)-6*(.5+.5*Math.sin(8*u+5*v));pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=n;pixels.data[i+3]=255;}
tc.putImageData(pixels,0,0);const marbleTexture=new THREE.CanvasTexture(textureCanvas);marbleTexture.colorSpace=THREE.SRGBColorSpace;
function ensureMarbles(players){
  const ids=new Set(players.map(p=>p.id));
  for(const[id,group]of meshes)if(!ids.has(id)){
    scene.remove(group);group.children.forEach(c=>{if(c.material)c.material.dispose();});meshes.delete(id);labels.get(id)?.remove();labels.delete(id);
  }
  for(const p of players)if(!meshes.has(p.id)){
    const color=new THREE.Color().setHSL(p.color/360,.94,.43,THREE.SRGBColorSpace);
    const group=new THREE.Group();
    const ball=new THREE.Mesh(sphereGeo,new THREE.MeshPhysicalMaterial({color,map:marbleTexture,metalness:0,roughness:.16,ior:1.54,clearcoat:1,clearcoatRoughness:.09,envMapIntensity:.3}));
    ball.castShadow=true;ball.receiveShadow=true;group.add(ball);
    scene.add(group);meshes.set(p.id,group);
    const label=document.createElement('div');label.className='name-label';label.style.setProperty('--label-color','hsl('+p.color+' 80% 65%)');$('labels').append(label);labels.set(p.id,label);
  }
}
function updateMarbles(snap){
  for(const p of snap.active){
    const m=meshes.get(p.id);if(!m)continue;
    m.visible=!p.cleared&&!p.dnf;
    if(p.pos)m.position.set(p.pos.x,p.pos.y,p.pos.z);else m.position.copy(v(p.s,p.l,RADIUS));
    if(p.rotation)m.quaternion.fromArray(p.rotation);
    m.children[0].material.color.setHSL(p.color/360,.94,.43,THREE.SRGBColorSpace);
  }
  for(const {group,o}of spinnerMeshes)group.rotation.y=snap.time*o.speed+(o.phase||0);
  if(startGate)startGate.visible=snap.phase==='lobby'||snap.phase==='countdown';
}
function rank(players){return [...players].sort((a,b)=>{
  if(a.finish!==null||b.finish!==null)return(a.finish??Infinity)-(b.finish??Infinity)||a.order-b.order;
  return Number(!!a.dnf)-Number(!!b.dnf)||b.s-a.s||a.order-b.order;
});}
const look=new THREE.Vector3(),desiredPos=new THREE.Vector3(),smoothLook=new THREE.Vector3();
let cameraReady=false;
function cameraPose(snap,now,mini=false){
  const order=rank(snap.active),lead=order.find(p=>p.finish===null&&!p.dnf)||order[0];
  let target=lead||{s:8,l:0},mode=$('camera').value;
  if(mini)mode='wide';
  else if(replay){target=snap.active.find(p=>p.id===replay.id)||target;mode='side';}
  else if(focus && now<focus.until && snap.phase==='race'){
    target=snap.active.find(p=>p.id===focus.id)||target;mode=focus.kind==='lead'?'side':'close';
  }else if(mode==='auto'){
    const duel=order[1]&&lead&&lead.finish===null&&lead.s-order[1].s<2.7;
    const cycle=snap.time%18;
    mode=Math.abs(trackFrame(target.s,themeKey||'neon').k)>0&&cycle<5?'overview':snap.director?.close&&duel&&cycle>9&&cycle<12?'side':cycle>=15?'close':'wide';
  }
  if(snap.phase==='lobby'||snap.phase==='countdown'){target={s:7,l:0};mode='lobby';}
  if(snap.phase==='results'){target={s:trackLength(themeKey||'neon')-2,l:0};mode='wide';}
  look.copy(target.pos?new THREE.Vector3(target.pos.x,target.pos.y,target.pos.z):v(target.s,target.l,.5));
  const direction=trackFrame(target.s,themeKey||'neon');
  const offset=(across,up,behind)=>new THREE.Vector3(direction.nx*across-direction.tx*behind,up,direction.nz*across-direction.tz*behind);
  if(mode==='overview'){
    const t=THEMES[themeKey||'neon'],a=t.straight,arc=t.radius*Math.PI;
    if(target.s>=a&&target.s<=a+arc)look.set(t.radius,height(target.s,0,themeKey,courseSeed),-a);
    else if(target.s>=2*a+arc&&target.s<=2*a+2*arc)look.set(3*t.radius,height(target.s,0,themeKey,courseSeed),0);
    desiredPos.copy(look).add(new THREE.Vector3(0,125,30));
  }
  else if(mode==='close'){desiredPos.copy(look).add(offset(3.4,2,-4.2));look.y+=0.15;}
  else if(mode==='side'){desiredPos.copy(look).add(offset(8,6,6));look.z-=1;}
  else if(mode==='lobby'){desiredPos.copy(look).add(offset(4,26,18));}
  else{desiredPos.copy(look).add(offset(8,34,32));look.x+=direction.tx*9;look.z+=direction.tz*9;}
  if(mini){miniCamera.position.copy(desiredPos);miniCamera.lookAt(look);return;}
  // Reframe below the top broadcast HUD without cropping the bottom safe area.
  if(!cameraReady){camera.position.copy(desiredPos);smoothLook.copy(look);cameraReady=true;}
  camera.position.lerp(desiredPos,0.075);smoothLook.lerp(look,0.1);camera.lookAt(smoothLook);
  camera.updateMatrixWorld();
  sun.position.copy(look).add(new THREE.Vector3(25,55,20));sun.target.position.copy(look);sun.target.updateMatrixWorld();
}
function placeLabels(snap){
  const w=stage.clientWidth,h=stage.clientHeight,boxes=[{x:w*.05,y:h*.23,w:w*.38,h:h*.17}],order=rank(snap.active);
  if(replay)boxes.push({x:w*.62,y:h*.46,w:w*.32,h:h*.15});
  const lines=[];
  for(const l of labels.values())l.hidden=true;
  for(const [i,p]of order.entries()){
    if(p.cleared||p.dnf)continue;
    const label=labels.get(p.id);if(!label)continue;
    const point=(p.pos?new THREE.Vector3(p.pos.x,p.pos.y+.7,p.pos.z):v(p.s,p.l,RADIUS+.7)).project(camera);
    if(point.z< -1||point.z>1)continue;
    let x=(point.x+1)*w/2,y=(1-point.y)*h/2;
    if(x<10||x>w-10||y<h*.20||y>h*.70)continue;
    label.textContent='@'+p.name;label.classList.toggle('leader',replay?p.id===replay.id:i===0);label.hidden=false;
    const lw=Math.min(w*.34,label.offsetWidth),lh=label.offsetHeight;
    x=Math.max(lw/2+8,Math.min(w-lw/2-8,x));
    const anchorX=x,anchorY=y;let placed=false;
    for(let tries=0;tries<7;tries++){
      const box={x:x-lw/2-2,y:y-lh-2,w:lw+4,h:lh+4};
      if(!boxes.some(b=>box.x<b.x+b.w&&box.x+box.w>b.x&&box.y<b.y+b.h&&box.y+box.h>b.y)&&y>h*.21){
        boxes.push(box);placed=true;break;
      }
      y-=lh+3;
    }
    if(!placed||anchorY-y>h*.13){label.hidden=true;continue;}
    label.style.left=x+'px';label.style.top=y+'px';
    if(anchorY-y>5){
      const line=document.createElementNS('http://www.w3.org/2000/svg','line');
      line.setAttribute('x1',String(anchorX));line.setAttribute('y1',String(anchorY));
      line.setAttribute('x2',String(x));line.setAttribute('y2',String(y));
      line.setAttribute('stroke','hsla('+p.color+',80%,75%,.55)');line.setAttribute('stroke-width','1');
      lines.push(line);
    }
  }
  $('labelLines').replaceChildren(...lines);
}
function resize(){
  renderer.setSize(stage.clientWidth,stage.clientHeight,false);camera.aspect=stage.clientWidth/stage.clientHeight;camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage);
function toast(text){$('toast').textContent=text;$('toast').hidden=false;setTimeout(()=>$('toast').hidden=true,4500);}
function banner(title,name,duration=3200){
  $('eventKicker').textContent=title;$('eventName').textContent=name;$('event').classList.add('show');eventUntil=performance.now()+duration;
}
function onEvents(snap){
  if(lastSeq===null){lastSeq=Math.max(0,...snap.events.map(e=>e.seq));return;}
  for(const e of snap.events){
    if(e.seq<=lastSeq)continue;lastSeq=e.seq;
    let text='';
    if(e.type==='joined'){text='@'+e.name+' · yarışa katıldı';if(snap.phase!=='race')banner('ARENA SENİN','@'+e.name);}
    if(e.type==='queued'){text='@'+e.name+' · '+e.targetRound+'. yarışa kaydoldu';if(!replay&&!focus)banner('SONRAKİ YARIŞA KAYIT','@'+e.name);}
    if(e.type==='thanks'){text='@'+e.name+' · mevcut bilyeye destek';const m=meshes.get(e.id);if(m)m.userData.flash=performance.now()+1500;}
    if(e.type==='retired'){text='@'+e.name+' · parkur dışına çıktı (DNF)';}
    if(e.type==='boost')text='@'+e.name+' · hız bandına temas etti';
    if(e.type==='lead'){
      text='@'+e.name+' · yeni lider';
      banner('YENİ LİDER','@'+e.name);if(snap.director.close)focus={id:e.id,until:performance.now()+3500,kind:'lead'};
      if(snap.director.replay&&!pendingReplay&&!replay&&history.length>40)pendingReplay={id:e.id,time:e.time,at:performance.now()+1600};
      ping(660);
    }
    if(e.type==='focus'&&!replay&&!pendingReplay&&(!focus||focus.until<performance.now())&&snap.active.every(p=>p.finish===null)){
      const front=rank(snap.active);const duel=front[1]&&front[0].s-front[1].s<3;
      banner(e.rank+'. SIRADA','@'+e.name,2200);
      if(!duel)focus={id:e.id,until:performance.now()+2500,kind:'viewer'};
    }
    if(e.type==='finish'){
      text='@'+e.name+' · finiş';
      replay=null;pendingReplay=null;
      if(snap.active.filter(p=>p.finish!==null).length===1){banner('FİNİŞ · '+e.time.toFixed(2)+' SN','@'+e.name);ping(880);}
    }
    if(e.type==='start'){cameraReady=false;ping(440);}
    if(e.type==='results'){replay=null;pendingReplay=null;focus=null;}
    if(text){logLines.unshift(text);logLines.splice(35);}
  }
}
function drawUI(){
  if(!state)return;
  const s=state,order=rank(s.active),first=order[0];
  $('modeBadge').textContent=s.mode==='demo'?'DENEME':s.connection.state==='connected'?'CANLI':'BAĞLANTI YOK';
  $('round').textContent='YARIŞ '+String(s.round).padStart(2,'0');
  $('phase').textContent=s.paused?'DURAKLATILDI':{lobby:'YERİNİ AL',countdown:'HAZIR MISIN?',race:'YARIŞ BAŞLADI',results:'TUR TAMAMLANDI'}[s.phase];
  $('clock').replaceChildren(document.createTextNode(s.phase==='race'?Math.floor(s.time):Math.max(0,Math.ceil(s.remaining))));
  const suffix=document.createElement('span');suffix.textContent='SN';$('clock').append(suffix);
  $('theme').textContent=THEMES[s.theme].name.toLocaleUpperCase('tr');
  $('count').textContent=s.active.length+' / 32 BİLYE';$('queue').textContent='SIRADA '+s.queue.length;
  $('progress').style.width=(s.phase==='race'?(first?.s||0)/s.length*100:s.phase==='lobby'?(40-s.remaining)/40*100:100)+'%';
  $('section').textContent=s.phase==='race'?section(first?.s||0,s.theme):s.phase==='lobby'?'Katılım açık':'Katılım sonraki yarışa';
  $('rule').textContent=s.phase==='race'?s.active.filter(p=>p.finish!==null).length+' / '+s.targetFinishers+' finiş · İlk '+s.targetFinishers+' tamamlanınca yarış biter · Hedef ≈ 2 dk':s.phase==='lobby'?'Bir hediye · Bir yarış · Kişi başına tek bilye':'Yeni katılımcılar sonraki yarışa alınır.';
  $('centerMessage').hidden=s.phase!=='lobby'||s.active.length>0;
  $('countdown').hidden=s.phase!=='countdown';$('countdown').textContent=Math.max(1,Math.ceil(s.remaining));
  $('leaders').hidden=s.phase==='results'||s.active.length===0;
  $('leaders').replaceChildren(...order.slice(0,5).map((p,i)=>{
    const li=document.createElement('li'),n=document.createElement('b'),dot=document.createElement('em'),name=document.createElement('span');
    n.textContent=String(i+1).padStart(2,'0');dot.style.background='hsl('+p.color+' 80% 65%)';name.textContent='@'+p.name;
    li.append(n,dot,name);return li;
  }));
  $('podium').hidden=s.phase!=='results';
  if(s.phase==='results'){
    $('podiumRows').replaceChildren(...s.results.filter(p=>p.finish!==null).slice(0,10).map(p=>{
      const row=document.createElement('div');row.className='podium-row';
      const num=document.createElement('b'),name=document.createElement('span'),time=document.createElement('small');
      num.textContent=p.place;name.textContent='@'+p.name;time.textContent=p.finish===null?'DNF':p.finish.toFixed(2)+' sn';row.append(num,name,time);return row;
    }));
    const best=[...s.results].filter(p=>p.finish!==null).sort((a,b)=>b.gain-a.gain)[0];
    $('comeback').textContent=best&&best.gain>0?'Turun geri dönüşü: @'+best.name+' · '+best.gain+' sıra kazandı':'Sonuçlar kaydedildi. Yeni bir hikâye başlıyor.';
  }
  $('connectionTitle').textContent={demo:'Deneme modu',connected:'TikTok LIVE bağlı',offline:'TikTok bağlantısı yok',connecting:'TikTok bağlanıyor',warning:'Bağlantı uyarısı',error:'Kayıt hatası'}[s.connection.state]||s.connection.state;
  $('connectionText').textContent=s.connection.message;$('connectionDot').style.background=s.connection.state==='connected'?'#77f3d4':'#ffc879';
  $('demoCard').hidden=s.mode!=='demo';$('connect').textContent=s.mode==='demo'?'Canlıya bağlan · denemeyi temizle':'Canlı bağlantıyı başlat';
  $('pause').textContent=s.paused?'Devam et':'Duraklat';$('auto').textContent='Otomatik: '+(s.auto?'açık':'kapalı');
  $('start').disabled=s.phase!=='lobby'||!s.active.length;$('next').disabled=s.phase!=='results';
  $('trackSelect').disabled=s.phase!=='lobby';$('trackSelect').value=s.theme;
  $('closePass').checked=s.director.close;$('replayPass').checked=s.director.replay;
  $('votes').textContent='Doğa '+(s.votes.nature||0)+' · Neon '+(s.votes.neon||0)+' · Buz '+(s.votes.ice||0)+' · Lav '+(s.votes.lava||0);
  $('log').replaceChildren(...logLines.map(t=>{const li=document.createElement('li');li.textContent=t;return li;}));
}
async function control(action,data={}){
  try{
    const r=await fetch('/control',{method:'POST',headers:{'Content-Type':'application/json','X-Arena-Token':token},body:JSON.stringify({action,...data})});
    const result=await r.json();if(!r.ok)throw new Error(result.error);return true;
  }catch(e){toast(e.message);return false;}
}
for(const[id,action]of [['start','start'],['pause','pause'],['auto','auto'],['next','next'],['fill','demoFill'],['reset','resetDemo'],['disconnect','disconnect'],['demo','demo']])$(id).onclick=()=>control(action);
for(const [id,setting] of [['closePass','close'],['replayPass','replay']]){
 $(id).onchange=()=>control('director',{setting,enabled:$(id).checked});
}
$('trackSelect').onchange=()=>control('track',{theme:$('trackSelect').value});
$('gift').onclick=()=>control('demoGift',{name:$('demoName').value});
$('connect').onclick=()=>control('connect',{username:$('username').value});
$('quality').onchange=()=>{
  const low=$('quality').value==='low';renderer.setPixelRatio(low?1:Math.min(devicePixelRatio,1.5));renderer.shadowMap.enabled=!low;resize();
};
let audio=null, musicStep=0;
function audioReady(){
  if(!audio)audio=new (window.AudioContext||window.webkitAudioContext)();
  audio.resume().catch(()=>{});
}
$('sound').onchange=()=>{if($('sound').checked)audioReady();};
function tone(freq,volume=0.03,duration=.16,type='sine'){
  if(!$('sound').checked||!audio||audio.state!=='running')return;
  const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.value=freq;
  g.gain.setValueAtTime(volume,audio.currentTime);g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+duration);
  o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+duration);
}
function ping(freq){tone(freq,.07,.4,'sine');}
setInterval(()=>{
  if(!state||state.paused)return;
  const notes=state.phase==='race'?[110,164.81,130.81,196,146.83,164.81,220,196]:[130.81,196,164.81,261.63,196,164.81,146.83,196];
  tone(notes[musicStep%notes.length],.018,.22,'triangle');
  if(musicStep%4===0)tone(52,.035,.12,'sine');musicStep++;
},250);
if(new URLSearchParams(location.search).has('sound')){$('sound').checked=true;audioReady();}
async function connect(){
  try{
    const r=await fetch('/config');({token}=await r.json());
    socket=new WebSocket(location.origin.replace('http','ws')+'/stream?token='+encodeURIComponent(token));
    socket.onopen=()=>{connected=true;lastPacket=performance.now();$('offline').hidden=true;};
    socket.onmessage=e=>{
      const next=JSON.parse(e.data);lastPacket=performance.now();
      if(next.round!==lastRound||courseSeed!==next.seed){history=[];replay=null;pendingReplay=null;focus=null;cameraReady=false;lastRound=next.round;}
      if(lastSeq!==null && next.events.length && next.events.at(-1).seq<lastSeq)lastSeq=null;
      if(!next.director.close && focus?.kind==='lead')focus=null;
      if(!next.director.replay){if(replay)cameraReady=false;replay=null;pendingReplay=null;}
      previous=state;state=next;receivedAt=performance.now();
      if(state.phase==='race'&&(!history.length||state.time>history.at(-1).time)){
        history.push(state);while(history.length&&state.time-history[0].time>10)history.shift();
      }
      if(themeKey!==state.theme||courseSeed!==state.seed){
        courseSeed=state.seed;
        themeKey=state.theme;const t=THEMES[themeKey];scene.background.set(t.sky);scene.fog.color.set(t.sky);
        trackMaterial.color.set(t.road);railMaterial.color.set(t.rail);railMaterial.emissive.set(t.rail);obstacleMaterial.color.set(t.accent);buildTrack(themeKey);
      }
      ensureMarbles(state.active);onEvents(state);
    };
    socket.onclose=()=>{connected=false;$('offline').hidden=false;setTimeout(connect,2000);};
    socket.onerror=()=>socket.close();
  }catch{connected=false;$('offline').hidden=false;setTimeout(connect,2000);}
}
connect();
function interpolate(a,b,t){
  if(!a||a.round!==b.round||a.phase!==b.phase)return b;
  const older=new Map(a.active.map(p=>[p.id,p]));
  return {...b,time:a.time+(b.time-a.time)*t,active:b.active.map(p=>{
    const q=older.get(p.id);if(!q)return p;
    let pos=p.pos,rotation=p.rotation;
    if(q.pos&&p.pos)pos={x:q.pos.x+(p.pos.x-q.pos.x)*t,y:q.pos.y+(p.pos.y-q.pos.y)*t,z:q.pos.z+(p.pos.z-q.pos.z)*t};
    if(q.rotation&&p.rotation)rotation=new THREE.Quaternion().fromArray(q.rotation).slerp(new THREE.Quaternion().fromArray(p.rotation),t).toArray();
    return {...p,s:q.s+(p.s-q.s)*t,l:q.l+(p.l-q.l)*t,pos,rotation};
  })};
}
function replayAt(t){
  const frames=replay.frames;
  let i=0;while(i<frames.length-2&&frames[i+1].time<t)i++;
  const a=frames[i],b=frames[Math.min(i+1,frames.length-1)];
  return interpolate(a,b,Math.max(0,Math.min(1,(t-a.time)/Math.max(.001,b.time-a.time))));
}
let lastFrame=performance.now();
function frame(now){
  requestAnimationFrame(frame);
  const dt=Math.min(.05,(now-lastFrame)/1000);lastFrame=now;
  if(now-fpsAt>1000){$('fps').textContent=Math.round(frameCount*1000/(now-fpsAt))+' FPS';frameCount=0;fpsAt=now;}frameCount++;
  if(connected&&now-lastPacket>4000){$('offline').hidden=false;}else if(connected)$('offline').hidden=true;
  if(eventUntil<now)$('event').classList.remove('show');
  if(!state){
    const empty={active:[],time:0,phase:'lobby'};cameraPose(empty,now);renderer.render(scene,camera);return;
  }
  if(now-uiAt>180){drawUI();uiAt=now;}
  const live=interpolate(previous,state,Math.min(1,(now-receivedAt)/34));
  if(pendingReplay&&now>=pendingReplay.at&&state.phase==='race'&&!state.active.some(p=>p.finish!==null)){
    const frames=history.filter(x=>x.time>=pendingReplay.time-2.6&&x.time<=pendingReplay.time+1.2);
    if(frames.length>10){replay={...pendingReplay,frames,start:now,from:frames[0].time,to:frames.at(-1).time};focus=null;cameraReady=false;}
    pendingReplay=null;
  }
  let shown=live;
  if(replay){
    const t=replay.from+(now-replay.start)/1000*.65;
    if(t>replay.to||state.phase!=='race'){replay=null;cameraReady=false;}
    else shown=replayAt(t);
  }
  $('replayBadge').hidden=!replay;$('liveBadge').hidden=!replay;
  updateMarbles(shown);cameraPose(shown,now);placeLabels(shown);
  for(const m of meshes.values()){
    const flash=m.userData.flash>now;m.children[0].material.emissive.set(flash?0x55aa88:0x000000);
    m.children[0].material.emissiveIntensity=flash ? 0.8 : 0;
  }
  renderer.setScissorTest(false);renderer.setViewport(0,0,stage.clientWidth,stage.clientHeight);renderer.render(scene,camera);
  if(replay){
    updateMarbles(live);cameraPose(live,now,true);
    const sw=stage.clientWidth,sh=stage.clientHeight,mw=sw*.31,mh=mw/1.5,x=sw*.63,y=sh*.40;
    renderer.setScissorTest(true);renderer.setScissor(x,y,mw,mh);renderer.setViewport(x,y,mw,mh);
    renderer.clearDepth();renderer.render(scene,miniCamera);renderer.setScissorTest(false);
  }
}
requestAnimationFrame(frame);
window.__arena={get state(){return state;},get replay(){return !!replay;},get marbleCount(){return meshes.size;}};
