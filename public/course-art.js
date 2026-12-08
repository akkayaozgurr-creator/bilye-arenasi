import * as T from '/vendor/three.module.js';
import {frame,width,grade} from '/shared/track.mjs';
import {gpTexture} from './grand-prix.js';
import {finishMaterial} from './materials.js';

const materials=new Map(),geometry=new Map();
function mat(key,opts,maps){
 if(!materials.has(key)){
  const m=new T.MeshStandardMaterial(opts);
  if(maps)finishMaterial(m,maps,.8);
  materials.set(key,m);
 }
 return materials.get(key);
}
function geom(shape){
 if(!geometry.has(shape)){
  let g;
  switch(shape){
   case 'rock':g=new T.SphereGeometry(1,14,10);
    {const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=.94+.06*Math.sin(x*11+y*7)*Math.cos(z*8-y);p.setXYZ(i,x*n,y*n,z*n);}g.computeVertexNormals();}break;
   case 'box':g=new T.BoxGeometry(2,2,2);break;
   case 'log':g=new T.CylinderGeometry(1,1,2,18);break;
   case 'cone':g=new T.CylinderGeometry(.12,1,1,18);break;
   case 'crystal':g=new T.CylinderGeometry(.09,1,1,5);break;
   case 'basalt':g=new T.CylinderGeometry(.86,1,1,6);break;
   default:g=new T.CylinderGeometry(.86,1,1,18);
  }
  geometry.set(shape,g);
 }
 return geometry.get(shape);
}
export function courseArt(group,key,seed,obs,len,v){
 const batches=new Map(),obj=new T.Object3D();
 const add=(shape,m,pos,scale,yaw=0,roll=0,pitch=0)=>{
  const id=shape+m.uuid;if(!batches.has(id))batches.set(id,{g:geom(shape),m,matrices:[]});
  obj.position.copy(pos);obj.rotation.set(pitch,yaw,roll,'YXZ');obj.scale.set(...scale);obj.updateMatrix();batches.get(id).matrices.push(obj.matrix.clone());
 };
 const wood=mat('wood',{color:0xf6d9af},'wood'),stone=mat('stone',{color:0xb6ada3},'stone'),metal=mat('metal',{color:0x879bb4,metalness:.54},'metal');
 const glow=mat('glow',{color:0x76fff1,emissive:0x2ae1c7,emissiveIntensity:1.35});
 const ice=mat('ice',{color:0x96dcf4,roughness:.29,metalness:.12},'glacier'),basalt=mat('basalt',{color:0xb4a3a0},'basalt');
 const orange=mat('orange',{color:0xff6314,roughness:.48}),paint=mat('paint',{color:0xf3efe3,roughness:.62});
 const concrete=mat('concrete',{color:0xc8c6ba},'concrete'),rubber=mat('rubber',{color:0x222428,roughness:.89});
 const warm=mat('warm',{color:0xffbe41,emissive:0xff8a12,emissiveIntensity:.28});
 const steelDark=mat('steelDark',{color:0x313842,roughness:.56,metalness:.72},'metal'),steelLite=mat('steelLite',{color:0xaab6c1,roughness:.42,metalness:.76},'metal');
 const signalRed=mat('signalRed',{color:0xff5b49,emissive:0xff3d2f,emissiveIntensity:.55}),signalAmber=mat('signalAmber',{color:0xffcc4a,emissive:0xffa100,emissiveIntensity:.42}),signalBlue=mat('signalBlue',{color:0x68bfff,emissive:0x2088ff,emissiveIntensity:.4});
 // Yeni parkurlar: çöl, şeker, ay ve liman engelleri.
 const cactus=mat('cactus',{color:0x4f8a3a,roughness:.82}),sandstone=mat('sandstone',{color:0xe3b983,roughness:.95},'sand');
 const gums=[0xff5fa8,0x6fe3b5,0xffa33a].map((c,i)=>mat('gum'+i,{color:c,roughness:.22}));
 const lolli=mat('lolli',{color:0xffffff,roughness:.3},'candy'),wafer=mat('wafer',{color:0xe0a85a,roughness:.55}),icing=mat('icing',{color:0xff6fb0,roughness:.28});
 const moonrock=mat('moonrock',{color:0x9a9ba0,roughness:.97},'regolith'),spire=mat('spire',{color:0xc9ced6,metalness:.4,roughness:.5});

 const containers=[0xc4452d,0x2f6fa8,0xdba62a].map((c,i)=>mat('cont'+i,{color:c,roughness:.55,metalness:.35})),contDark=mat('contdark',{color:0x30343a,roughness:.7});
 const stripe=(pos,size,yaw=0,roll=0,pitch=0,skin=paint)=>add('box',skin,pos,size,yaw,roll,pitch);
 const framedPanel=(center,half,yaw,glowMat=signalAmber)=>{
  add('box',steelDark,center.clone(),[half[0]+.06,half[1]+.07,half[2]+.06],yaw);
  add('box',steelLite,center.clone(),[half[0]+.015,half[1]+.01,half[2]+.02],yaw);
  for(const side of [-1,1]){
   const p1=center.clone();p1.x+=Math.cos(yaw)*side*(half[0]+.04);p1.z-=Math.sin(yaw)*side*(half[0]+.04);add('box',steelDark,p1,[.05,half[1]*1.05,half[2]+.08],yaw);
  }
  return add('box',glowMat,center.clone(),[half[0]*.68,Math.max(.06,half[1]*.72),half[2]+.025],yaw);
 };
 const arrowsOnPanel=(center,yaw,count=3,tint=paint,scale=.08,span=.28,depth=.028)=>{
  for(let i=0;i<count;i++){
   const shift=(i-(count-1)/2)*span,base=center.clone();base.x+=Math.cos(yaw)*shift;base.z-=Math.sin(yaw)*shift;
   stripe(base,[scale,.21,depth],yaw);
   for(const sign of [-1,1]){const tip=base.clone();tip.x+=Math.sin(yaw)*sign*.08;tip.z+=Math.cos(yaw)*sign*.08;tip.y+=.09;stripe(tip,[scale*.92,.14,depth],yaw,sign*.72,0,tint);} 
  }
 };
 for(const o of obs.bumpers){
  const {r,s,l,kind,yaw=0}=o;
  const at=h=>v(s,l,h);
  if(o.shape==='box'){
   const base=kind==='iceSlab'?ice:kind==='fin'?metal:kind==='wafer'?wafer:kind==='container'?containers[(o.tint||0)%3]:concrete;
   const center=at(o.half[1]);
   add('box',base,center,o.half,yaw);
   const framed=kind==='barrier'||kind==='fin'||kind==='container'||o.gate;
   if(framed){
     framedPanel(center,o.half,yaw,kind==='barrier'?signalRed:kind==='fin'?signalBlue:signalAmber);
     const face=center.clone();face.y+=Math.max(.02,o.half[1]*.03);
     arrowsOnPanel(face,yaw,kind==='container'?2:3,paint,Math.min(.12,o.half[0]*.16),Math.min(.34,o.half[0]*.42),o.half[2]+.03);
   }
   for(const side of [-1,1]){
     const p=center.clone();p.x+=Math.sin(yaw)*side*(o.half[2]+.045);p.z+=Math.cos(yaw)*side*(o.half[2]+.045);add('box',steelDark,p,[o.half[0]*.96,o.half[1]*.88,.03],yaw);
   }
   if(kind==='barrier'){
     for(const side of [-1,1]){const p=at(.075);p.x+=Math.cos(yaw)*side*o.half[0]*.78;p.z-=Math.sin(yaw)*side*o.half[0]*.78;add('box',rubber,p,[.16,.075,o.half[2]*1.25],yaw);}
     for(const side of [-1,1])for(let i=-1;i<=1;i++){const p=at(o.half[1]*1.08);p.x+=Math.cos(yaw)*i*o.half[0]*.55+Math.sin(yaw)*side*(o.half[2]+.008);p.z-=Math.sin(yaw)*i*o.half[0]*.55-Math.cos(yaw)*side*(o.half[2]+.008);add('box',paint,p,[.095,.13,.012],yaw);}
   }
   if(kind==='container'){
    for(let i=-3;i<=3;i++)for(const side of [-1,1]){const p=at(o.half[1]);p.x+=Math.cos(yaw)*i*o.half[0]/4+Math.sin(yaw)*side*(o.half[2]+.012);p.z-=Math.sin(yaw)*i*o.half[0]/4-Math.cos(yaw)*side*(o.half[2]+.012);add('box',contDark,p,[.025,o.half[1]*.83,.022],yaw);} 
    add('box',contDark,at(o.half[1]*2.02),[o.half[0]*.98,.03,o.half[2]*.98],yaw);
   }
   if(kind==='barrier'||kind==='fin')add('box',kind==='fin'?glow:orange,at(o.half[1]*1.65),[o.half[0]*.99,.045,o.half[2]+.008],yaw);
   if(kind==='wafer'){
    add('box',icing,at(o.half[1]*1.86),[o.half[0]*.99,.06,o.half[2]+.012],yaw);
    const top=at(o.half[1]*1.7);arrowsOnPanel(top,yaw,2,signalAmber,Math.min(.12,o.half[0]*.18),Math.min(.42,o.half[0]*.48),o.half[2]+.025);
   }
  }else if(o.shape==='log'){
   add('log',wood,at(r),[r,o.halfLength,r],yaw,Math.PI/2);
   add('column',steelDark,at(r),[r*.3,o.halfLength*1.06,r*.3],yaw,Math.PI/2);
   for(const side of [-1,1]){const p=at(r);p.x+=Math.cos(yaw)*side*(o.halfLength-.08);p.z-=Math.sin(yaw)*side*(o.halfLength-.08);add('column',steelLite,p,[r*.68,.08,r*.68],yaw,Math.PI/2);}
   for(let i=-2;i<=2;i++){const p=at(r*.98);p.x+=Math.cos(yaw)*i*o.halfLength/2.6;p.z-=Math.sin(yaw)*i*o.halfLength/2.6;add('box',rubber,p,[r*.12,r*.17,r*1.02],yaw);}
  }
  else if(!o.sides)add('rock',({iceBoulder:ice,slag:basalt,sandstone,moonrock,gumdrop:gums[(o.tint||0)%3]})[kind]||stone,at(o.h?r*.34:.45),[r,kind==='gumdrop'?r*.86:r,r],yaw);
  else{
   const form=({cone:'cone',basalt:'basalt',crystal:'crystal',spire:'crystal',pillar:'basalt'})[kind]||'column';
   const m={coil:metal,stump:wood,basalt,crystal:ice,cone:orange,drum:orange,cactus,pillar:sandstone,lolli,spire}[kind];
   let skin=m;
   if(key.endsWith('gp')&&(kind==='cone'||kind==='drum')){
    skin=mat('gp-'+kind,{color:0xffffff,roughness:.42,metalness:.13});skin.map=gpTexture(kind);
   }
   add(form,skin,at(o.h/2),[r,o.h,r],yaw);
   add('column',steelDark,at(.08),[r*.92,.08,r*.92],yaw);
   add('column',steelLite,at(o.h+.05),[Math.max(.12,r*.72),.05,Math.max(.12,r*.72)],yaw);
   if(kind==='cone'){
    add('box',rubber,at(.04),[r*.94,.04,r*.94],yaw);
    if(!key.endsWith('gp'))for(const t of [.39,.64])add('cone',paint,at(o.h*t),[r*(1-.88*t)+.014,.10,r*(1-.88*t)+.014],yaw);
   }
   if(key.endsWith('gp')&&kind==='drum'){for(const t of [.12,.42,.78,.96])add('column',metal,at(o.h*t),[r*(1-.14*t)+.014,.042,r*(1-.14*t)+.014],yaw);}
   if(kind==='coil'||(kind==='drum'&&!key.endsWith('gp')))for(const t of [.28,.72])add('column',kind==='coil'?glow:paint,at(o.h*t),[r*(1-.14*t)+.018,.075,r*(1-.14*t)+.018],yaw);
   if(kind==='cactus')add('rock',cactus,at(o.h),[r*.62,r*.62,r*.62],yaw);
   if(kind==='lolli')add('rock',gums[(o.tint||0)%3],at(o.h),[r*.95,r*.3,r*.95],yaw);
  }
 }
 if(key==='highway'){
  const yellow=mat('yellow',{color:0xf1ba48}),steel=mat('guard',{color:0xb7bec0,metalness:.76,roughness:.41});
  const sign=mat('sign',{color:0x236a4a}),dark=mat('signback',{color:0x53676b});
  for(let s=-5;s<len+16;s+=2.5){
   const f=frame(s,key),yaw=Math.atan2(-f.tx,-f.tz),w=width(s,key,seed);
   for(const side of [-1,1]){
    const p=v(s,side*(w-.31),.035);
    add('box',side<0?yellow:paint,p,[.065,.014,1.28],yaw,0,-Math.atan(grade(key,seed)));
    if(Math.round((s+5)/2.5)%3===0)add('box',paint,v(s,w*.333*side,.04),[.075,.016,1.37],yaw,0,-Math.atan(grade(key,seed)));
    for(const h of [.70,1.15])add('box',steel,v(s,side*(w+.06),h),[.12,.10,1.30],yaw,0,-Math.atan(grade(key,seed)));
    if(Math.round((s+5)/2.5)%2===0)add('box',dark,v(s,side*(w+.24),.60),[.12,.60,.13],yaw);
   }
  }
  for(let s=48;s<len;s+=97){
   const f=frame(s,key),yaw=Math.atan2(-f.tx,-f.tz),w=width(s,key,seed);
   for(const side of [-1,1])add('box',steel,v(s,side*(w+.52),3.05),[.13,3.05,.17],yaw);
   add('box',steel,v(s,0,5.95),[w+.6,.15,.14],yaw);
   add('box',sign,v(s,0,5.43),[2.55,.62,.12],yaw);
   // Route arrows on both sides of the overhead motorway sign.
   for(const side of [-1,1])for(const l of [-1.45,0,1.45]){
    const p=v(s,l,5.45);p.addScaledVector(new T.Vector3(f.tx,0,f.tz),side*.14);
    add('box',paint,p,[.06,.28,.028],yaw);
    for(const t of [-1,1]){const tip=p.clone();tip.x+=f.nx*t*.11;tip.z+=f.nz*t*.11;tip.y+=.14;add('box',paint,tip,[.055,.18,.03],yaw,t*.70);}
   }
  }
 }
 for(const {g,m,matrices} of batches.values()){
  const mesh=new T.InstancedMesh(g,m,matrices.length);mesh.userData.sharedGeometry=true;
  matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
 }
}
