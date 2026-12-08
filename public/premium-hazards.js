// Shared geometry factory: actual live scene and offline render use identical meshes.
export function premiumKit(T,texture){
 const std=(color,metalness=.6,roughness=.35,emissive=0,emissiveIntensity=0)=>new T.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity});
 const dark=std(0x252a30,.82,.34), steel=std(0xb9c2ca,.86,.27), edge=std(0x515b65,.85,.32), black=std(0x101316,.4,.45), yellow=std(0xffbf22,.35,.32), red=std(0xd52b22,.4,.33), led=std(0xff2411,.15,.25,0xff1306,2.4), amber=std(0xffca50,.1,.25,0xffa614,2.0), white=std(0xeeeeea,.35,.35),sign=new T.MeshBasicMaterial({map:texture('follow-sign'),side:T.DoubleSide,toneMapped:false});
 steel.map=texture('premium-steel');edge.map=texture('premium-steel');dark.map=texture('premium-steel');for(const m of [steel,edge,dark]){m.normalMap=texture('premium-deck-normal',true);m.normalScale.set(.38,.38);m.roughnessMap=texture('premium-deck-rough',true);}
 const stripe=std(0xffffff,.3,.34);stripe.map=texture('hazard-stripe');
 const chevrons=new T.MeshStandardMaterial({map:texture('gate-chevron'),metalness:.4,roughness:.4,emissive:0xffae22,emissiveMap:texture('gate-chevron'),emissiveIntensity:.3});
 const arrow=new T.MeshStandardMaterial({map:texture('block-arrow'),metalness:.4,roughness:.4,emissive:0xff2009,emissiveMap:texture('block-arrow'),emissiveIntensity:.65});
 function mesh(g,m,p,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o;}
 function beveled(w,h,d){const r=Math.min(.045,w*.15,h*.15,d*.15),g=new T.BoxGeometry(w,h,d,5,5,5),a=g.attributes.position;for(let i=0;i<a.count;i++){const X=a.getX(i),Y=a.getY(i),Z=a.getZ(i),u=Math.max(-w/2+r,Math.min(w/2-r,X)),v=Math.max(-h/2+r,Math.min(h/2-r,Y)),q=Math.max(-d/2+r,Math.min(d/2-r,Z)),l=Math.hypot(X-u,Y-v,Z-q)||1;a.setXYZ(i,u+(X-u)*r/l,v+(Y-v)*r/l,q+(Z-q)*r/l);}g.computeVertexNormals();g.type='PremiumBeveledBox';return g;}
 const box=(p,m,w,h,d,x=0,y=0,z=0)=>mesh(beveled(w,h,d),m,p,x,y,z);
 const cyl=(p,m,r1,r2,h,x=0,y=0,z=0,n=32)=>mesh(new T.CylinderGeometry(r1,r2,h,n),m,p,x,y,z);
 const face=(p,m,w,h,x,y,z,rot=0)=>{const a=mesh(new T.PlaneGeometry(w,h),m,p,x,y,z);a.rotation.y=rot;return a;};
 function bolt(p,x,y,z,back=false){const a=cyl(p,steel,.047,.047,.035,x,y,z,6);a.rotation.x=Math.PI/2;return a;}
 function plate(p,w,h,d,mat=dark){box(p,mat,w,h,d);for(const x of [-w*.44,w*.44])for(const y of [-h*.41,h*.41])for(const s of [-1,1])bolt(p,x,y,s*(d/2+.015));}
 function model(kind,d){const root=new T.Group();
  if(kind==='spinner'){
   const L=d.half[0];cyl(root,dark,.50,.61,.90,0,-.05,0);cyl(root,steel,.55,.55,.10,0,.43);cyl(root,black,.66,.68,.10,0,-.48);cyl(root,amber,.62,.62,.05,0,-.43);cyl(root,steel,.18,.19,.12,0,.52);
   for(const axis of [0,Math.PI/2]){const a=new T.Group();a.rotation.y=axis;root.add(a);const arm=cyl(a,stripe,.23,.23,L*2,0,0,0,32);arm.rotation.z=Math.PI/2;for(const x of [-L+.12,L-.12]){const cap=cyl(a,dark,.255,.255,.24,x);cap.rotation.z=Math.PI/2;}}
   for(let i=0;i<8;i++){const a=i*Math.PI/4;cyl(root,steel,.055,.055,.075,.52*Math.cos(a),-.38,.52*Math.sin(a),6);}
  }else if(kind==='block'){
   const [x,y,z]=d.half;plate(root,x*2,y*2,z*2);for(const side of [-1,1]){face(root,arrow,x*1.52,y*1.48,0,0,side*(z+.006),side<0?Math.PI:0);for(const i of [-1,1])box(root,edge,.09,y*1.9,z*2.035,i*(x-.06));}box(root,steel,x*2.02,.08,z*2.02,0,y-.04);for(const i of [-1,1])box(root,led,.038,y*1.6,.035,i*x*.88,0,z+.02);
  }else if(kind==='gate'){
   const [x,y,z]=d.half;plate(root,x*2,y*2,z*2);for(const side of [-1,1]){const p=face(root,chevrons,x*1.66,y*1.52,0,0,side*(z+.013),side<0?Math.PI:0);if(d.side>0)p.scale.x=-1;}
   for(const s of [-1,1]){box(root,steel,.13,y*2,z*2+.05,s*(x-.07));box(root,led,.045,y*1.45,.045,s*(x-.18),0,z+.026);}
  }else if(kind==='hammer'){
   const [x,y,z]=d.half;const head=cyl(root,red,y,y,x*2,0,0,0,40);head.rotation.z=Math.PI/2;for(const s of [-1,1]){const a=cyl(root,steel,y*1.02,y*1.02,.16,s*(x-.08));a.rotation.z=Math.PI/2;const b=cyl(root,dark,y*.78,y*.78,.045,s*x);b.rotation.z=Math.PI/2;}const a=cyl(root,steel,.13,.17,3.0,0,1.5);box(root,edge,.29,.26,.27,0,2.95);
  }return root;
 }
 function support(kind,d){const root=new T.Group();if(kind==='hammer'){
  for(const s of [-1,1]){box(root,dark,.31,3.72,.42,s*5.15,1.86);box(root,edge,.39,.21,.76,s*5.15,.12);box(root,steel,.46,.37,.53,s*5.15,3.62);box(root,led,.08,.72,.07,s*5.15,2.85,.25);}
  box(root,edge,10.6,.37,.49,0,3.64);box(root,dark,1.0,.62,.78,0,3.64);cyl(root,steel,.24,.24,.56,0,3.64,0,24).rotation.x=Math.PI/2;
 }else if(kind==='block'){const [x,y,z]=d.half;box(root,dark,x*2.15,.09,z*2.15,0,-.045);for(const s of [-1,1])box(root,amber,.05,.025,z*1.95,s*x*1.05,0,0);}return root;}
 function billboard(accent=0xff291c){const root=new T.Group(),accentMat=std(accent,.15,.25,accent,1.7);const W=8.2,H=3.65;box(root,dark,W+.22,H+.22,.24,0,0,0);box(root,steel,W+.04,H+.04,.29);face(root,sign,W,H,0,0,.155);face(root,sign,W,H,0,0,-.155,Math.PI);
  for(const s of [-1,1]){box(root,edge,.18,H+.45,.37,s*(W/2+.08));box(root,accentMat,.055,H*.9,.05,s*(W/2+.19),0,.19);box(root,steel,.19,2.8,.22,s*2.8,-H/2-1.4);for(let i=0;i<6;i++)bolt(root,s*(W/2+.09),-H*.45+i*H*.18,.215);}
  for(const x of [-2.7,0,2.7]){box(root,black,.66,.32,.54,x,H/2+.17,.40);box(root,amber,.52,.06,.36,x,H/2+.005,.44);box(root,steel,.10,.24,.63,x,H/2+.18,.05);}
  return root;
 }
 return {model,billboard,support};
}
