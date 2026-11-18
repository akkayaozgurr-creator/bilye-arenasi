export const RADIUS=.38;
export const THEMES={
 neon:{name:'Neon Arena',sky:0x07131d,road:0x183a48,rail:0x42ead5,accent:0xff9552,radius:20,straight:170,grade:.105},
 nature:{name:'Doğa Yarışı',sky:0xb6d9dc,road:0xd7bb83,rail:0x705239,accent:0x788b62,radius:26,straight:155,grade:.105},
 ice:{name:'Buz Vadisi',sky:0x98c4da,road:0xb6d9e4,rail:0xe5fcff,accent:0x668cff,radius:23,straight:160,grade:.105},
 lava:{name:'Lav Fabrikası',sky:0x21131b,road:0x51404a,rail:0xff784a,accent:0xffce67,radius:18,straight:175,grade:.105}
};
export function trackLength(key='neon'){const t=THEMES[key];return t.straight*3+Math.PI*t.radius*2;}
export const LENGTH=trackLength();
// Arc-length parameterized straights and semicircles: continuous tangent through real 180° turns.
export function frame(s,key='neon'){
 const {straight:a,radius:r}=THEMES[key],arc=Math.PI*r;
 let x=0,z=0,tx=0,tz=-1,k=0;
 if(s<=a){z=-s;}
 else if(s<=a+arc){const u=(s-a)/r;x=r-r*Math.cos(u);z=-a-r*Math.sin(u);tx=Math.sin(u);tz=-Math.cos(u);k=1/r;}
 else if(s<=2*a+arc){x=2*r;z=-a+s-a-arc;tx=0;tz=1;}
 else if(s<=2*a+2*arc){const u=(s-2*a-arc)/r;x=3*r-r*Math.cos(u);z=r*Math.sin(u);tx=Math.sin(u);tz=Math.cos(u);k=-1/r;}
 else{x=4*r;z=-(s-2*a-2*arc);tx=0;tz=-1;}
 return {x,z,tx,tz,nx:-tz,nz:tx,k};
}
const courseGrades={neon:.148,nature:.14,ice:.128,lava:.14};
export function grade(key,seed){
 return seed==null?THEMES[key].grade:courseGrades[key];
}
export function height(s,l=0,key='neon',seed=null){
 const summit=seed==null?90:105;
 return summit-s*grade(key,seed)+.009*l*l;
}
export function width(){return 5.8;}
export function world(s,l=0,lift=0,key='neon',seed=null){const f=frame(s,key);return{x:f.x+f.nx*l,y:height(s,l,key,seed)+lift,z:f.z+f.nz*l};}
export function project(pos,hint=0,key='neon'){
 let s=hint;
 for(let i=0;i<3;i++){
   const f=frame(s,key), dx=pos.x-f.x, dz=pos.z-f.z;
   const lateral=dx*f.nx+dz*f.nz;
   const correction=(dx*f.tx+dz*f.tz)/Math.max(.55,1-f.k*lateral);
   s+=Math.max(-8,Math.min(8,correction));
   if(Math.abs(correction)<.0001)break;
 }
 const f=frame(s,key);
 return {s,l:(pos.x-f.x)*f.nx+(pos.z-f.z)*f.nz};
}
function legacyObstacles(key='neon'){
 const t=THEMES[key],len=trackLength(key),bumpers=[],spinners=[];
 for(let i=0;i<22;i++){const s=48+i*(len-100)/22;const l=[-3.7,2.8,-1.4,3.8,0,-2.8][(i+(key==='nature'?2:0))%6];bumpers.push({s,l,r:i%4===0?1.05:.7});}
 for(let i=0;i<4;i++)spinners.push({s:100+i*(len-160)/4,l:i%2?2:-2,length:key==='nature'?1.8:2.3,speed:(i%2?-.45:.4)});
 return{bumpers,spinners};
}
// Independent streams keep the starting grid independent of the obstacle generator.
export function randomStream(seed, stream) {
  let state = hash(String(seed) + ':' + stream);
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ state >>> 15, state | 1);
    value ^= value + Math.imul(value ^ value >>> 7, value | 61);
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
  };
}

const profiles = {
  neon:   {kind:'coil',    count:37, arms:7, sides:16, top:.88, height:.95},
  nature: {kind:'stone',   count:34, arms:6, sides:0,  top:1,   height:1},
  ice:    {kind:'crystal', count:41, arms:5, sides:5,  top:.22, height:1.7},
  lava:   {kind:'basalt',  count:36, arms:8, sides:6,  top:.68, height:1.25}
};

export function obstacles(key='neon', seed=null) {
  if (seed===null) return {...legacyObstacles(key),pads:[]};
  const rng=randomStream(seed, key + ':course');
  const between=(a,b)=>a+(b-a)*rng();
  const profile=profiles[key], bumpers=[], spinners=[], pads=[];
  // Separate stations leave a clear route beside every obstacle and pad.
  const stations=[
    ...Array(profile.count).fill('bumper'),
    ...Array(profile.arms).fill('arm'),
    ...Array(8).fill('pad')
  ];
  for(let i=stations.length-1;i>0;i--){
    const j=Math.floor(rng()*(i+1));
    [stations[i],stations[j]]=[stations[j],stations[i]];
  }
  const spacing=(trackLength(key)-62)/stations.length;
  stations.forEach((type,i)=>{
    const s=32+(i+between(.1,.8))*spacing, l=between(-4.1,4.1);
    if(type==='pad'){
      pads.push({id:i,s,l,halfWidth:between(.78,1.25),halfLength:1.65,impulse:between(1.8,2.8)});
    }else if(type==='arm'){
      spinners.push({s,l:l*.68,length:between(1.25,2.15),speed:between(.35,.85)*(rng()<.5?-1:1),phase:between(0,Math.PI*2)});
    }else{
      const r=between(.56,.95);
      bumpers.push({s,l,r,kind:profile.kind,sides:profile.sides,top:r*profile.top,h:r*profile.height,yaw:between(0,Math.PI*2)});
    }
  });
  return {bumpers,spinners,pads};
}

export const BUMPERS=obstacles().bumpers,SPINNERS=obstacles().spinners;
export function section(s,key='neon'){const t=THEMES[key],a=t.straight,arc=t.radius*Math.PI;if(s<45)return 'Start rampası';if(s<a)return key==='nature'?'Kaya bahçesi':'Neon slalom';if(s<a+arc)return '180° U dönüşü';if(s<2*a+arc)return key==='nature'?'Dönen kütükler':'Dönen kanatlar';if(s<2*a+2*arc)return 'İkinci U dönüşü';return 'Final düzlüğü';}
export function surface(key='neon',seed=null){
 const vertices=[],indices=[],rows=Math.ceil((trackLength(key)+30)/2),cols=8;
 for(let i=0;i<=rows;i++){const s=-8+i*(trackLength(key)+30)/rows;for(let j=0;j<=cols;j++){const l=(j/cols*2-1)*width(s);const p=world(s,l,0,key,seed);vertices.push(p.x,p.y,p.z);}}
 for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const a=i*(cols+1)+j,b=a+cols+1;indices.push(a,a+1,b,b,a+1,b+1);}
 // Solid side walls share exactly the same visible and physical triangles.
 for(const side of [-1,1])for(let i=0;i<rows;i++){
 const s=-8+i*(trackLength(key)+30)/rows,e=-8+(i+1)*(trackLength(key)+30)/rows,n=vertices.length/3;
 for(const [u,h]of [[s,0],[e,0],[s,1.6],[e,1.6]]){const p=world(u,side*width(u),h,key,seed);vertices.push(p.x,p.y,p.z);}
 indices.push(n,n+1,n+2,n+1,n+3,n+2);
 }
 return{vertices,indices};
}
export function hash(text){let h=2166136261;for(const c of String(text)){h^=c.codePointAt(0);h=Math.imul(h,16777619);}return h>>>0;}
export function clean(text,max=64){return Array.from(String(text??'').replace(/[\p{Cc}\p{Cf}]/gu,'').trim()).slice(0,max).join('');}
