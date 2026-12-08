import * as T from '/vendor/three.module.js';
import {frame,width,randomStream} from '/shared/track.mjs';
import {eliteScenery} from './elite-scenes.js';
import {materialMap,pineCrown} from './materials.js';

const textures=new Map(),loader=new T.TextureLoader();
export function gpTexture(key,data=false){
 if(!textures.has(key)){
  const t=loader.load('/gp/'+key+'.webp');t.anisotropy=16;
  if(!data)t.colorSpace=T.SRGBColorSpace;
  t.wrapS=t.wrapT=T.RepeatWrapping;textures.set(key,t);
 }
 return textures.get(key);
}
export function gpSky(key){const t=gpTexture(key);t.mapping=T.UVMapping;t.wrapS=T.RepeatWrapping;t.wrapT=T.ClampToEdgeWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;}
const paint=(color,roughness=.6,metalness=.15)=>new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide});
const glow=(color,power=1)=>new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(power),side:T.DoubleSide});
function facade(key){
 return new T.MeshStandardMaterial({map:gpTexture(key),emissiveMap:gpTexture(key+'-lit'),emissive:0xffffff,emissiveIntensity:1.12,roughness:.31,metalness:.29});
}
export function circuitMaterial(key){
 // All GP driving surfaces use the original circuit asphalt PBR set.
 // Wet asphalt on selected night/coastal circuits remains asphalt.
 const wet=['citygp','marinagp'].includes(key);
 return new T.MeshPhysicalMaterial({color:0x55595e,map:gpTexture('circuit'),normalMap:gpTexture('circuit-normal',true),normalScale:new T.Vector2(.83,.83),roughnessMap:gpTexture('circuit-rough',true),roughness:wet?.73:.91,metalness:.015,clearcoat:wet?.14:.015,clearcoatRoughness:wet?.24:.48,envMapIntensity:1.12,vertexColors:true,side:T.DoubleSide});
}

export function gpScene(group,key,seed,len,point){
 const rng=randomStream(seed,'gp-detail:'+key),w=s=>width(s,key,seed),sideOf=s=>Math.floor(s/12)%2?1:-1;
 function at(s,l,h){const p=point(s,0,0),f=frame(s,key);return new T.Vector3(p.x+l*f.nx,p.y+h,p.z+l*f.nz);}
 function yaw(s){const f=frame(s,key);return Math.atan2(-f.tx,-f.tz);}
 const shapes={box:new T.BoxGeometry(1,1,1),round:new T.CylinderGeometry(1,1,1,40),sphere:new T.SphereGeometry(1,32,16),
  rock:new T.IcosahedronGeometry(1,4),spectator:new T.SphereGeometry(1,12,8),leaf:new T.SphereGeometry(1,8,5),arch:new T.TorusGeometry(1,.085,10,48,Math.PI),card:new T.PlaneGeometry(1,1)};
 const rp=shapes.rock.attributes.position;for(let i=0;i<rp.count;i++){const x=rp.getX(i),y=rp.getY(i),z=rp.getZ(i),n=1+.17*Math.sin(x*5+y*3+z*2)*Math.cos(z*5-y*3)+.09*Math.sin(x*13-z*9)*Math.sin(y*11)+.035*Math.cos(x*31+y*24-z*19);rp.setXYZ(i,x*n,Math.round(y*n*30)/30,z*n);}shapes.rock.computeVertexNormals();
 const batches=new Map(),dummy=new T.Object3D();
 function add(shape,material,p,sizes,heading=0,pitch=0,roll=0){
  if(!batches.has(material))batches.set(material,new Map());const types=batches.get(material);
  if(!types.has(shape))types.set(shape,[]);
  dummy.position.copy(p);dummy.rotation.set(pitch,heading,roll,'YXZ');dummy.scale.set(...sizes);dummy.updateMatrix();types.get(shape).push(dummy.matrix.clone());
 }
 const steel=paint(0x929ba5,.25,.84),dark=paint(0x222730,.39,.65),concrete=paint(0x747777,.86),white=paint(0xf2eee0,.35,.27);
 steel.map=gpTexture('premium-steel');steel.normalMap=gpTexture('premium-deck-normal',true);steel.normalScale.set(.16,.16);dark.map=gpTexture('premium-steel');
 const warm=glow(0xffc377,3.8),cyan=glow(0x5bccff,2.2),magenta=glow(0xe952e7,2.1);
 const kerb=new T.MeshStandardMaterial({vertexColors:true,roughness:.54,side:T.DoubleSide});
 const red=new T.Color(0xc52b29),ivory=new T.Color(0xedece4);
 const rows=Math.ceil((len+30)/1.14);
 function ribbon(side,l1,h1,l2,h2,mat,stripes=false){
  const verts=[],indices=[],colors=[],uv=[];
  for(let i=0;i<rows;i++){
   const c=Math.floor(i/2)%2?red:ivory;
   for(const [j,l,h,t] of [[i,l1,h1,0],[i,l2,h2,1],[i+1,l1,h1,0],[i+1,l2,h2,1]]){
    const s=-8+(len+30)*j/rows,p=point(s,side*w(s),0),f=frame(s,key);
    verts.push(p.x+side*l*f.nx,p.y+h,p.z+side*l*f.nz);uv.push(t*Math.max(1,Math.abs(l1-l2)/5),s/6);
    if(stripes)colors.push(c.r,c.g,c.b);
   }
   const k=i*4;indices.push(k,k+1,k+2,k+1,k+3,k+2);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  if(stripes)geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,mat);mesh.receiveShadow=true;group.add(mesh);
 }
 const sand=paint(0xe4baa3,.96);sand.map=materialMap('sand');
 for(const side of [-1,1]){
  ribbon(side,-.78,.023,-.69,.024,white);ribbon(side,-.63,.032,-.015,.115,kerb,true);
  ribbon(side,0,.10,.08,-1.0,dark);ribbon(side,.04,.16,.07,.83,dark);ribbon(side,.07,.81,.11,.93,steel);ribbon(side,.08,1.43,.10,1.52,steel);
  for(let s=2;s<len;s+=3.8){add('box',warm,at(s,side*(w(s)-.065),.44),[.10,.15,1.52],yaw(s));add('box',steel,at(s,side*(w(s)+.12),.51),[.19,1.02,.16],yaw(s));for(const h of [.21,.72])add('round',dark,at(s,side*(w(s)-.012),h),[.049,.045,.049],yaw(s),Math.PI/2);}

  if(key==='desertgp')ribbon(side,.10,-.18,18,-4.8,sand);
  if(key==='citygp'||key==='marinagp')ribbon(side,.10,-.4,.13,-.30,key==='citygp'?cyan:warm);
  for(let s=-7;s<len+19;s+=3.8)add('box',steel,point(s,side*(w(s)+.15),.65),[.11,1.55,.13],yaw(s));
 }
 if(key!=='desertgp'){
  for(let s=-7;s<len+16;s+=3.8){
   add('box',dark,at(s,0,-.76),[2*w(s)+.08,.88,3.95],yaw(s),-.20);
  }
  for(let s=-3;s<len;s+=19)for(const side of [-1,1])add('box',concrete,at(s,side*(w(s)-1.2),-27),[1.06,53,1.62],yaw(s));
 }
 eliteScenery({group,key,len,at,yaw,w,add,rng,paint,glow,steel,dark,white,concrete,ribbon,texture:gpTexture});
 const logo=name=>new T.MeshBasicMaterial({map:gpTexture(name+'-sign'),side:T.DoubleSide});
 const banner=logo(key),finish=logo('finish'),ad=new T.MeshBasicMaterial({map:gpTexture('follow-sign'),side:T.DoubleSide,toneMapped:false});
 for(const s of [-6,len*.41,len*.74,len]){
  for(const side of [-1,1])add('box',steel,at(s,side*(w(s)+.65),3.55),[.28,7.1,.32],yaw(s));
  add('box',dark,at(s,0,6.92),[2*w(s)+1.7,1.34,.39],yaw(s));
  add('card',s===len?finish:banner,at(s-.23,0,6.92),[5.3,1.32,1],yaw(s));
  // Two additional overhead ads, readable from the approach and from the reverse camera.
  if(s>0&&s<len){const billboard=new T.Group();billboard.name='advertising-billboard';billboard.position.copy(at(s,0,9.0));billboard.rotation.y=yaw(s);const back=new T.Mesh(new T.BoxGeometry(6.7,3.06,.20),dark);billboard.add(back);for(const face of [-1,1]){const panel=new T.Mesh(new T.PlaneGeometry(6.5,2.9),ad);panel.position.z=face*.115;panel.rotation.y=face===1?0:Math.PI;billboard.add(panel);}group.add(billboard);}

 }
 for(let s=16;s<len;s+=32){
  const l=(Math.floor(s/32)%2?1:-1)*(w(s)+2.2);
  add('box',steel,at(s,l,3.6),[.17,7.7,.17],yaw(s));add('box',dark,at(s,l,7.45),[2.2,.9,.3],yaw(s));
  for(const h of [7.24,7.65])for(let i=-2;i<=2;i++)add('sphere',warm,at(s-.18,l+i*.4,h),[.13,.13,.09],yaw(s));
 }
 if(key==='citygp'){
  const glass=facade('tower');
  for(let s=2;s<len;s+=13){
   const side=Math.floor(s/13)%2?1:-1,l=side*(20+9*rng()),r=4+2*rng(),h=18+29*rng(),pattern=rng()>.62?'round':'box',size=pattern==='round'?r:r*1.85;
   add(pattern,glass,at(s,l,h*.5-12),[size,h,size],yaw(s));
   const lit=rng()<.5?magenta:cyan;
   for(const f of [.32,.71,.99])add(pattern,lit,at(s,l,h*f-12),[size*1.01,.095,size*1.01],yaw(s));
   add(pattern,dark,at(s,l,h-11.5),[size*.76,.99,size*.76],yaw(s));
  }
 }
 if(key==='desertgp'){
  const crowd=[0x006bd6,0xf0b51a,0xd62938,0x24b787,0xe5e8ed,0x8555c5].map(c=>{const m=new T.MeshPhysicalMaterial({color:c,map:gpTexture('enamel'),roughness:.18,metalness:.18,clearcoat:1});return m;});
  for(let s=-10;s<len;s+=14){
   const side=rng()>.5?1:-1;add('sphere',sand,at(s,side*(29+9*rng()),-6.8),[15+6*rng(),5+3*rng(),11+6*rng()],yaw(s));
  }
  for(let s=18;s<len;s+=63){
   const side=Math.floor(s/63)%2?1:-1,heading=yaw(s);
   for(let j=0;j<6;j++)add('box',dark,at(s,side*(10+j*.84),j*.43-.34),[1,.54,18],heading);
   for(let row=0;row<6;row++)for(let col=0;col<20;col++){if(rng()<.08)continue;const z=s+(col-9.5)*.84,l=side*(10+row*.84),h=row*.43+.29;add('spectator',crowd[Math.floor(rng()*crowd.length)],at(z,l,h),[.36,.36,.36],heading);}
   add('box',white,at(s,side*13.5,5.3),[7.5,.15,20],heading,0,side*.1);
   for(const ds of [-7,0,7])add('box',steel,at(s+ds,side*15.3,2.55),[.16,5.55,.16],heading);
  }
 }
 if(key==='mountaingp'){
  const granite=paint(0xe2dace,.92);granite.map=gpTexture('cliff');
  const rock=shapes.rock,vertices=rock.attributes.position,uv=rock.attributes.uv;
  for(let i=0;i<vertices.count;i++){
   const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i),r=1+.13*Math.sin(8*x+4*y)*Math.cos(11*z)+.07*Math.cos(19*x-12*y);
   vertices.setXYZ(i,r*x,r*y,r*z);uv.setXY(i,.5+.58*(x+.6*z),.5+.58*y);
  }
  rock.computeVertexNormals();const pine=new T.MeshStandardMaterial({map:pineCrown(),alphaTest:.38,side:T.DoubleSide,roughness:1});
  for(let s=-4;s<len;s+=6.4){
   const side=Math.floor((s+4)/76)%2?1:-1,l=side*(21+6*rng()),h=8+10*rng();
   add('rock',granite,at(s,l,-2),[7+2*rng(),h,9+2*rng()],rng()*3);
   const tip=at(s,l,h-2);for(let j=0;j<3;j++)add('card',pine,tip,[5,8,1],s+j*Math.PI/3);
  }
  for(const center of [len*.24,len*.70]){
   const radius=w(center)+1.6,verts=[],inds=[],uv=[];
   for(let i=0;i<=13;i++)for(let j=0;j<=24;j++){
    const a=j*Math.PI/24,s=center-6.5+i,p=at(s,radius*Math.cos(a),.6+.88*radius*Math.sin(a));
    verts.push(p.x,p.y,p.z);uv.push(i/8,j/9);
    if(i<13&&j<24){const k=i*25+j;inds.push(k,k+25,k+1,k+1,k+25,k+26);}
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(inds);g.computeVertexNormals();
   const barrel=new T.Mesh(g,granite);barrel.receiveShadow=barrel.castShadow=true;group.add(barrel);
   for(const ds of [-6.5,6.5])add('arch',concrete,at(center+ds,0,.6),[radius,radius*.88,4.8],yaw(center+ds));
  }
 }
 if(key==='marinagp'){
  const hotel=facade('hotel'),glass=paint(0x203c52,.19,.58),waterY=at(len,0,-4.3).y;
  const water=new T.MeshPhysicalMaterial({color:0x245c77,normalMap:gpTexture('ripple',true),normalScale:new T.Vector2(.57,.57),roughness:.17,metalness:.52,clearcoat:.75});
  water.normalMap.repeat.set(155,155);
  const sea=new T.Mesh(new T.PlaneGeometry(1600,1600),water);sea.rotation.x=-Math.PI/2;sea.position.y=waterY;group.add(sea);
  for(let s=17;s<len;s+=62){
   const side=Math.floor(s/62)%2?1:-1,l=side*24;
   for(let f=0;f<4;f++){
    const r=10-f*1.35,h=-4+f*3.4;
    add('round',hotel,at(s,l,h),[r,3.4,r*.80],yaw(s));add('round',warm,at(s,l,h+1.62),[r*1.025,.10,r*.83],yaw(s));
   }
  }
  for(let s=8;s<len;s+=14){
   const l=(rng()<.5?-1:1)*(15+19*rng()),p=at(s,l,0),heading=yaw(s)+rng()*.35;
   p.y=waterY+.52;add('sphere',white,p,[1.9,.9,6.4],heading);
   for(const [dy,sw,sh,sd,mat] of [[1,3.05,.56,8.5,white],[1.55,2.6,.53,6.7,glass],[1.91,2.9,.17,7.1,white],[2.27,1.81,.51,4.2,glass],[2.59,2.05,.14,4.7,white],[3.31,.09,1.48,.09,steel]]){
    p.y=waterY+dy;add('box',mat,p,[sw,sh,sd],heading);
   }
  }
 }
 // Six completely new GP environments: bespoke meshes, textures and circuit furniture.
 if(key==='forestgp'){
  const bark=paint(0xa68b65,.94);bark.map=materialMap('wood');const green=paint(0x466b43,.91),green2=paint(0x789757,.93);
  const pine=new T.MeshStandardMaterial({map:pineCrown(),alphaTest:.4,side:T.DoubleSide,roughness:1});
  const fern=[0x3a5920,0x57752a,0x859938,0x263e19].map(c=>paint(c,.72,.01));
  const leafGeo=shapes.leaf;const pos=leafGeo.attributes.position;for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);pos.setXYZ(i,x*(.5+.5*(1-Math.abs(z))),y*.12+.20*z*z,z);}leafGeo.computeVertexNormals();
  const moss=paint(0x849978,.94);moss.map=materialMap('grass');const paintRock=paint(0x9f9b8b,.9);paintRock.map=materialMap('stone');paintRock.normalMap=materialMap('stone','normal');paintRock.normalScale.set(.9,.9);
  for(const side of [-1,1])ribbon(side,.15,-.35,13,-4.6,moss);
  for(let s=-4;s<len;s+=4.9){for(const side of [-1,1]){
   const l=side*(12+15*rng()),h=9+14*rng(),heading=rng()*6.28;
   add('round',bark,at(s,l,h*.27-6),[.38+rng()*.22,h*.55,.45],heading);
   for(let j=0;j<3;j++)add('card',pine,at(s,l,h*.57-3),[h*.52,h,1],heading+j*Math.PI/3);
   const rockMat=paintRock;
   add('rock',rockMat,at(s,side*(9+3*rng()),-2.2),[2+rng()*2,2+rng()*2,3+rng()*3],heading);
   if(Math.floor(s/4.9)%4===0){const cl=side*(21+rng()*7),ch=8+rng()*13;for(let j=0;j<3;j++)add('rock',rockMat,at(s+j*2.7,cl,ch*.22-4+j*2.1),[5+rng()*2,ch*.5,4+rng()*2],heading+j*.5,0,.2);}
   for(let j=0;j<3;j++){const sh=.65+rng()*.95,pl=side*(w(s)+1.2+rng()*2.2);const base=at(s+j*.9,pl,-.12);
    for(let q=0;q<7;q++){const a=heading+q*Math.PI*2/7,off=.45*sh;const p=base.clone();p.x+=Math.cos(a)*off;p.z+=Math.sin(a)*off;p.y+=.32*sh;add('leaf',fern[q%4],p,[sh*.24,sh*.8,sh*.84],a, -.58-rng()*.25,.18);}}
   // Broken strata and mossy boulders close to the raceway.
   if(Math.floor(s/4.9)%3===0){const k=side*(w(s)+2.5);for(let j=0;j<3;j++)add('rock',paintRock,at(s+j*1.05,k+j*.5,-.5+j*.33),[1.2+j*.21,.65+j*.4,1.3],heading+j*.5,0,.2);}
  }}
  // Steel suspension portals and timber observation cabins along the forest bridges.
  for(const c of [len*.18,len*.47,len*.78]){
   for(let s=c-16;s<c+16;s+=2.7)for(const side of [-1,1]){
    add('box',steel,at(s,side*(w(s)+.8),3.1),[.12,6.3,.12],yaw(s));
    add('box',bark,at(s,side*(w(s)+1.25),-.2),[1.6,.35,2.8],yaw(s));
   }
   for(const s of [c-16,c+16]){for(const side of [-1,1])add('box',steel,at(s,side*(w(s)+1),5),[.7,10,.7],yaw(s));add('box',steel,at(s,0,9.8),[2*w(s)+3,.65,.65],yaw(s));}
   for(const side of [-1,1])for(let ds=-16;ds<=16;ds+=2){const s=c+ds;add('box',steel,at(s,side*(w(s)+1),5.2+4*(ds/16)**2),[.16,.16,2.25],yaw(s),-Math.atan(ds/32));}
  }
  for(let s=32;s<len;s+=91){const l=sideOf(s)*19;add('box',bark,at(s,l,1.5),[7,4,8],yaw(s));add('box',dark,at(s,l,4),[8,.45,9],yaw(s));add('box',warm,at(s,l,2),[5.8,1.7,.12],yaw(s));}
 }
 if(key==='glaciergp'){
  const snow=paint(0xe5f0f8,.86);snow.map=materialMap('snow');const ice=new T.MeshPhysicalMaterial({color:0x82c6e5,map:materialMap('glacier'),roughness:.32,metalness:.17,clearcoat:.8,side:T.DoubleSide});
  const blue=paint(0x4c90b7,.45,.2);
  for(const side of [-1,1]){ribbon(side,.15,-.18,16,-4.6,snow);ribbon(side,.17,.7,.26,.88,cyan);}
  for(let s=-6;s<len;s+=7){for(const side of [-1,1]){const l=side*(14+rng()*12),h=7+20*rng();add('rock',ice,at(s,l,-1),[5+3*rng(),h,7+5*rng()],rng()*6.28,0,.22*(rng()-.5));add('rock',snow,at(s,l,h*.58),[4+3*rng(),h*.44,5+4*rng()],rng()*6.28);}}
  for(const c of [len*.21,len*.55,len*.84]){const r=w(c)+2.6;for(let ds=-9;ds<=9;ds+=3){const s=c+ds;add('arch',ice,at(s,0,.5),[r,r*.92,6],yaw(s));for(const side of [-1,1]){add('rock',blue,at(s,side*(r+.7),2),[2.9,4,2.3],yaw(s));add('box',cyan,at(s,side*(r-.4),3.6),[.15,2.5,.15],yaw(s));}}}
 }
 if(key==='volcanogp'){
  const basalt=paint(0x6e5b59,.96);basalt.map=materialMap('basalt');const slag=paint(0x322b31,.91);slag.map=materialMap('stone');
  const molten=new T.MeshStandardMaterial({color:0xf45a1d,emissive:0xff4210,emissiveIntensity:2.2,map:materialMap('basalt'),emissiveMap:materialMap('basalt','glow'),roughness:.6,side:T.DoubleSide});
  for(const side of [-1,1]){ribbon(side,.2,-.6,6.4,-2.1,molten);ribbon(side,6.4,-2.1,20,-5.4,basalt);ribbon(side,.12,.1,.2,.23,warm);}
  for(let s=-5;s<len;s+=5.9){for(const side of [-1,1]){const l=side*(14+10*rng()),h=5+15*rng();add('rock',basalt,at(s,l,-2),[4+3*rng(),h,5+4*rng()],rng()*6.28);add('round',slag,at(s,l,h*.15-3),[1.2+rng()*2,h,1.5+rng()*2],yaw(s));}}
  for(const c of [len*.3,len*.67])for(let ds=-8;ds<=8;ds+=4){const s=c+ds,r=w(s)+1.7;add('arch',slag,at(s,0,.7),[r,r*.95,7],yaw(s));add('arch',warm,at(s-.5,0,.7),[r*.92,r*.87,2.5],yaw(s));}
 }
 if(key==='highwaygp'){
  const asphalt=paint(0x53505a,.92);asphalt.map=materialMap('asphalt');const grass=paint(0x7a795e,.92);grass.map=materialMap('grass');
  const orange=paint(0xc16b37,.72),sign=paint(0x285f54,.6),head=glow(0xffe5bb,2.8),tail=glow(0xf12727,2.1);
  for(const side of [-1,1]){ribbon(side,.2,-.27,11,-.8,asphalt);ribbon(side,11,-.8,20,-4,grass);for(let s=2;s<len;s+=6)add('box',white,at(s,side*(w(s)+4.9),-.24),[.14,.045,3],yaw(s));}
  for(let s=11;s<len;s+=21){const side=sideOf(s),l=side*(w(s)+7.2),heading=yaw(s)+ (side<0?Math.PI:0),body=[dark,white,orange,steel][Math.floor(rng()*4)];add('box',body,at(s,l,.45),[2.5,.85,5.1],heading);add('box',dark,at(s-.5,l,1.1),[2.15,.65,2.5],heading);for(const x of [-.85,.85]){add('box',head,at(s-2.55,l+x,.55),[.4,.23,.12],heading);add('box',tail,at(s+2.55,l+x,.55),[.4,.23,.12],heading);}}
  for(let s=52;s<len;s+=104){for(const side of [-1,1])add('box',steel,at(s,side*(w(s)+1.6),4),[.31,8.3,.31],yaw(s));add('box',steel,at(s,0,8),[2*w(s)+4,.45,.45],yaw(s));for(const l of [-2.8,2.8]){add('box',sign,at(s,l,7.1),[4.8,1.35,.22],yaw(s));add('box',white,at(s-.13,l,7.1),[3.6,.16,.06],yaw(s));}}
 }
 if(key==='lunargp'){
  const moon=paint(0xb2b8c5,.97);moon.map=materialMap('regolith');const darkMoon=paint(0x5d6678,.95);darkMoon.map=materialMap('regolith');const panel=paint(0x244c91,.24,.56);
  for(const side of [-1,1]){ribbon(side,.1,-.22,18,-5,moon);ribbon(side,.1,.44,.2,.55,cyan);}
  for(let s=3;s<len;s+=7.4){const side=sideOf(s),l=side*(15+13*rng());add('rock',moon,at(s,l,-3),[5+rng()*5,3+rng()*4,6+rng()*5],rng()*6.28);add('rock',darkMoon,at(s,l+side*6,-4),[7,2,7],yaw(s));}
  for(let s=27;s<len;s+=77){const side=sideOf(s),l=side*19,heading=yaw(s);add('round',white,at(s,l,1.8),[5.1,5.3,5.1],heading);add('sphere',white,at(s,l,4.4),[5.2,2.5,5.2],heading);add('round',cyan,at(s,l,2.1),[5.15,.16,5.15],heading);add('box',dark,at(s,l+side*9,.2),[8,1.2,5],heading);add('box',panel,at(s,l+side*9,2.3),[11,.18,6],heading,.38);for(let j=-3;j<=3;j++)add('box',steel,at(s,l+side*9+j*1.4,2.34),[.055,.23,6.1],heading,.38);}
  for(const c of [len*.25,len*.62])for(let ds=-5;ds<=5;ds+=2.5){const s=c+ds,r=w(s)+1.7;add('arch',steel,at(s,0,.8),[r,r,6],yaw(s));add('arch',cyan,at(s-.3,0,.8),[r*.9,r*.9,2],yaw(s));}
 }
 if(key==='dockgp'){
  const deck=paint(0x737981,.92);deck.map=materialMap('concrete');const cargo=[0x9d402f,0x3d6180,0xc29539,0x47665b].map(c=>paint(c,.72,.25));const yellow=paint(0xe0ae2d,.52,.24);
  for(const side of [-1,1])ribbon(side,.1,-.24,17,-3.5,deck);
  for(let s=4;s<len;s+=12.7){const side=sideOf(s),l=side*(13+6*rng()),heading=yaw(s);for(let j=0;j<1+Math.floor(rng()*3);j++){
   const h=j*2.7-.25,mat=cargo[Math.floor(rng()*cargo.length)];add('box',mat,at(s,l,h),[4,2.6,10.8],heading);for(let i=-5;i<=5;i++)add('box',dark,at(s+i*.91,l+side*2.03,h),[.10,2.42,.11],heading);add('box',steel,at(s,l,h+1.25),[4.06,.11,10.9],heading);
  }}
  for(let s=35;s<len;s+=91){const l=sideOf(s)*18,heading=yaw(s);for(const ds of [-3.7,3.7]){add('box',yellow,at(s+ds,l,6),[.65,13,.65],heading);add('box',yellow,at(s+ds,l,12.5),[14,.8,.6],heading);}add('box',dark,at(s,l,12.5),[1,1,8.4],heading);add('box',steel,at(s,l-sideOf(s)*5,8.3),[.12,7,.12],heading);add('box',cargo[0],at(s,l-sideOf(s)*5,4.5),[3.2,2,5.8],heading);}
 }
 for(const [mat,types] of batches)for(const [shape,matrices] of types){
  // Large scenery batches are partitioned spatially so off-camera sections are culled.
  const chunks=new Map();for(const m of matrices){const e=m.elements,id=matrices.length<90?'all':`${Math.floor(e[12]/64)}:${Math.floor(e[14]/64)}`;if(!chunks.has(id))chunks.set(id,[]);chunks.get(id).push(m);}
  for(const list of chunks.values()){const mesh=new T.InstancedMesh(shapes[shape],mat,list.length);list.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.computeBoundingSphere();mesh.receiveShadow=true;mesh.castShadow=mat.isMeshStandardMaterial&&!['sphere','spectator','leaf','card'].includes(shape);group.add(mesh);}

 }
 group.traverse(o=>{if(o.material)o.userData.ownMaterial=true;});
}
