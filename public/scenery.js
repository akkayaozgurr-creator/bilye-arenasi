import * as T from '/vendor/three.module.js';
import {frame,width,randomStream} from '/shared/track.mjs';
import {finishMaterial,materialMap} from './materials.js';

let orbit;
export function skyFor(key){
 if(key!=='neon'&&key!=='moon')return null;
 if(!orbit){
  orbit=materialMap('orbit');
  orbit.mapping=T.EquirectangularReflectionMapping;
 }
 return orbit;
}
export function themedScenery(group,key,seed,len,point){
 if(!['ice','lava','neon','desert','moon','candy','port'].includes(key))return;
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
 if(key==='port'||key==='candy'){
  // Liman: renkli konteyner yığınları; Şeker Diyarı: dev renkli şekerler. Zemin şeridinin üstünde dururlar.
  const port=key==='port',count=port?120:110;
  const geo=port?new T.BoxGeometry(2.4,2.6,6):new T.SphereGeometry(1,16,12);
  const material=port?finishMaterial(new T.MeshStandardMaterial({color:0xffffff,roughness:.62,metalness:.32}),'metal'):new T.MeshStandardMaterial({color:0xffffff,roughness:.24});
  const palette=port?[0xc4452d,0x2f6fa8,0xdba62a,0x3b8a5a,0x8f949b]:[0xff6fae,0x72e6bb,0xffb04a,0xa88bff,0x6fb6ff,0xfff07a];
  const mesh=new T.InstancedMesh(geo,material,count),dummy=new T.Object3D(),color=new T.Color();
  for(let i=0;i<count;i++){
   const s=rng()*len,side=rng()<.5?-1:1,f=frame(s,key),off=width(s,key,seed)+2.6+rng()*6.4;
   if(port){
    dummy.position.copy(point(s,side*off,-1.2+(rng()<.35?2.62:0)));
    dummy.rotation.set(0,Math.atan2(-f.tx,-f.tz)+(rng()-.5)*.14,0);dummy.scale.set(1,1,1);
   }else{
    const rad=1.1+rng()*1.9;
    dummy.position.copy(point(s,side*off,-2.5+rad*.7));
    dummy.rotation.set(0,rng()*6.28,0);dummy.scale.set(rad,rad*.82,rad);
   }
   dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
   mesh.setColorAt(i,color.setHex(palette[Math.floor(rng()*palette.length)]));
  }
  mesh.userData.ownMaterial=true;mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
  return;
 }
 const ice=key==='ice',stones=new T.DodecahedronGeometry(1,1);
 const pos=stones.attributes.position;
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),k=1+.1*Math.sin(x*11+y*7)*Math.cos(z*5);
  pos.setXYZ(i,x*k,y*k,z*k);
 }
 stones.computeVertexNormals();
 const look=({ice:[0xafdeea,.52,'glacier'],desert:[0xe2b27a,.95,'sand'],moon:[0x9d9ea4,.97,'regolith']})[key]||[0x958784,.94,'basalt'];
 const material=finishMaterial(new T.MeshStandardMaterial({color:look[0],roughness:look[1]}),look[2]);
 const banks=new T.InstancedMesh(stones,material,180),dummy=new T.Object3D();
 for(let i=0;i<180;i++){
  const s=rng()*len,side=rng()<.5?-1:1;
  dummy.position.copy(point(s,side*(width(s,key,seed)+3+rng()*10),-2.6));
  dummy.scale.set(1.6+rng()*2.9,(({ice:2.5,desert:3.4,moon:1.1})[key]??1.4)+rng()*4,2+rng()*3.5);
  dummy.rotation.set(rng()*.5,rng()*6,rng()*.42);dummy.updateMatrix();banks.setMatrixAt(i,dummy.matrix);
 }
 banks.userData.ownMaterial=true;banks.receiveShadow=true;group.add(banks);
}

export function buildPodium(){
 const podium=new T.Group();
 const ink=new T.MeshStandardMaterial({color:0x101522,metalness:.65,roughness:.27});
 const steel=new T.MeshStandardMaterial({color:0x293449,metalness:.75,roughness:.24});
 const gold=new T.MeshStandardMaterial({color:0xe6b64e,metalness:.8,roughness:.22});
 const light=new T.MeshBasicMaterial({color:0xffcf6d,toneMapped:false});
 const red=new T.MeshBasicMaterial({color:0xff3345,toneMapped:false});
 const cyan=new T.MeshBasicMaterial({color:0x62dfff,toneMapped:false});
 const places=[{x:0,h:1.55,color:0xffc64a},{x:-1.67,h:1.04,color:0xc2d6ee},{x:1.67,h:.76,color:0xc1804d}];
 const add=(g,m,x,y,z)=>{const a=new T.Mesh(g,m);a.position.set(x,y,z);a.castShadow=true;a.receiveShadow=true;podium.add(a);return a;};
 const box=(w,h,d,m,x,y,z)=>add(new T.BoxGeometry(w,h,d),m,x,y,z);
 add(new T.CylinderGeometry(5.8,5.95,.28,96),ink,0,-.17,0);
 add(new T.CylinderGeometry(4.5,4.7,.18,96),steel,0,-.06,0);
 for(const r of [4.5,5.75]){const ring=add(new T.TorusGeometry(r,.037,8,96),light,0,.03,0);ring.rotation.x=Math.PI/2;}
 const text=(str,w,h,x,y,z,color='#fff0c7',bg=null)=>{
  const c=document.createElement('canvas');c.height=256;c.width=Math.ceil(256*w/h);const ctx=c.getContext('2d');if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);}ctx.fillStyle=color;ctx.font='900 206px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(str,c.width/2,132,c.width*.94);const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const face=add(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false, toneMapped:false}),x,y,z);face.userData.caption=str;face.userData.captionColor=color;face.userData.captionAspect=w/h;return face;
 };
 for(const [i,p] of places.entries()){
  const medal=new T.MeshStandardMaterial({color:p.color,metalness:.78,roughness:.23});
  box(1.48,p.h,1.58,ink,p.x,p.h/2,0);box(1.56,.075,1.65,medal,p.x,p.h-.025,0);
  box(1.42,.035,1.60,light,p.x,.09,0);box(.055,p.h*.8,.045,medal,p.x-.69,p.h/2,.804);box(.055,p.h*.8,.045,medal,p.x+.69,p.h/2,.804);
  text(String(i+1),.90,.69,p.x,p.h*.53,.805,'#'+p.color.toString(16));
 }
 // Curved stage wall and winner title; no unrelated course panorama on results.
 box(8.7,5.1,.24,ink,0,2.4,-2.8);box(7.6,3.8,.10,steel,0,2.55,-2.63);box(7.36,3.56,.08,ink,0,2.55,-2.55);
 box(7.4,.035,.07,light,0,4.28,-2.47);box(7.4,.035,.07,light,0,.83,-2.47);
 for(const side of [-1,1]){
  for(let j=0;j<4;j++){const rail=box(.055,3.9,.08,j%2?red:cyan,side*(3.92+j*.14),2.5,-2.45);rail.rotation.z=side*.09;}
  box(.24,4.8,.25,steel,side*4.5,2.35,-2.4);
  for(let j=0;j<4;j++){const lamp=add(new T.CylinderGeometry(.13,.16,.18,16),steel,side*(2.5+j*.35),4.75,-2.25);lamp.rotation.x=Math.PI/2;add(new T.SphereGeometry(.10,12,8),light,side*(2.5+j*.35),4.75,-2.12);}
 }
 text('YARIŞ ARENASI',5.9,.53,0,3.94,-2.44,'#ffffff');text('ŞAMPİYON!',6.2,.98,0,3.1,-2.43,'#ffcc6e');
 text('ZAFER PODYUMU',4.4,.43,0,2.32,-2.42,'#e5e9f3');
 // Billboard above the podium for celebration and brand visibility.
 box(4.75,.18,.30,steel,0,5.78,-2.58);
 box(.18,1.05,.18,steel,-2.06,5.22,-2.58);
 box(.18,1.05,.18,steel,2.06,5.22,-2.58);
 const billboardCanvas=document.createElement('canvas'); billboardCanvas.width=1536; billboardCanvas.height=384;
 const bctx=billboardCanvas.getContext('2d');
 const grad=bctx.createLinearGradient(0,0,0,billboardCanvas.height); grad.addColorStop(0,'#121825'); grad.addColorStop(1,'#0b111a');
 bctx.fillStyle=grad; bctx.fillRect(0,0,billboardCanvas.width,billboardCanvas.height);
 bctx.strokeStyle='#e1b354'; bctx.lineWidth=12; bctx.strokeRect(10,10,billboardCanvas.width-20,billboardCanvas.height-20);
 bctx.fillStyle='#ffffff'; bctx.font='900 58px Arial'; bctx.textAlign='center'; bctx.fillText('SEN DE YARIŞÇI OLMAK İÇİN', billboardCanvas.width/2, 96);
 bctx.fillStyle='#ffd26c'; bctx.font='900 108px Arial'; bctx.fillText('bilye_yarisi', billboardCanvas.width/2, 215);
 bctx.fillStyle='#9ff7e4'; bctx.font='800 58px Arial'; bctx.fillText('HESABINI TAKİP ET', billboardCanvas.width/2, 305);
 const bbMap=new T.CanvasTexture(billboardCanvas); bbMap.colorSpace=T.SRGBColorSpace;
 const bbMat=new T.MeshBasicMaterial({map:bbMap,toneMapped:false});
 const bb=add(new T.PlaneGeometry(4.4,1.1),bbMat,0,5.78,-2.42); bb.userData.caption='billboard';
 const bbBack=add(new T.PlaneGeometry(4.4,1.1),bbMat,0,5.78,-2.74); bbBack.rotation.y=Math.PI;

 // A gold cup sits on a plinth behind the winner, with torus handles.
 const cup=new T.LatheGeometry([new T.Vector2(.03,0),new T.Vector2(.40,.04),new T.Vector2(.34,.10),new T.Vector2(.12,.15),new T.Vector2(.10,.43),new T.Vector2(.31,.53),new T.Vector2(.46,.79),new T.Vector2(.48,1),new T.Vector2(.43,1),new T.Vector2(.39,.8),new T.Vector2(.25,.57)],48);
 add(cup,gold,0,4.98,-2.5);for(const side of [-1,1]){const handle=add(new T.TorusGeometry(.23,.042,12,32),gold,side*.44,5.71,-2.5);handle.scale.y=1.3;}
 // Instanced confetti: only 3 draw calls, deterministic loop and no race physics.
 const rng=randomStream(417,'celebration'),dummy=new T.Object3D(),confetti=[];
 for(const color of [0xffc24d,0xf44354,0x55d4ff]){
  const mesh=new T.InstancedMesh(new T.BoxGeometry(.09,.17,.018),new T.MeshStandardMaterial({color,metalness:.5,roughness:.34,emissive:color,emissiveIntensity:.12}),84);mesh.frustumCulled=false;podium.add(mesh);
  const bits=Array.from({length:84},()=>({x:(rng()-.5)*8.8,z:-2.1+rng()*3.2,y:rng()*5.6,s:.65+rng()*.8,r:rng()*6.28}));confetti.push({mesh,bits});
 }
 const bursts=[];for(const [j,col] of [0xffca58,0xff5569,0x68dfff,0xffca58].entries()){
  const burst=new T.Group();burst.position.set((j%2?1:-1)*(2.1+Math.floor(j/2)*1.0),5.45+Math.floor(j/2)*.7,-2.2);const mat=new T.MeshBasicMaterial({color:col,toneMapped:false});
  for(let i=0;i<18;i++){const a=i/18*Math.PI*2,r=.58+.25*rng(),spark=new T.Mesh(new T.BoxGeometry(.035,r*.55,.035),mat);spark.position.set(Math.sin(a)*r,Math.cos(a)*r,0);spark.rotation.z=-a;burst.add(spark);const dot=new T.Mesh(new T.SphereGeometry(.035,8,6),mat);dot.position.set(Math.sin(a)*r*1.4,Math.cos(a)*r*1.4,0);burst.add(dot);}podium.add(burst);bursts.push(burst);
 }
 podium.userData.animate=t=>{bursts.forEach((g,i)=>{const a=(t*.42+i*.24)%1;g.scale.setScalar(.45+a*.75);g.visible=a<.86;});for(const {mesh,bits} of confetti){for(const [i,b] of bits.entries()){dummy.position.set(b.x+.20*Math.sin(t*1.8+b.r),(b.y-t*b.s%5.6+5.6)%5.6,b.z);dummy.rotation.set(t*2+b.r,t*1.1+b.r,t*1.6);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}mesh.instanceMatrix.needsUpdate=true;}};
 podium.userData.animate(0);podium.visible=false;return {podium,places};
}
