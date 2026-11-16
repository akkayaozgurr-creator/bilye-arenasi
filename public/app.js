import * as THREE from '/vendor/three.module.js';
import { LENGTH, RADIUS, THEMES, world, width, height, BUMPERS, SPINNERS, section, hash } from '/shared/track.mjs';

const $=id=>document.getElementById(id);
const broadcast=new URLSearchParams(location.search).has('broadcast');
if(broadcast)document.body.classList.add('broadcast');
let state=null, previous=null, receivedAt=performance.now(), token='', socket=null, lastSeq=null;
let history=[], replay=null, pendingReplay=null, focus=null, eventUntil=0, lastRound=-1, themeKey='';
let frameCount=0, fpsAt=performance.now(), uiAt=0, connected=false, lastPacket=0;
const logLines=[], meshes=new Map(), labels=new Map(), spinnerMeshes=[];
const canvas=$('scene'), stage=$('stage');
let renderer;
try {renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});}
catch { $('offline').hidden=false; $('offline').textContent='3D görüntü açılamadı. Tarayıcıda donanım hızlandırmayı etkinleştir.';throw new Error('WebGL unavailable'); }
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x07131d);scene.fog=new THREE.FogExp2(0x07131d,0.008);
const camera=new THREE.PerspectiveCamera(48,9/16,0.1,260);
const miniCamera=new THREE.PerspectiveCamera(55,1.5,0.1,230);
scene.add(new THREE.HemisphereLight(0xc1f5ff,0x153637,2.0));
const sun=new THREE.DirectionalLight(0xffeccb,3.1);sun.position.set(30,110,0);sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-30;sun.shadow.camera.right=30;
sun.shadow.camera.top=30;sun.shadow.camera.bottom=-30;sun.shadow.camera.near=1;sun.shadow.camera.far=180;
sun.shadow.bias=-0.0005;scene.add(sun);scene.add(sun.target);
const trackMaterial=new THREE.MeshStandardMaterial({color:0x183a48,roughness:0.55,metalness:0.3,side:THREE.DoubleSide});
const railMaterial=new THREE.MeshStandardMaterial({color:0x42ead5,emissive:0x42ead5,emissiveIntensity:0.5,roughness:0.3,metalness:0.6});
const obstacleMaterial=new THREE.MeshStandardMaterial({color:0xff9552,roughness:0.3,metalness:0.35});
const darkMaterial=new THREE.MeshStandardMaterial({color:0x0c202c,roughness:0.5,metalness:0.5});
function v(s,l=0,lift=0){const p=world(s,l,lift);return new THREE.Vector3(p.x,p.y,p.z);}
function roadMesh(start,end,half,material,lift=0){
  const positions=[],indices=[],rows=Math.ceil((end-start)/1.5),cols=10;
  for(let i=0;i<=rows;i++){const s=start+(end-start)*i/rows;for(let j=0;j<=cols;j++){
    const l=(j/cols*2-1)*(typeof half==='function'?half(s):half),p=world(s,l,lift);
    positions.push(p.x,p.y,p.z);
  }}
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const a=i*(cols+1)+j,b=a+cols+1;indices.push(a,b,a+1,b,b+1,a+1);}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,material);mesh.receiveShadow=true;scene.add(mesh);return mesh;
}
roadMesh(-8,LENGTH+22,width,trackMaterial);
for(const side of [-1,1]){
  const points=[];for(let s=-8;s<=LENGTH+22;s+=2)points.push(v(s,side*width(s),0.25));
  const curve=new THREE.CatmullRomCurve3(points);
  const rail=new THREE.Mesh(new THREE.TubeGeometry(curve,600,0.13,6,false),railMaterial);scene.add(rail);
  const lower=new THREE.Mesh(new THREE.TubeGeometry(curve,450,0.32,5,false),darkMaterial);lower.position.y=-0.5;scene.add(lower);
}
roadMesh(310,370,0.7,obstacleMaterial,0.5);
for(const o of BUMPERS){
  const m=new THREE.Mesh(new THREE.CylinderGeometry(o.r,o.r,1.2,24),obstacleMaterial);m.position.copy(v(o.s,o.l,0.5));m.castShadow=true;scene.add(m);
  const top=new THREE.Mesh(new THREE.TorusGeometry(o.r*0.78,0.07,6,24),railMaterial);top.rotation.x=Math.PI/2;top.position.copy(v(o.s,o.l,1.13));scene.add(top);
}
for(const o of SPINNERS){
  const group=new THREE.Group();group.position.copy(v(o.s,o.l,0.45));
  const arm=new THREE.Mesh(new THREE.BoxGeometry(o.length*2,0.55,0.46),obstacleMaterial);arm.castShadow=true;group.add(arm);
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(0.45,0.5,1.6,16),darkMaterial);group.add(hub);
  scene.add(group);spinnerMeshes.push({group,o});
}
for(let s=0;s<LENGTH;s+=25){
  const support=new THREE.Mesh(new THREE.CylinderGeometry(0.16,0.3,16,6),darkMaterial);
  support.position.copy(v(s,0,-8.3));scene.add(support);
  for(const side of [-1,1]){
    const lamp=new THREE.Mesh(new THREE.BoxGeometry(0.13,1.8,0.13),railMaterial);
    lamp.position.copy(v(s,side*(width(s)+0.3),1));scene.add(lamp);
  }
}
const gate=new THREE.Group();for(const l of [-5.5,5.5]){
  const post=new THREE.Mesh(new THREE.BoxGeometry(0.35,5,0.35),railMaterial);post.position.copy(v(LENGTH,l,2.5));gate.add(post);
}
const arch=new THREE.Mesh(new THREE.BoxGeometry(11.3,0.55,0.55),railMaterial);arch.position.copy(v(LENGTH,0,5));gate.add(arch);scene.add(gate);
for(let j=0;j<14;j++)for(let k=0;k<2;k++){
  const m=new THREE.Mesh(new THREE.BoxGeometry(0.8,0.025,0.7),new THREE.MeshStandardMaterial({color:(j+k)%2?0x17222b:0xeafff1}));
  m.position.copy(v(LENGTH-0.35+k*0.7,(j-6.5)*0.8,0.05));scene.add(m);
}
const startGate=new THREE.Mesh(new THREE.BoxGeometry(11.4,0.9,0.18),railMaterial);startGate.position.copy(v(11.3,0,0.6));scene.add(startGate);
const starsGeo=new THREE.BufferGeometry(),starPos=[];
for(let i=0;i<500;i++){const s=i*1.3;starPos.push((hash(i+'x')%240)-120,height(s)+10+(hash(i+'y')%80),-s);}
starsGeo.setAttribute('position',new THREE.Float32BufferAttribute(starPos,3));
scene.add(new THREE.Points(starsGeo,new THREE.PointsMaterial({color:0x8eeedd,size:0.13,transparent:true,opacity:0.65})));
const sphereGeo=new THREE.SphereGeometry(RADIUS,24,16),ringGeo=new THREE.TorusGeometry(RADIUS*1.005,0.018,6,36);
function ensureMarbles(players){
  const ids=new Set(players.map(p=>p.id));
  for(const[id,group]of meshes)if(!ids.has(id)){
    scene.remove(group);group.children.forEach(c=>{if(c.material)c.material.dispose();});meshes.delete(id);labels.get(id)?.remove();labels.delete(id);
  }
  for(const p of players)if(!meshes.has(p.id)){
    const color=new THREE.Color().setHSL(p.color/360,0.85,0.40);
    const group=new THREE.Group();
    const ball=new THREE.Mesh(sphereGeo,new THREE.MeshPhysicalMaterial({color,metalness:0.3,roughness:0.12,clearcoat:1,clearcoatRoughness:0.1}));
    ball.castShadow=true;ball.receiveShadow=true;group.add(ball);
    const ring=new THREE.Mesh(ringGeo,new THREE.MeshStandardMaterial({color:0xeafff4,emissive:color,emissiveIntensity:0.25,roughness:0.25}));ring.rotation.y=0.7;group.add(ring);
    scene.add(group);meshes.set(p.id,group);
    const label=document.createElement('div');label.className='name-label';label.style.setProperty('--label-color','hsl('+p.color+' 80% 65%)');$('labels').append(label);labels.set(p.id,label);
  }
}
function updateMarbles(snap){
  for(const p of snap.active){
    const m=meshes.get(p.id);if(!m)continue;
    m.position.copy(v(p.s,p.l,RADIUS));m.rotation.x=-p.s/RADIUS;m.rotation.z=-p.l/RADIUS;
  }
  for(const {group,o}of spinnerMeshes)group.rotation.y=snap.time*o.speed;
  startGate.visible=snap.phase==='lobby'||snap.phase==='countdown';
}
function rank(players){return [...players].sort((a,b)=>{
  if(a.finish!==null||b.finish!==null)return(a.finish??Infinity)-(b.finish??Infinity)||a.order-b.order;
  return b.s-a.s||a.order-b.order;
});}
const look=new THREE.Vector3(),desiredPos=new THREE.Vector3(),smoothLook=new THREE.Vector3();
let cameraReady=false;
function cameraPose(snap,now,mini=false){
  const order=rank(snap.active),lead=order[0];
  let target=lead||{s:8,l:0},mode=$('camera').value;
  if(mini)mode='wide';
  else if(replay){target=snap.active.find(p=>p.id===replay.id)||target;mode='side';}
  else if(focus && now<focus.until && snap.phase==='race'){
    target=snap.active.find(p=>p.id===focus.id)||target;mode=focus.kind==='lead'?'side':'close';
  }else if(mode==='auto'){
    const duel=order[1]&&lead&&lead.finish===null&&lead.s-order[1].s<2.7;
    const cycle=snap.time%18;
    mode=duel&&cycle>9&&cycle<12?'side':cycle>=15?'close':'wide';
  }
  if(snap.phase==='lobby'||snap.phase==='countdown'){target={s:7,l:0};mode='lobby';}
  if(snap.phase==='results'){target={s:LENGTH-2,l:0};mode='wide';}
  look.copy(v(target.s,target.l,0.5));
  if(mode==='close'){desiredPos.copy(look).add(new THREE.Vector3(3.4,2.0,-4.2));look.y+=0.15;}
  else if(mode==='side'){desiredPos.copy(look).add(new THREE.Vector3(8,6,6));look.z-=1;}
  else if(mode==='lobby'){desiredPos.copy(look).add(new THREE.Vector3(4,26,18));}
  else{desiredPos.copy(look).add(new THREE.Vector3(11,24,24));look.z-=9;}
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
    const label=labels.get(p.id);if(!label)continue;
    const point=v(p.s,p.l,RADIUS+0.7).project(camera);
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
    if(e.type==='rescue'){text='@'+e.name+' · son kontrol noktasına alındı';}
    if(e.type==='lead'){
      text='@'+e.name+' · yeni lider';
      banner('YENİ LİDER','@'+e.name);focus={id:e.id,until:performance.now()+3500,kind:'lead'};
      if(!pendingReplay&&!replay&&history.length>40)pendingReplay={id:e.id,time:e.time,at:performance.now()+1600};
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
  $('progress').style.width=(s.phase==='race'?(first?.s||0)/LENGTH*100:s.phase==='lobby'?(40-s.remaining)/40*100:100)+'%';
  $('section').textContent=s.phase==='race'?section(first?.s||0):s.phase==='lobby'?'Katılım açık':'Katılım sonraki yarışa';
  $('rule').textContent=s.phase==='race'&&first?.finish!==null&&first?.finish!==undefined?'Finiş için kalan süre: '+Math.max(0,Math.ceil(Math.min(180-s.time,45-(s.time-first.finish))))+' sn · Bitiremeyenler DNF olarak kaydedilir.':s.phase==='lobby'?'Bir hediye · Bir yarış · Kişi başına tek bilye':'Yeni katılımcılar sonraki yarışa alınır. Ek hediye hız avantajı vermez.';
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
    $('podiumRows').replaceChildren(...s.results.slice(0,3).map(p=>{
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
  $('votes').textContent='Neon '+(s.votes.neon||0)+' · Buz '+(s.votes.ice||0)+' · Lav '+(s.votes.lava||0);
  $('log').replaceChildren(...logLines.map(t=>{const li=document.createElement('li');li.textContent=t;return li;}));
}
async function control(action,data={}){
  try{
    const r=await fetch('/control',{method:'POST',headers:{'Content-Type':'application/json','X-Arena-Token':token},body:JSON.stringify({action,...data})});
    const result=await r.json();if(!r.ok)throw new Error(result.error);return true;
  }catch(e){toast(e.message);return false;}
}
for(const[id,action]of [['start','start'],['pause','pause'],['auto','auto'],['next','next'],['fill','demoFill'],['reset','resetDemo'],['disconnect','disconnect'],['demo','demo']])$(id).onclick=()=>control(action);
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
      if(next.round!==lastRound){history=[];replay=null;pendingReplay=null;focus=null;cameraReady=false;lastRound=next.round;}
      if(lastSeq!==null && next.events.length && next.events.at(-1).seq<lastSeq)lastSeq=null;
      previous=state;state=next;receivedAt=performance.now();ensureMarbles(state.active);
      if(state.phase==='race'&&(!history.length||state.time>history.at(-1).time)){
        history.push(state);while(history.length&&state.time-history[0].time>10)history.shift();
      }
      if(themeKey!==state.theme){
        themeKey=state.theme;const t=THEMES[themeKey];scene.background.set(t.sky);scene.fog.color.set(t.sky);
        trackMaterial.color.set(t.road);railMaterial.color.set(t.rail);railMaterial.emissive.set(t.rail);obstacleMaterial.color.set(t.accent);
      }
      onEvents(state);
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
    const q=older.get(p.id);return q?{...p,s:q.s+(p.s-q.s)*t,l:q.l+(p.l-q.l)*t}:p;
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
