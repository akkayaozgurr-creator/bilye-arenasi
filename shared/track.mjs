export const RADIUS=.38;
export const THEMES={
 neon:{name:'Neon Arena',sky:0x08091e,road:0x183a48,rail:0x42ead5,accent:0xff9552,radius:20,straight:149,grade:.105},
 nature:{name:'Doğa Yarışı',sky:0xb6d9dc,road:0xd7bb83,rail:0x705239,accent:0x788b62,radius:26,straight:135,grade:.105},
 ice:{name:'Buz Vadisi',sky:0x98c4da,road:0xb6d9e4,rail:0xe5fcff,accent:0x668cff,radius:23,straight:139,grade:.105},
 highway:{name:'Otoban',sky:0xaec7d6,road:0x4b4e50,rail:0x9ea6aa,accent:0xef701b,radius:28,straight:132,grade:.105},
 lava:{name:'Lav Fabrikası',sky:0x21131b,road:0x51404a,rail:0xff784a,accent:0xffce67,radius:18,straight:152,grade:.105}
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
const courseGrades={neon:.222,nature:.204,ice:.210,lava:.218,highway:.202};
export function grade(key,seed){
 return seed==null?THEMES[key].grade:courseGrades[key];
}
export function height(s,l=0,key='neon',seed=null){
 if(seed==null)return 90-s*grade(key,seed)+.009*l*l;
 const len=trackLength(key), fan=smooth((s-len+105)/65);
 // A gently banked course opens onto a crowned, wide finish apron.
 const cross=(1-fan)*(.0025*l*l+.021*l*Math.sin(s/19+(seed%37)))+fan*(.085*Math.cos(1.32*l+.48*Math.sin(s/12+seed%11))+.085*Math.max(0,Math.abs(l)-7.3)**2);
 const beyond=Math.max(0,s-len);
 let y=105-s*grade(key,seed)+cross+(grade(key,seed)+.025)*Math.max(0,beyond-1.5);
 const pits=obstacles(key,seed).pitZones.get(Math.floor(s/8));
 if(pits)for(const pit of pits){
   const d=((s-pit.s)/pit.length)**2+((l-pit.l)/pit.r)**2;
   if(d<1)y-=pit.depth*(1-d)**2;
 }
 return y;
}
function smooth(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);}
export function width(s=0,key='neon',seed=null){return 5.8+(seed==null?0:3.8*smooth((s-trackLength(key)+105)/74));}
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

const profiles={
 neon:{forms:['coil','fin','coil'],arms:10,stations:48},
 nature:{forms:['stone','stump','log'],arms:9,stations:48},
 ice:{forms:['crystal','iceSlab','iceBoulder'],arms:9,stations:50},
 lava:{forms:['basalt','slag','basalt'],arms:11,stations:49},
 highway:{forms:['cone','barrier','drum'],arms:0,stations:54}
};
const courseCache=new Map();
export function obstacles(key='neon',seed=null){
 if(seed===null)return {...legacyObstacles(key),pads:[],pits:[],pitZones:new Map()};
 const cacheKey=key+':'+seed;
 if(courseCache.has(cacheKey))return courseCache.get(cacheKey);
 const rng=randomStream(seed,key+':course'),between=(a,b)=>a+(b-a)*rng();
 const {forms,arms,stations}=profiles[key],len=trackLength(key);
 const bumpers=[],spinners=[],pads=[],pits=[],pitZones=new Map();
 for(let i=0;i<stations;i++){
   const s=24+i*(len-34)/stations+between(-1.5,1.5);
   const lanes=[-3.85,-1.28,1.28,3.85];
   for(let j=3;j>0;j--){const k=Math.floor(rng()*(j+1));[lanes[j],lanes[k]]=[lanes[k],lanes[j]];}
   const count=i%3===0?3:2;
   for(let j=0;j<count;j++){
     const kind=forms[Math.floor(rng()*forms.length)],r=between(.43,.76);
     const l=lanes[j]*width(s,key,seed)/5.8+between(-.28,.28),u=s+j*1.45;
     const o={s:u,l,r,kind,yaw:between(-Math.PI,Math.PI),h:r*1.5,top:r*.86,sides:14};
     if(['stone','iceBoulder','slag'].includes(kind))Object.assign(o,{sides:0,h:r*1.45});
     if(['barrier','iceSlab','fin'].includes(kind))Object.assign(o,{shape:'box',half:[between(.7,1.05),r*.64,.26]});
     if(kind==='log')Object.assign(o,{shape:'log',halfLength:between(.72,1.18),r:.30,h:.60});
     if(kind==='cone')Object.assign(o,{top:.07,h:1.14,sides:16});
     if(kind==='crystal')Object.assign(o,{top:.06,h:1.38,sides:5});
     if(kind==='basalt')o.sides=6;
     bumpers.push(o);
   }
   if(i%6===2)pads.push({id:i,s:s+5,l:lanes[3],halfWidth:1.05,halfLength:1.35,impulse:between(4.6,5.8)});
   if((key==='ice'||key==='nature'||key==='highway')&&i%4===1){
     const pit={s:s+4,l:lanes[3],length:2.65,r:1.55,depth:between(.22,.40)};
     pits.push(pit);
     for(let b=Math.floor((pit.s-pit.length)/8);b<=Math.floor((pit.s+pit.length)/8);b++){
       if(!pitZones.has(b))pitZones.set(b,[]);pitZones.get(b).push(pit);
     }
   }
 }
 for(let i=0;i<arms;i++)spinners.push({s:38+(i+.5)*(len-68)/arms,l:between(-3.1,3.1),length:between(1.05,1.72),speed:between(.4,.9)*(rng()<.5?-1:1),phase:between(0,6.28)});
 const layout={bumpers,spinners,pads,pits,pitZones};
 if(courseCache.size>=16)courseCache.delete(courseCache.keys().next().value);
 courseCache.set(cacheKey,layout);return layout;
}

export const BUMPERS=obstacles().bumpers,SPINNERS=obstacles().spinners;
export function section(s,key='neon'){const t=THEMES[key],a=t.straight,arc=t.radius*Math.PI;if(s<45)return 'Start rampası';if(s<a)return ({nature:'Orman patikası',highway:'Yol çalışması',ice:'Buz geçidi',lava:'Bazalt tarlası',neon:'Neon slalom'})[key];if(s<a+arc)return '180° U dönüşü';if(s<2*a+arc)return ({nature:'Dönen kütükler',highway:'Hız şeridi',ice:'Kırık buz',lava:'Döner çekiçler',neon:'Dönen kanatlar'})[key];if(s<2*a+2*arc)return 'İkinci U dönüşü';return 'Final düzlüğü';}
export function surface(key='neon',seed=null){
 const vertices=[],indices=[],tint=[],rows=Math.ceil((trackLength(key)+30)/(seed==null?2:1.12)),cols=seed==null?8:14;
 for(let i=0;i<=rows;i++){const s=-8+i*(trackLength(key)+30)/rows;for(let j=0;j<=cols;j++){const l=(j/cols*2-1)*width(s,key,seed);const p=world(s,l,0,key,seed);vertices.push(p.x,p.y,p.z);let shade=1;for(const pit of obstacles(key,seed).pitZones.get(Math.floor(s/8))||[]){const d=((s-pit.s)/pit.length)**2+((l-pit.l)/pit.r)**2;if(d<1)shade-=.58*(1-d);}tint.push(shade);}}
 for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const a=i*(cols+1)+j,b=a+cols+1;indices.push(a,a+1,b,b,a+1,b+1);}
 // Solid side walls share exactly the same visible and physical triangles.
 for(const side of [-1,1])for(let i=0;i<rows;i++){
 const s=-8+i*(trackLength(key)+30)/rows,e=-8+(i+1)*(trackLength(key)+30)/rows,n=vertices.length/3;
 for(const [u,h]of [[s,0],[e,0],[s,1.6],[e,1.6]]){const p=world(u,side*width(u,key,seed),h,key,seed);vertices.push(p.x,p.y,p.z);}
 indices.push(n,n+1,n+2,n+1,n+3,n+2);
 }
 return{vertices,indices,tint};
}
export function hash(text){let h=2166136261;for(const c of String(text)){h^=c.codePointAt(0);h=Math.imul(h,16777619);}return h>>>0;}
export function clean(text,max=64){return Array.from(String(text??'').replace(/[\p{Cc}\p{Cf}]/gu,'').trim()).slice(0,max).join('');}
