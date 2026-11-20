import * as T from '/vendor/three.module.js';
import {frame,width,grade} from '/shared/track.mjs';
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
 for(const o of obs.bumpers){
  const {r,s,l,kind,yaw=0}=o;
  const at=h=>v(s,l,h);
  if(o.shape==='box'){
   const base=kind==='iceSlab'?ice:kind==='fin'?metal:concrete;
   add('box',base,at(o.half[1]),o.half,yaw);
   if(kind==='barrier'||kind==='fin')add('box',kind==='fin'?glow:orange,at(o.half[1]*1.65),[o.half[0]*.99,.045,o.half[2]+.008],yaw);
  }else if(o.shape==='log')add('log',wood,at(r),[r,o.halfLength,r],yaw,Math.PI/2);
  else if(!o.sides)add('rock',kind==='iceBoulder'?ice:kind==='slag'?basalt:stone,at(o.h?r*.34:.45),[r,r,r],yaw);
  else{
   const form=['cone','basalt','crystal'].includes(kind)?kind:'column';
   const m={coil:metal,stump:wood,basalt,crystal:ice,cone:orange,drum:orange}[kind];
   add(form,m,at(o.h/2),[r,o.h,r],yaw);
   if(kind==='cone'){
    add('box',rubber,at(.04),[r*.94,.04,r*.94],yaw);
    for(const t of [.39,.64])add('cone',paint,at(o.h*t),[r*(1-.88*t)+.014,.10,r*(1-.88*t)+.014],yaw);
   }
   if(kind==='coil'||kind==='drum')for(const t of [.28,.72])add('column',kind==='coil'?glow:paint,at(o.h*t),[r*(1-.14*t)+.018,.075,r*(1-.14*t)+.018],yaw);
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
