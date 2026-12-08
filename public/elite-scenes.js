import * as T from '/vendor/three.module.js';
import {materialMap} from './materials.js';
import {premiumKit} from './premium-hazards.js';
// Scene dressing is non-colliding: all obstacles on the course still use server physics.
export function eliteScenery({group,key,len,at,yaw,w,add,rng,paint,glow,steel,dark,white,concrete,ribbon,texture}){
 const kit=premiumKit(T,texture);
 for(const [i,t] of [.105,.365,.665].entries()){
  const s=len*t,side=i%2?1:-1,l=side*(w(s)+2.4),a=yaw(s)-side*.72;
  const sign=kit.billboard(({glaciergp:0x61cbff,lunargp:0x69caff,forestgp:0xff3020,marinagp:0x45c0ff,desertgp:0xffb74b})[key]||0xff3020);
  sign.name="advertising-billboard";sign.position.copy(at(s,l,3.8));sign.rotation.y=a;group.add(sign);
 }
 const keys=['housegp','museumgp','airportgp','metrogp','factorygp','gardengp','aquariumgp','stadiumgp','canyongp','hotelgp'];
 if(!keys.includes(key))return;
 const material=(hex,tex,rough=.75,metal=.08)=>{const m=paint(hex,rough,metal);if(tex){m.map=materialMap(tex);m.normalMap=materialMap(tex,'normal');m.normalScale.set(.36,.36);}return m;};
 const walnut=material(0x9c7658,'wood'),oak=material(0xe4c6a0,'wood'),marble=material(0xe6e4df,'marble',.25,.12),stone=material(0xc0b29e,'stone'),fabric=paint(0x9b9e91,.96),linen=paint(0xe5ddd0,.96),gold=paint(0xbda16b,.28,.8),black=paint(0x20232b,.4,.45),glass=paint(0x4793ac,.22,.38),leaf=material(0x5d8052,'grass'),blue=paint(0x197c9b,.33,.32),cream=paint(0xe9e1d3,.66),red=paint(0xae3836,.45),sand=material(0xba8667,'sand'),carpet=paint(0x9b5046,.98),light=glow(0xffdfad,2.1),aqua=glow(0x6ee5ff,1.6);
 const box=(s,l,h,x,y,z,m,a=yaw(s))=>add('box',m,at(s,l,h),[x,y,z],a);
 const round=(s,l,h,x,y,z,m,a=yaw(s))=>add('round',m,at(s,l,h),[x,y,z],a);
 const ball=(s,l,h,x,y,z,m)=>add('sphere',m,at(s,l,h),[x,y,z]);
 const tree=(s,l,h=5)=>{round(s,l,h*.3,.24,h*.6,.24,walnut);ball(s,l,h*.8,1.7,h*.46,1.65,leaf);ball(s+1,l+.6,h*.7,1.35,h*.38,1.35,leaf);};
 const base=key==='housegp'?oak:key==='gardengp'?leaf:key==='canyongp'?sand:key==='hotelgp'||key==='museumgp'?marble:concrete;
 for(const side of [-1,1])ribbon(side,.12,-.2,21,-4.25,base);
 if(key==='housegp'){
  // Open-ceiling architectural cutaway: six distinct room types, big furnishings at marble scale.
  const roomNames=['SALON','MUTFAK','YATAK ODASI','ÇALIŞMA ODASI','BANYO','YEMEK ODASI'];
  for(let i=0;i<6;i++){
   const center=(i+.5)*len/6,span=len/6;
   for(let s=center-span*.43;s<center+span*.43;s+=9){
    const side=1,l=w(s)+10;
    box(s,side*(w(s)+17),4.0,.38,11,9.3,cream);
    box(s,side*(w(s)+16.72),-.9,.24,.8,9.3,walnut);
    if(Math.round(s/9)%2===0){box(s,side*(w(s)+16.72),5.4,.15,4.2,5.4,black);box(s,side*(w(s)+16.6),5.4,.10,3.7,4.9,glass);box(s,side*(w(s)+16.48),5.4,.12,3.7,.12,cream);}
    box(s,-(w(s)+15.6),2,.35,6.1,9.1,cream);
    if(i===0){box(s,l,0,6,1.1,6,fabric);box(s,l+2,1.5,1.6,2.7,6,fabric);for(const d of [-2,0,2])box(s+d,l-.4,.85,3.5,.65,1.8,linen);box(s,l-4.1,.35,1.6,.65,4,walnut);}
    if(i===1){box(s,l+2,.85,4,3.1,7,walnut);box(s,l+2,2.48,4.3,.22,7.3,marble);for(const d of [-2,0,2]){box(s+d,l-.08,.8,.08,2.55,1.8,cream);box(s+d,l-.19,1.55,.14,.12,.65,steel);}box(s,l-3.5,.8,2.3,2.2,3.6,oak);box(s,l-3.5,2.0,2.5,.2,3.8,marble);}
    if(i===2){box(s,l,0,6.2,1.3,6.8,walnut);box(s,l,.9,6.1,.65,6.5,linen);box(s,l+2.9,1.5,.35,3.3,7.1,fabric);for(const d of [-1.5,1.5])box(s+d,l+1.9,1.4,1.9,.45,1.65,white);box(s,l-1.6,1.2,5.8,.22,3.1,carpet);}
    if(i===3){box(s,l,1.5,4.8,.32,5.5,walnut);for(const d of [-1.8,1.8])box(s+d,l,.25,3.8,2.5,.25,black);box(s,l+1.3,2.85,.30,2.0,3.5,black);box(s,l+1.05,2.85,.09,1.7,3.1,glass);for(let n=0;n<6;n++)box(s+n*.55-1.4,l+4,2.2,1.8,3.8,.45,n%2?walnut:red);}
    if(i===4){box(s,l,.35,5,1.8,5.4,white);box(s,l,1.30,4.4,.1,4.8,blue);box(s,l+3.1,2.6,.22,2.8,.22,steel);box(s,l+5.0,3.3,.14,3.9,5,glass);}
    if(i===5){round(s,l,1.6,3,.3,3,walnut);round(s,l,.45,.28,2.5,.28,black);for(const d of [-3.6,3.6]){box(s+d,l,.55,2,.75,2,fabric);box(s+d*1.14,l,1.6,2,2.2,.3,walnut);}}
   }
   const label=new T.MeshBasicMaterial({side:T.DoubleSide});const cvs=document.createElement('canvas');cvs.width=1024;cvs.height=256;const ctx=cvs.getContext('2d');ctx.fillStyle='#25292b';ctx.fillRect(0,0,1024,256);ctx.fillStyle='#f0e4ce';ctx.font='bold 72px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(roomNames[i],512,128);label.map=new T.CanvasTexture(cvs);label.map.colorSpace=T.SRGBColorSpace;add('card',label,at(center,-(w(center)+3.5),4),[6.4,1.6,1],yaw(center));
   for(const side of [-1,1])box(center+span*.44,side*(w(center)+4.8),3.7,8,7.5,.6,cream);
  }
 }else if(key==='museumgp'){
  for(let s=9;s<len;s+=13){for(const side of [-1,1]){const l=side*(w(s)+8);box(s,l,-.4,5,1.3,5,marble);round(s,l,3,.55,7,.55,marble);round(s,l,6.6,.88,.4,.88,gold);box(s,side*(w(s)+15),3.1,.5,9,13,cream);box(s,side*(w(s)+14.7),3.5,.22,4.7,5.5,gold);box(s,side*(w(s)+14.5),3.5,.10,4.15,5,Math.round(s/13)%2?blue:carpet);}}
  for(let s=22;s<len;s+=38){const l=w(s)+4;box(s,l,.4,2.3,1.7,2.3,marble);add('rock',gold,at(s,l,3),[1.2,2,1.1],yaw(s));}
 }else if(key==='airportgp'){
  for(let s=24;s<len;s+=46){const side=1,l=side*(w(s)+20);
   add('round',white,at(s,l,2.6),[2.15,23,2.15],yaw(s),Math.PI/2);ball(s-12,l,2.6,2.15,2.15,3.2,white);box(s,l,2.6,23,.4,5,white);box(s+8,l,3.7,.55,5,5,blue);for(const j of [-7,7])add('round',steel,at(s,l+j,1.8),[1.1,4.5,1.1],yaw(s),Math.PI/2);for(let d=-9;d<9;d+=1.35)box(s+d,l-2.1,3.25,.16,.55,.72,glass);}
  for(let s=5;s<len;s+=11){box(s,-(w(s)+15),4,4,11,11.3,glass);box(s,-(w(s)+12.9),4,.2,11,.25,steel);box(s,-(w(s)+15),9.5,5,.3,11.3,white);}
 }else if(key==='metrogp'){
  for(let s=8;s<len;s+=13){const l=w(s)+7;box(s,l,1.6,4.4,5,12.7,steel);box(s,l,3.9,4.6,.22,12.7,white);for(const d of [-4,0,4]){box(s+d,l-2.23,2.55,.08,1.7,2.5,glass);box(s+d,l-2.31,.8,.1,.25,3.6,blue);}for(const d of [-4,4])for(const x of [-1.6,1.6])round(s+d,l+x,-.75,.65,.25,.65,black);box(s,-(w(s)+12),3.2,.5,10,13.2,marble);box(s,-(w(s)+6),1,3.1,.6,5,black);box(s,-(w(s)+7.3),2.1,.3,2,5,black);box(s,-(w(s)+12),6.6,.28,.2,7,light);}
 }else if(key==='factorygp'){
  for(let s=9;s<len;s+=17){const l=w(s)+7;box(s,l,.2,5,1.6,6,black);round(s,l,1.4,1.3,1.5,1.3,gold);box(s,l,3,.9,3.5,.9,gold);ball(s,l,4.6,.8,.8,.8,steel);add('box',gold,at(s,l+1.35,5.3),[3.4,.7,.8],yaw(s),0,-.4);ball(s,l+2.7,5.9,.55,.55,.55,steel);box(s,l+2.7,5,.46,1.5,.5,black);box(s,-(w(s)+8),1.1,5,3.5,8,steel);box(s,-(w(s)+8),3.1,4.7,.45,7.5,black);for(let d=-3;d<=3;d++)round(s+d,-(w(s)+8),3.4,1.8,.25,.36,steel);box(s,-(w(s)+16),5,.5,14,17,concrete);}
 }else if(key==='gardengp'){
  for(let s=0;s<len;s+=6){for(const side of [-1,1]){const l=side*(w(s)+5+rng()*7);tree(s,l,5+rng()*5);ball(s,l*.85,0,1.7,1.2,1.6,leaf);for(let i=0;i<3;i++)ball(s+i*.7,l*.84,1.0,.23,.23,.23,i%2?red:gold);}}
  for(let s=22;s<len;s+=46){const l=w(s)+8;round(s,l,0,4.3,.8,4.3,marble);round(s,l,.5,3.9,.1,3.9,blue);round(s,l,2.0,.5,3.4,.5,stone);round(s,l,3.6,1.8,.35,1.8,marble);}
 }else if(key==='aquariumgp'){
  const tank=new T.MeshPhysicalMaterial({color:0x63c7e4,transparent:true,opacity:.18,roughness:.08,metalness:.1,depthWrite:false,side:T.DoubleSide});
  for(let s=9;s<len;s+=14){for(const side of [-1,1]){const l=side*(w(s)+8);box(s,l,-.5,8,1.4,13.8,stone);box(s,l,4.8,8,10,13.8,tank);box(s,l,9.9,8,.35,13.8,steel);for(const d of [-5.8,5.8])box(s+d,l-side*4,4.9,.2,10,.23,steel);for(let i=0;i<5;i++){const a=s-5+rng()*10,b=l-2+rng()*4,h=1.5+rng()*6;ball(a,b,h,1.0,.48,.35,i%2?gold:blue);add('rock',i%2?gold:blue,at(a+1.05,b,h),[.43,.57,.18],yaw(s));}for(let i=0;i<3;i++)add('rock',i%2?red:leaf,at(s+i*2,l,1),[.6,1.7,.75],yaw(s));}}
 }else if(key==='stadiumgp'){
  const seats=[red,blue,white];const fans=[0x176ada,0xffbb27,0xd8223f,0x29b17a,0xe5e8ef,0x8c4ac9].map(c=>new T.MeshPhysicalMaterial({color:c,roughness:.18,metalness:.22,clearcoat:1,map:texture('enamel')}));for(const m of fans)m.map.colorSpace=T.SRGBColorSpace;for(let s=0;s<len;s+=5.2){for(const side of [-1,1])for(let row=0;row<7;row++){const l=side*(w(s)+4+row*1.45),h=row*.78;box(s,l,h-.5,1.5,1,5.3,concrete);for(let j=0;j<4;j++){box(s+j*1.15-1.7,l,h+.19,.73,.2,.9,seats[(row+Math.floor(s/21))%3]);box(s+j*1.15-1.7,l+side*.36,h+.45,.72,.72,.16,seats[(row+Math.floor(s/21))%3]);if(rng()>.08)add('spectator',fans[Math.floor(rng()*fans.length)],at(s+j*1.15-1.7,l,h+.67),[.36,.36,.36],yaw(s));}}}
  for(let s=30;s<len;s+=65){const l=w(s)+16;box(s,l,9,.35,19,.35,steel);box(s,l,18.3,4,1.8,.5,dark);for(let i=-1;i<=1;i++)ball(s+i*.8,l,18.3,.35,.35,.35,light);}
 }else if(key==='canyongp'){
  for(let s=-6;s<len;s+=5.7){for(const side of [-1,1]){const l=side*(w(s)+12+rng()*9),h=7+rng()*17;add('rock',sand,at(s,l,0),[6+rng()*3,h,5+rng()*2],rng()*6.28);for(let i=0;i<3;i++)add('rock',i%2?stone:sand,at(s,l,h*(.12+i*.22)),[5.5-i*.5,1.9,4.5],yaw(s));}}
 }else if(key==='hotelgp'){
  for(let s=4;s<len;s+=15){const l=w(s)+14;box(s,l,7,8,20,14.8,cream);for(let floor=0;floor<5;floor++){const h=floor*3.5+.7;box(s,l-4.6,h,1.3,.35,14.7,marble);box(s,l-4.5,h+1,.15,1.2,14.5,glass);for(const d of [-4,0,4])box(s+d,l-4.1,h+1.85,.18,2.8,2.8,glass);}tree(s,-(w(s)+9),8);box(s,-(w(s)+13),-.6,9,1.2,14.7,marble);box(s,-(w(s)+13),.04,8,.1,14.0,blue);for(const d of [-4,4]){box(s+d,-(w(s)+4.6),.25,1.6,.65,4.5,linen);box(s+d-1,-(w(s)+4.6),.9,1.6,1.3,.18,oak);}}
 }
}
