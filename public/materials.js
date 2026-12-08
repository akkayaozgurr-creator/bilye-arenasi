import * as THREE from '/vendor/three.module.js';
import { randomStream } from '/shared/track.mjs';

const textures=new Map(),loader=new THREE.TextureLoader();
const aliases={housegp:'wood',museumgp:'stone',airportgp:'asphalt',metrogp:'concrete',factorygp:'metal',gardengp:'stone',aquariumgp:'concrete',stadiumgp:'asphalt',canyongp:'sand',hotelgp:'stone',forestgp:'asphalt',glaciergp:'glacier',volcanogp:'basalt',highwaygp:'asphalt',lunargp:'regolith',dockgp:'concrete',neon:'deck',ice:'glacier',lava:'basalt',highway:'asphalt',desert:'sand',moon:'regolith',port:'concrete',citygp:'asphalt',desertgp:'asphalt',mountaingp:'asphalt',marinagp:'concrete'};
export function materialMap(key,channel='color'){
 const slug=aliases[key]||key, id=slug+'-'+channel;
 if(!textures.has(id)){
  const map=loader.load('/textures/'+id+'.webp');if(channel==='color')map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=16;textures.set(id,map);
 }
 return textures.get(id);
}
export function finishMaterial(m,key,scale=1){
 m.map=materialMap(key);m.normalMap=materialMap(key,'normal');m.roughnessMap=materialMap(key,'rough');
 m.normalScale.setScalar(scale);m.needsUpdate=true;return m;
}
export function landscape(group,key,seed,length,point){
 if(['neon','citygp','marinagp'].includes(key))return;
 const rng=randomStream(seed,'scenery:'+key), nature=key==='nature';
 const terrain=new THREE.PlaneGeometry(500,500,70,70);
 terrain.rotateX(-Math.PI/2);
 const coords=terrain.attributes.position,uv=terrain.attributes.uv;
 for(let i=0;i<coords.count;i++){
   const x=coords.getX(i),z=coords.getZ(i);
   const amplitude=key==='desertgp'?5.8:key==='mountaingp'?4.5:2.8;
   coords.setY(i,amplitude*Math.sin(x*.06+z*.023)+2*Math.cos(z*.08)+rng()*.6);
   uv.setXY(i,x/6,z/6);
 }
 terrain.computeVertexNormals();
 const ground=new THREE.Mesh(terrain,new THREE.MeshStandardMaterial({map:materialMap(key==='desertgp'?'sand':nature||key==='mountaingp'?'grass':key),roughness:.96}));
 ground.position.set(45,-68,-80);ground.receiveShadow=true;ground.userData.ownMaterial=true;group.add(ground);
 const ridge=new THREE.PlaneGeometry(860,250,64,16);ridge.rotateX(-Math.PI/2);
 const vertices=ridge.attributes.position;
 for(let i=0;i<vertices.count;i++){
  const x=vertices.getX(i),z=vertices.getZ(i);
  const peak=Math.exp(-Math.pow(z/70,2))*(58+32*Math.sin(x*.033)+13*Math.cos(x*.084));
  vertices.setY(i,peak+rng()*5);
 }
 ridge.computeVertexNormals();
 const pal={desertgp:[0x9e613e,0xd99e62],mountaingp:[0x68756d,0xa2b3ba],desert:[0x9c6a43,0xd9a46a],moon:[0x4a4c52,0x9a9ca3],candy:[0xf29ac4,0xffd6ea],port:[0x5d6a74,0x9aa8b2]}[key]||[nature?0x4d6458:key==='ice'?0xaebfcc:0x3b2f3a,nature?0x8a9a98:key==='ice'?0xe4eef5:0x6a5560];
 const rockLow=new THREE.Color(pal[0]),rockHigh=new THREE.Color(pal[1]),snow=new THREE.Color(0xf2f6f8),tint=new THREE.Color(),shades=[];
 for(let i=0;i<vertices.count;i++){
  const t=Math.min(1,Math.max(0,vertices.getY(i)/95)),k=Math.min(1,Math.max(0,(t-.52)/.22));
  tint.copy(rockLow).lerp(rockHigh,Math.min(1,t*1.15));if(key!=='lava')tint.lerp(snow,k*(nature||key==='mountaingp'||key==='ice'||key==='candy'?1:0));
  const n=.9+.1*Math.sin(vertices.getX(i)*.21+vertices.getZ(i)*.37);shades.push(tint.r*n,tint.g*n,tint.b*n);
 }
 ridge.setAttribute('color',new THREE.Float32BufferAttribute(shades,3));
 const mountains=new THREE.Mesh(ridge,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));
 mountains.position.set(0,12,-260);mountains.userData.ownMaterial=true;group.add(mountains);
 if(!nature&&key!=='mountaingp')return;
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
export function pineCrown(){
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
