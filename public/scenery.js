import * as T from '/vendor/three.module.js';
import {frame,width,randomStream} from '/shared/track.mjs';
import {finishMaterial,materialMap} from './materials.js';

let orbit;
export function skyFor(key){
 if(key!=='neon')return null;
 if(!orbit){
  orbit=materialMap('orbit');
  orbit.mapping=T.EquirectangularReflectionMapping;
 }
 return orbit;
}
export function themedScenery(group,key,seed,len,point){
 if(!['ice','lava','neon'].includes(key))return;
 const rng=randomStream(seed,'scenery-5:'+key);
 if(key==='neon'){
  for(const side of [-1,1]){
   const color=side<0?0x21f5ff:0xf12ebe;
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
