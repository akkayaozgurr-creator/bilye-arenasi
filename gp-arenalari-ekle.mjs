import {readFileSync, writeFileSync, existsSync} from 'node:fs';

function read(file) {
  if (!existsSync(file)) throw new Error(file + ' bulunamadı. Scripti proje ana klasöründe çalıştır.');
  return readFileSync(file, 'utf8');
}

function write(file, text) {
  const old = read(file);
  if (!existsSync(file + '.bak')) writeFileSync(file + '.bak', old);
  writeFileSync(file, text, 'utf8');
  console.log('Güncellendi:', file);
}

function replace(file, search, replacement) {
  const old = read(file);
  const next = typeof search === 'string'
    ? old.replace(search, replacement)
    : old.replace(search, replacement);
  if (next === old) throw new Error(file + ' içinde beklenen bölüm bulunamadı.');
  write(file, next);
}

const themes = `export const THEMES={
 neon:{name:'Neon Arena',sky:0x08091e,road:0x183a48,rail:0x42ead5,accent:0xff9552,radius:20,straight:149,grade:.105},
 nature:{name:'Doğa Yarışı',sky:0xb6d9dc,road:0xd7bb83,rail:0x705239,accent:0x788b62,radius:26,straight:135,grade:.105},
 ice:{name:'Buz Vadisi',sky:0x98c4da,road:0xb6d9e4,rail:0xe5fcff,accent:0x668cff,radius:23,straight:139,grade:.105},
 highway:{name:'Otoban',sky:0xaec7d6,road:0x4b4e50,rail:0x9ea6aa,accent:0xef701b,radius:28,straight:132,grade:.105},
 lava:{name:'Lav Fabrikası',sky:0x21131b,road:0x51404a,rail:0xff784a,accent:0xffce67,radius:18,straight:152,grade:.105},

 citygp:{name:'Gece Şehir GP',sky:0x050716,road:0x1b2028,rail:0x29f0ff,accent:0xff3366,radius:22,straight:146,grade:.104},
 desertgp:{name:'Çöl Işıkları GP',sky:0x20142b,road:0x413631,rail:0xffbf5a,accent:0x3fd3ff,radius:30,straight:134,grade:.102},
 mountaingp:{name:'Dağ Zirvesi GP',sky:0x9fc7dd,road:0x343d42,rail:0xdde9ee,accent:0xff4e35,radius:18,straight:154,grade:.118},
 marinagp:{name:'Sahil Marina GP',sky:0x07182a,road:0x2a313b,rail:0x4fdcff,accent:0xffd05a,radius:24,straight:142,grade:.104}
};`;

replace('shared/track.mjs', /export const THEMES=\{[\s\S]*?\n\};/, themes);

replace(
  'shared/track.mjs',
  /const courseGrades=\{[\s\S]*?\};/,
  `const courseGrades={
 neon:.222,nature:.204,ice:.210,lava:.218,highway:.202,
 citygp:.214,desertgp:.198,mountaingp:.226,marinagp:.206
};`
);

replace(
  'shared/track.mjs',
  /const profiles=\{[\s\S]*?\n\};/,
  `const profiles={
 neon:{forms:['coil','fin','coil'],arms:10,stations:48},
 nature:{forms:['stone','stump','log'],arms:9,stations:48},
 ice:{forms:['crystal','iceSlab','iceBoulder'],arms:9,stations:50},
 lava:{forms:['basalt','slag','basalt'],arms:11,stations:49},
 highway:{forms:['cone','barrier','drum'],arms:0,stations:54},

 citygp:{forms:['barrier','drum','cone'],arms:8,stations:56},
 desertgp:{forms:['stone','cone','basalt'],arms:6,stations:50},
 mountaingp:{forms:['stone','log','barrier'],arms:7,stations:52},
 marinagp:{forms:['barrier','drum','fin'],arms:8,stations:54}
};`
);

replace(
  'shared/track.mjs',
  `if((key==='ice'||key==='nature'||key==='highway')&&i%4===1){`,
  `if(['ice','nature','highway','citygp','desertgp','mountaingp','marinagp'].includes(key)&&i%4===1){`
);

replace(
  'shared/track.mjs',
  /export function section\(s,key='neon'\)\{[\s\S]*?\nexport function surface/,
  `export function section(s,key='neon'){
 const t=THEMES[key],a=t.straight,arc=t.radius*Math.PI;
 if(s<45)return 'Start rampası';
 if(s<a)return ({
  nature:'Orman patikası',highway:'Yol çalışması',ice:'Buz geçidi',lava:'Bazalt tarlası',neon:'Neon slalom',
  citygp:'Şehir içi düzlüğü',desertgp:'Çöl düzlükleri',mountaingp:'Tırmanış sektörü',marinagp:'Marina sahili'
 })[key]||'İlk sektör';
 if(s<a+arc)return '180° U dönüşü';
 if(s<2*a+arc)return ({
  nature:'Dönen kütükler',highway:'Hız şeridi',ice:'Kırık buz',lava:'Döner çekiçler',neon:'Dönen kanatlar',
  citygp:'Pit yolu şikanı',desertgp:'Projektör virajı',mountaingp:'Tünel ve köprü',marinagp:'Liman şikanı'
 })[key]||'Orta sektör';
 if(s<2*a+2*arc)return 'İkinci U dönüşü';
 return 'Final düzlüğü';
}
export function surface`
);

replace(
  'shared/race.mjs',
  /const theme = \{[\s\S]*?\}\[text\];/,
  `const theme = {
      '!neon':'neon',
      '!buz':'ice',
      '!otoban':'highway',
      '!lav':'lava',
      '!doga':'nature',
      '!doğa':'nature',
      '!sehir':'citygp',
      '!şehir':'citygp',
      '!city':'citygp',
      '!colgp':'desertgp',
      '!çolgp':'desertgp',
      '!çölgp':'desertgp',
      '!col':'desertgp',
      '!çöl':'desertgp',
      '!zirve':'mountaingp',
      '!dag':'mountaingp',
      '!dağ':'mountaingp',
      '!marina':'marinagp',
      '!liman':'marinagp'
    }[text];`
);

const materials = `import * as THREE from '/vendor/three.module.js';
import { randomStream } from '/shared/track.mjs';

const textures=new Map(),loader=new THREE.TextureLoader();
const aliases={
 neon:'deck',ice:'glacier',lava:'basalt',highway:'asphalt',
 citygp:'asphalt',desertgp:'asphalt',mountaingp:'asphalt',marinagp:'concrete'
};
export function materialMap(key,channel='color'){
 const slug=aliases[key]||key, id=slug+'-'+channel;
 if(!textures.has(id)){
  const map=loader.load('/textures/'+id+'.webp');if(channel==='color')map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=8;textures.set(id,map);
 }
 return textures.get(id);
}
export function finishMaterial(m,key,scale=1){
 m.map=materialMap(key);m.normalMap=materialMap(key,'normal');m.roughnessMap=materialMap(key,'rough');
 m.normalScale.setScalar(scale);m.needsUpdate=true;return m;
}
export function landscape(group,key,seed,length,point){
 if(key==='neon'||key==='citygp'||key==='marinagp')return;
 const rng=randomStream(seed,'scenery:'+key), nature=key==='nature';
 const terrain=new THREE.PlaneGeometry(500,500,70,70);
 terrain.rotateX(-Math.PI/2);
 const coords=terrain.attributes.position,uv=terrain.attributes.uv;
 for(let i=0;i<coords.count;i++){
   const x=coords.getX(i),z=coords.getZ(i);
   const desert=key==='desertgp',mountain=key==='mountaingp';
   const amp=desert?5.8:mountain?4.5:2.8;
   coords.setY(i,amp*Math.sin(x*.045+z*.023)+2*Math.cos(z*.08)+rng()*.6);
   uv.setXY(i,x/6,z/6);
 }
 terrain.computeVertexNormals();
 const groundKey={nature:'grass',highway:'grass',ice:'snow',lava:'stone',desertgp:'stone',mountaingp:'grass'}[key]||'grass';
 const groundColor={desertgp:0xb7824d,mountaingp:0x66756c}[key]||0xffffff;
 const ground=new THREE.Mesh(terrain,new THREE.MeshStandardMaterial({map:materialMap(groundKey),color:groundColor,roughness:.96}));
 ground.position.set(45,-68,-80);ground.receiveShadow=true;ground.userData.ownMaterial=true;group.add(ground);

 const ridge=new THREE.PlaneGeometry(860,250,64,16);ridge.rotateX(-Math.PI/2);
 const vertices=ridge.attributes.position;
 for(let i=0;i<vertices.count;i++){
  const x=vertices.getX(i),z=vertices.getZ(i);
  const peak=Math.exp(-Math.pow(z/70,2))*(58+32*Math.sin(x*.033)+13*Math.cos(x*.084));
  vertices.setY(i,peak+rng()*5);
 }
 ridge.computeVertexNormals();
 const color={nature:0x566f65,ice:0xc6d5df,lava:0x493c48,desertgp:0xa86f3e,mountaingp:0x7c8791}[key]||0x566f65;
 const mountains=new THREE.Mesh(ridge,new THREE.MeshStandardMaterial({color,roughness:1}));
 mountains.position.set(0,12,-260);mountains.userData.ownMaterial=true;group.add(mountains);
 if(!nature&&!['mountaingp'].includes(key))return;
 const crown=pineCrown();
 const trunks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.12,.25,1,8),finishMaterial(new THREE.MeshStandardMaterial({roughness:.9}),'wood'),170);
 const needles=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshStandardMaterial({map:crown,alphaTest:.39,roughness:1,side:THREE.DoubleSide}),510);
 for(const m of [trunks,needles]){m.userData.ownMaterial=true;m.castShadow=true;m.receiveShadow=true;group.add(m);}
 const dummy=new THREE.Object3D(),shade=new THREE.Color();
 for(let i=0;i<170;i++){
   const s=rng()*length,d=(rng()<.5?-1:1)*(9+rng()*10),p=point(s,d,-2.55),h=4.6+rng()*5;
   dummy.rotation.set(0,0,0);dummy.position.copy(p);dummy.position.y+=h*.32;dummy.scale.set(1,h*.64,1);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix);
   dummy.position.copy(p);dummy.position.y+=h*.5;dummy.scale.set(h*.69,h,1);
   const yaw=rng()*Math.PI;
   for(let k=0;k<3;k++){
    dummy.rotation.y=yaw+k*Math.PI/3;dummy.updateMatrix();needles.setMatrixAt(3*i+k,dummy.matrix);
    shade.setRGB(.67+rng()*.21,.76+rng()*.19,.68+rng()*.20);needles.setColorAt(3*i+k,shade);
   }
 }
}
let foliage;
function pineCrown(){
 if(foliage)return foliage;
 const canvas=document.createElement('canvas');canvas.width=384;canvas.height=640;
 const ctx=canvas.getContext('2d'),rng=randomStream(397,'needles');
 for(let row=0;row<46;row++){
  const y=24+row*12, t=row/46;
  for(const side of [-1,1]){
   const reach=(12+154*t**.80)*(.63+.37*rng());
   const droop=(16+38*t)*(.6+rng()*.5);
   ctx.beginPath();ctx.moveTo(192,y);ctx.quadraticCurveTo(192+side*reach*.38,y+droop,192+side*reach,y+droop*.6);ctx.strokeStyle='#534e38';ctx.lineWidth=2.5;ctx.stroke();
   for(let n=0;n<90;n++){
    const u=rng(),x=192+side*reach*u,yy=y+droop*Math.sin(u*2.5),size=(2+10*(1-u)+rng()*7);
    const g=32+Math.floor(24*rng()+23*u);
    ctx.strokeStyle='rgb('+Math.round(g*.62)+','+g+','+Math.round(g*.76)+')';ctx.lineWidth=1.3+rng()*1.6;
    ctx.beginPath();ctx.moveTo(x,yy);ctx.lineTo(x+side*(size+2),yy-size*(.3+rng()*1.2));ctx.stroke();
   }
  }
 }
 foliage=new THREE.CanvasTexture(canvas);foliage.colorSpace=THREE.SRGBColorSpace;return foliage;
}
`;
write('public/materials.js', materials);

const scenery = `import * as T from '/vendor/three.module.js';
import {frame,width,randomStream} from '/shared/track.mjs';
import {finishMaterial,materialMap} from './materials.js';

let orbit;
export function skyFor(key){
 if(!['neon','citygp','marinagp'].includes(key))return null;
 if(!orbit){
  orbit=materialMap('orbit');
  orbit.mapping=T.EquirectangularReflectionMapping;
 }
 return orbit;
}

function makeMaterial(key,opts,map){
 const m=new T.MeshStandardMaterial(opts);
 if(map)finishMaterial(m,map,.75);
 m.userData.ownMaterial=true;
 return m;
}

export function themedScenery(group,key,seed,len,point){
 if(!['ice','lava','neon','citygp','desertgp','mountaingp','marinagp'].includes(key))return;
 const rng=randomStream(seed,'scenery-gp:'+key);

 if(key==='neon'||key==='citygp'||key==='marinagp'){
  for(const side of [-1,1]){
   const color=key==='marinagp'?(side<0?0x4fdcff:0xffd05a):side<0?0x21f5ff:0xf12ebe;
   const line=[],glow=[],alpha=[];
   for(let s=-8;s<len+22;s+=2){
    const l=side*width(s,key,seed);
    line.push(point(s,l,1.64));
    if(s+2>len+22)continue;
    for(const [u,a] of [[s,1],[s,0],[s+2,1],[s+2,1],[s,0],[s+2,0]]){
     const p=point(u,side*(width(u,key,seed)-(a?.04:1.55)),.045);
     glow.push(p.x,p.y,p.z);alpha.push(a*.42);
    }
   }
   const rail=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(line),Math.ceil(len/1.6),.102,6,false),new T.MeshBasicMaterial({color,toneMapped:false}));
   rail.userData.ownMaterial=true;group.add(rail);
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(glow,3));geo.setAttribute('intensity',new T.Float32BufferAttribute(alpha,1));
   const halo=new T.Mesh(geo,new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,uniforms:{tint:{value:new T.Color(color)}},
    vertexShader:'attribute float intensity;varying float a;void main(){a=intensity;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying float a;uniform vec3 tint;void main(){gl_FragColor=vec4(tint,a*a*2.8);}' }));
   halo.userData.ownMaterial=true;group.add(halo);
  }
 }

 if(key==='citygp'){
  const buildingMat=makeMaterial('city-building',{color:0x273145,roughness:.54,metalness:.25},'metal');
  const windowMat=new T.MeshBasicMaterial({color:0x8eeaff,toneMapped:false});
  const dummy=new T.Object3D();
  const buildings=new T.InstancedMesh(new T.BoxGeometry(1,1,1),buildingMat,90);
  const windows=new T.InstancedMesh(new T.BoxGeometry(1,1,.05),windowMat,180);
  for(let i=0;i<90;i++){
   const s=rng()*len,side=rng()<.5?-1:1,w=width(s,key,seed),h=8+rng()*28;
   dummy.position.copy(point(s,side*(w+7+rng()*22),h*.5-2.2));
   dummy.scale.set(3+rng()*5,h,3+rng()*7);
   dummy.rotation.y=rng()*.18*side;
   dummy.updateMatrix();buildings.setMatrixAt(i,dummy.matrix);
   if(i<180){
    dummy.position.y+=h*.12;
    dummy.scale.set(2.3+rng()*3,.08+Math.floor(rng()*8)*.18,.06);
    dummy.updateMatrix();windows.setMatrixAt(i,dummy.matrix);
   }
  }
  buildings.castShadow=buildings.receiveShadow=true;windows.userData.ownMaterial=true;
  group.add(buildings,windows);
  const gantryMat=new T.MeshStandardMaterial({color:0x101820,metalness:.6,roughness:.35,emissive:0x0a2530,emissiveIntensity:.3});
  for(let s=38;s<len;s+=82){
   const f=frame(s,key),yaw=Math.atan2(-f.tx,-f.tz),w=width(s,key,seed);
   const gantry=new T.Group();gantry.position.copy(point(s,0,0));gantry.rotation.y=yaw;
   for(const side of [-1,1]){
    const pole=new T.Mesh(new T.BoxGeometry(.22,5.5,.22),gantryMat);pole.position.set(side*(w+.7),2.75,0);gantry.add(pole);
   }
   const top=new T.Mesh(new T.BoxGeometry(2*w+1.6,.32,.35),gantryMat);top.position.y=5.45;gantry.add(top);
   group.add(gantry);
  }
  return;
 }

 if(key==='marinagp'){
  const water=new T.Mesh(new T.PlaneGeometry(600,260,1,1),new T.MeshStandardMaterial({color:0x0b5d84,metalness:.2,roughness:.18,transparent:true,opacity:.72}));
  water.rotation.x=-Math.PI/2;water.position.set(70,-72,-120);water.userData.ownMaterial=true;group.add(water);
  const hullMat=makeMaterial('yacht-hull',{color:0xf5f2e8,roughness:.38,metalness:.08},'concrete');
  const sailMat=new T.MeshStandardMaterial({color:0xffffff,roughness:.55,side:T.DoubleSide});
  for(let i=0;i<36;i++){
   const s=rng()*len,side=rng()<.5?-1:1,w=width(s,key,seed),base=point(s,side*(w+9+rng()*17),-2.1);
   const yacht=new T.Group();yacht.position.copy(base);yacht.rotation.y=rng()*Math.PI;
   const hull=new T.Mesh(new T.BoxGeometry(3.2,.45,1),hullMat);hull.position.y=.25;yacht.add(hull);
   const mast=new T.Mesh(new T.BoxGeometry(.08,2.2,.08),hullMat);mast.position.y=1.35;yacht.add(mast);
   const sail=new T.Mesh(new T.ConeGeometry(.8,1.8,3),sailMat);sail.position.set(.45,1.25,0);sail.rotation.z=.35;yacht.add(sail);
   group.add(yacht);
  }
  const towerMat=makeMaterial('marina-towers',{color:0x26364a,roughness:.5,metalness:.2},'metal');
  for(let i=0;i<34;i++){
   const s=rng()*len,side=rng()<.5?-1:1,h=7+rng()*15,w=width(s,key,seed);
   const tower=new T.Mesh(new T.BoxGeometry(3+rng()*5,h,3+rng()*5),towerMat);
   tower.position.copy(point(s,side*(w+18+rng()*22),h*.5-2.3));
   tower.castShadow=tower.receiveShadow=true;group.add(tower);
  }
  return;
 }

 if(key==='desertgp'){
  const duneMat=new T.MeshStandardMaterial({color:0xc58a4d,roughness:.98});
  const floodMat=new T.MeshStandardMaterial({color:0xffd38a,emissive:0xffb347,emissiveIntensity:.9});
  for(let i=0;i<130;i++){
   const s=rng()*len,side=rng()<.5?-1:1,w=width(s,key,seed);
   const dune=new T.Mesh(new T.SphereGeometry(1,16,8),duneMat);
   dune.position.copy(point(s,side*(w+6+rng()*35),-3.0));
   dune.scale.set(4+rng()*9,.55+rng()*1.4,2+rng()*6);
   dune.rotation.y=rng()*Math.PI;
   dune.userData.ownMaterial=true;group.add(dune);
  }
  for(let s=25;s<len;s+=42){
   for(const side of [-1,1]){
    const w=width(s,key,seed),stand=new T.Group();stand.position.copy(point(s,side*(w+4.7),.3));
    const seats=new T.Mesh(new T.BoxGeometry(7,1.3,2.6),new T.MeshStandardMaterial({color:0x604632,roughness:.8}));
    seats.rotation.y=.15*side;stand.add(seats);
    const pole=new T.Mesh(new T.BoxGeometry(.16,5,.16),floodMat);pole.position.y=2.7;stand.add(pole);
    const lamp=new T.Mesh(new T.BoxGeometry(1.4,.25,.25),floodMat);lamp.position.y=5.2;stand.add(lamp);
    group.add(stand);
   }
  }
  return;
 }

 if(key==='mountaingp'){
  const rockMat=finishMaterial(new T.MeshStandardMaterial({color:0x89929a,roughness:.96}),'stone');
  const snowMat=finishMaterial(new T.MeshStandardMaterial({color:0xf2f7fb,roughness:.8}),'snow');
  for(let i=0;i<110;i++){
   const s=rng()*len,side=rng()<.5?-1:1,w=width(s,key,seed),h=4+rng()*13;
   const cliff=new T.Mesh(new T.ConeGeometry(2+rng()*5,h,7),i%4?snowMat:rockMat);
   cliff.position.copy(point(s,side*(w+5+rng()*20),h*.35-3));
   cliff.rotation.set(rng()*.2,rng()*Math.PI,rng()*.2);
   cliff.castShadow=cliff.receiveShadow=true;group.add(cliff);
  }
  for(let s=70;s<len;s+=115){
   const arch=new T.Group();arch.position.copy(point(s,0,0));const f=frame(s,key);arch.rotation.y=Math.atan2(-f.tx,-f.tz);
   const mat=rockMat,w=width(s,key,seed)+.9;
   const left=new T.Mesh(new T.BoxGeometry(1.2,4.2,2),mat);left.position.set(-w,1.8,0);arch.add(left);
   const right=left.clone();right.position.x=w;arch.add(right);
   const top=new T.Mesh(new T.BoxGeometry(2*w+1.2,1.3,2),mat);top.position.y=4.1;arch.add(top);
   group.add(arch);
  }
  return;
 }

 const ice=key==='ice',stones=new T.DodecahedronGeometry(1,1);
 const pos=stones.attributes.position;
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),k=1+.1*Math.sin(x*11+y*7)*Math.cos(z*5);
  pos.setXYZ(i,x*k,y*k,z*k);
 }
 stones.computeVertexNormals();
 const material=finishMaterial(new T.MeshStandardMaterial({color:ice?0xafdeea:0x958784,roughness:ice?.52:.94}),ice?'glacier':'basalt');
 const banks=new T.InstancedMesh(stones,material,180),dummy=new T.Object3D();
 for(let i=0;i<180;i++){
  const s=rng()*len,side=rng()<.5?-1:1;
  dummy.position.copy(point(s,side*(width(s,key,seed)+3+rng()*10),-2.6));
  dummy.scale.set(1.6+rng()*2.9,(ice?2.5:1.4)+rng()*4,2+rng()*3.5);
  dummy.rotation.set(rng()*.5,rng()*6,rng()*.42);dummy.updateMatrix();banks.setMatrixAt(i,dummy.matrix);
 }
 banks.userData.ownMaterial=true;banks.receiveShadow=true;group.add(banks);
}

export function buildPodium(){
 const podium=new T.Group();
 const brushed=finishMaterial(new T.MeshStandardMaterial({color:0x586776,metalness:.65,roughness:.48}),'metal');
 const places=[{x:0,h:1.4,color:0xffce68},{x:-1.3,h:.96,color:0xb8d8e6},{x:1.3,h:.65,color:0xd49776}];
 const plate=new T.CylinderGeometry(.70,.77,1,48);
 for(const [i,p] of places.entries()){
  const body=new T.Mesh(plate,brushed);body.scale.y=p.h;body.position.set(p.x,p.h/2,0);body.castShadow=true;body.receiveShadow=true;podium.add(body);
  const lip=new T.Mesh(new T.CylinderGeometry(.72,.72,.07,48),new T.MeshStandardMaterial({color:p.color,metalness:.62,roughness:.26,emissive:p.color,emissiveIntensity:.23}));
  lip.position.set(p.x,p.h-.04,0);podium.add(lip);
  const c=document.createElement('canvas');c.width=c.height=128;
  const ctx=c.getContext('2d');ctx.fillStyle='#'+p.color.toString(16);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 92px Arial';ctx.fillText(String(i+1),64,64);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const numeral=new T.Mesh(new T.PlaneGeometry(.53,.53),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
  numeral.position.set(p.x,p.h*.51,.75);podium.add(numeral);
 }
 const floor=new T.Mesh(new T.CylinderGeometry(13,13,.2,64),new T.MeshStandardMaterial({color:0x192a3a,metalness:.45,roughness:.42}));
 floor.position.y=-.12;floor.receiveShadow=true;podium.add(floor);podium.visible=false;
 return {podium,places};
}
`;
write('public/scenery.js', scenery);

replace(
  'public/app.js',
  `({nature:'grass',highway:'grass',neon:'metal',ice:'snow',lava:'stone'})[key]`,
  `({nature:'grass',highway:'grass',neon:'metal',ice:'snow',lava:'stone',citygp:'asphalt',desertgp:'stone',mountaingp:'grass',marinagp:'concrete'})[key]`
);

replace(
  'public/app.js',
  `({nature:.003,ice:.006,lava:.006,neon:.0014})[key]??.006`,
  `({nature:.003,ice:.006,lava:.006,neon:.0014,citygp:.0022,desertgp:.0048,mountaingp:.0052,marinagp:.0028})[key]??.006`
);

replace(
  'public/app.js',
  `({ice:0xe6f6ff,neon:0xc1d4ff,lava:0xffbc8c})[key]??0xffeccb`,
  `({ice:0xe6f6ff,neon:0xc1d4ff,lava:0xffbc8c,citygp:0xb7d7ff,desertgp:0xffb86f,mountaingp:0xdff5ff,marinagp:0x9fdfff})[key]??0xffeccb`
);

replace(
  'public/app.js',
  `({nature:.95,ice:.58,lava:1,neon:.83})[key]??.5`,
  `({nature:.95,ice:.58,lava:1,neon:.83,citygp:.42,desertgp:.64,mountaingp:.56,marinagp:.38})[key]??.5`
);

replace(
  'public/app.js',
  `key==='neon'?.57:key==='ice'?.10:.08`,
  `key==='neon'?.57:key==='citygp'?.35:key==='marinagp'?.32:key==='ice'?.10:.08`
);

replace(
  'public/index.html',
  `<option value="neon">Neon Arena</option><option value="nature">Doğa Yarışı</option><option value="ice">Buz Vadisi</option><option value="lava">Lav Fabrikası</option><option value="highway">Otoban</option>`,
  `<option value="neon">Neon Arena</option><option value="nature">Doğa Yarışı</option><option value="ice">Buz Vadisi</option><option value="lava">Lav Fabrikası</option><option value="highway">Otoban</option><option value="citygp">Gece Şehir GP</option><option value="desertgp">Çöl Işıkları GP</option><option value="mountaingp">Dağ Zirvesi GP</option><option value="marinagp">Sahil Marina GP</option>`
);

replace(
  'public/index.html',
  `<b>!neon · !doga · !buz · !lav · !otoban</b> → sonraki parkuru seç.`,
  `<b>!neon · !doga · !buz · !lav · !otoban · !sehir · !colgp · !zirve · !marina</b> → sonraki parkuru seç.`
);

replace(
  'package.json',
  `"version": "0.6.0"`,
  `"version": "0.6.1-gp"`
);

const readme = read('README.md');
if (!readme.includes('## GP arenaları')) {
  write('README.md', readme + `

## GP arenaları

0.6.1-gp sürümü dört yeni Formula Grand Prix esintili özgün parkur ekler. Gerçek Formula 1 markası, logosu, sponsor adı veya birebir gerçek pist kopyası kullanılmaz.

- **Gece Şehir GP**: neon gökdelenler, pit yolu şikanı, gece asfaltı ve projektörlü şehir bariyerleri. Komut: \`!sehir\`
- **Çöl Işıkları GP**: kum tepeleri, gün batımı, ışıklı tribünler ve uzun hızlı düzlükler. Komut: \`!colgp\`
- **Dağ Zirvesi GP**: kayalık çevre, tünel kemerleri, köprü hissi ve sert yükseklik değişimi. Komut: \`!zirve\`
- **Sahil Marina GP**: marina suyu, yatlar, kuleler, liman şikanı ve gece ışıkları. Komut: \`!marina\`

Bilyelerin fizik değerleri değişmez. Tüm bilyelerde aynı yarıçap, kütle ve temas parametreleri korunur; yeni parkurlar yalnızca pist geometrisi, engel dağılımı, malzeme ve çevre dekorlarını değiştirir.
`);
}

console.log('\\nBitti. Şimdi npm test çalıştır, sonra ZIP/RAR paketini oluştur.');
