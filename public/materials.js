import * as THREE from '/vendor/three.module.js';
import { randomStream } from '/shared/track.mjs';

// Wrapping noise at three scales, shared by the albedo and the surface relief.
function noiseLayer(size, rng) {
  const samples=Float32Array.from({length:size*size},()=>rng());
  return (u,v)=>{
    const x=u*size,y=v*size,ix=Math.floor(x),iy=Math.floor(y);
    const sample=(dx,dy)=>samples[((iy+dy)%size)*size+(ix+dx)%size];
    const smooth=t=>t*t*(3-2*t);
    const fx=smooth(x-ix),fy=smooth(y-iy);
    return (sample(0,0)*(1-fx)+sample(1,0)*fx)*(1-fy)+(sample(0,1)*(1-fx)+sample(1,1)*fx)*fy;
  };
}

const recipes={
 neon:[55,64,78], nature:[157,125,87], ice:[151,194,204], lava:[73,62,60], grass:[78,101,54], stone:[127,124,109]
};
const textures=new Map();
export function materialMap(key){
 if(textures.has(key))return textures.get(key);
 const n=256, canvas=document.createElement('canvas');canvas.width=canvas.height=n;
 const ctx=canvas.getContext('2d'), image=ctx.createImageData(n,n), rng=randomStream(124,key);
 const coarse=noiseLayer(5,rng),grain=noiseLayer(40,rng), base=recipes[key];
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const u=x/n,v=y/n,swirl=coarse(u,v),detail=grain(u,v);
   let light=(swirl-.5)*38+(detail-.5)*30+(rng()-.5)*32;
   if(key==='neon'&&(x<2||y<2))light-=24;
   if(key==='ice')light+=38*Math.max(0,1-50*Math.abs(swirl+.12*detail-.52));
   if(key==='lava')light-=35*Math.max(0,1-22*Math.abs(swirl+.1*detail-.55));
   const index=(y*n+x)*4;
   for(let c=0;c<3;c++)image.data[index+c]=base[c]+light;
   image.data[index+3]=255;
 }
 ctx.putImageData(image,0,0);
 const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
 map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=4;
 textures.set(key,map);return map;
}

export function landscape(group,key,seed,length,point){
 const rng=randomStream(seed,'scenery:'+key), nature=key==='nature';
 const terrain=new THREE.PlaneGeometry(500,500,70,70);
 terrain.rotateX(-Math.PI/2);
 const coords=terrain.attributes.position,uv=terrain.attributes.uv;
 for(let i=0;i<coords.count;i++){
   const x=coords.getX(i),z=coords.getZ(i);
   coords.setY(i,2.8*Math.sin(x*.06+z*.023)+2*Math.cos(z*.08)+rng()*.6);
   uv.setXY(i,x/6,z/6);
 }
 terrain.computeVertexNormals();
 const ground=new THREE.Mesh(terrain,new THREE.MeshStandardMaterial({map:materialMap(nature?'grass':key),roughness:.96}));
 ground.position.set(45,4,-80);ground.receiveShadow=true;ground.userData.ownMaterial=true;group.add(ground);
 const ridge=new THREE.PlaneGeometry(860,250,64,16);ridge.rotateX(-Math.PI/2);
 const vertices=ridge.attributes.position;
 for(let i=0;i<vertices.count;i++){
  const x=vertices.getX(i),z=vertices.getZ(i);
  const peak=Math.exp(-Math.pow(z/70,2))*(58+32*Math.sin(x*.033)+13*Math.cos(x*.084));
  vertices.setY(i,peak+rng()*5);
 }
 ridge.computeVertexNormals();
 const mountains=new THREE.Mesh(ridge,new THREE.MeshStandardMaterial({color:nature?0x566f65:key==='ice'?0xc6d5df:0x493c48,roughness:1}));
 mountains.position.set(0,12,-260);mountains.userData.ownMaterial=true;group.add(mountains);
 if(!nature)return;
 // Each pine has three uneven whorls and a shaded trunk. Instances share draw calls.
 const count=190,trunks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.13,.27,1,8),new THREE.MeshStandardMaterial({color:0x61432c}),count);
 const needles=new THREE.InstancedMesh(new THREE.ConeGeometry(1,1,15,3),new THREE.MeshStandardMaterial({roughness:.95}),count*3);
 for(const m of [trunks,needles]){m.userData.ownMaterial=true;m.castShadow=true;m.receiveShadow=true;group.add(m);}
 const dummy=new THREE.Object3D(),shade=new THREE.Color();
 for(let i=0;i<count;i++){
   const s=rng()*length,d=(rng()<.5?-1:1)*(7+rng()*8),p=point(s,d,-3.5);
   const h=3+rng()*4;
   dummy.rotation.y=rng()*6;dummy.position.copy(p);dummy.position.y+=h*.3;dummy.scale.set(1,h*.6,1);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix);
   for(let layer=0;layer<3;layer++){
    dummy.position.copy(p);dummy.position.y+=h*(.38+.20*layer);
    dummy.scale.setScalar(h*(.23-.045*layer));dummy.scale.y=h*(.48-.055*layer);
    dummy.updateMatrix();needles.setMatrixAt(i*3+layer,dummy.matrix);
    shade.setHSL(.32+rng()*.04,.30+rng()*.12,.17+layer*.036+rng()*.045,THREE.SRGBColorSpace);needles.setColorAt(i*3+layer,shade);
   }
 }
}
