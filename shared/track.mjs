export const RADIUS=.38;
export const THEMES={
 neon:{name:'Neon Arena',sky:0x08091e,road:0x183a48,rail:0x42ead5,accent:0xff9552,radius:20,straight:149,grade:.105},
 nature:{name:'Doğa Yarışı',sky:0xb6d9dc,road:0xd7bb83,rail:0x705239,accent:0x788b62,radius:26,straight:135,grade:.105},
 ice:{name:'Buz Vadisi',sky:0x98c4da,road:0xb6d9e4,rail:0xe5fcff,accent:0x668cff,radius:23,straight:139,grade:.105},
 highway:{name:'Otoban',sky:0xaec7d6,road:0x4b4e50,rail:0x9ea6aa,accent:0xef701b,radius:28,straight:132,grade:.105},
 lava:{name:'Lav Fabrikası',sky:0x21131b,road:0x51404a,rail:0xff784a,accent:0xffce67,radius:18,straight:152,grade:.105},
 desert:{name:'Çöl Kanyonu',sky:0xe8c99a,road:0xd9b27a,rail:0xa5683a,accent:0xc8641e,radius:30,straight:150,grade:.105},
 candy:{name:'Şeker Diyarı',sky:0xffc9e6,road:0xffa6cf,rail:0xffffff,accent:0xff4f9a,radius:16,straight:128,grade:.105},
 moon:{name:'Ay Yüzeyi',sky:0x05060d,road:0x8a8d94,rail:0x9ec5ff,accent:0xffa24a,radius:24,straight:140,grade:.105,gravity:4.9},
 port:{name:'Liman Konteyner',sky:0x9fb6c8,road:0x5f666b,rail:0xe9b23a,accent:0xe5532d,radius:22,straight:138,grade:.105},
 citygp:{name:'Gece Şehir GP',sky:0x050716,road:0x1b2028,rail:0x29f0ff,accent:0xff3366,radius:22,straight:146,grade:.104},
 desertgp:{name:'Çöl Işıkları GP',sky:0x20142b,road:0x413631,rail:0xffbf5a,accent:0x3fd3ff,radius:30,straight:134,grade:.102},
 mountaingp:{name:'Dağ Zirvesi GP',sky:0x9fc7dd,road:0x343d42,rail:0xdde9ee,accent:0xff4e35,radius:18,straight:154,grade:.118},
 marinagp:{name:'Sahil Marina GP',sky:0x07182a,road:0x2a313b,rail:0x4fdcff,accent:0xffd05a,radius:24,straight:142,grade:.104},
 forestgp:{name:"Orman Köprüleri GP",sky:0x668b7b,road:0x414c43,rail:0xb8dfc0,accent:0xffb353,radius:25,straight:145,grade:.105},
 glaciergp:{name:"Buzul Geçidi GP",sky:0x9cc8e8,road:0x778da0,rail:0xb8f4ff,accent:0x3479ed,radius:24,straight:146,grade:.105},
 volcanogp:{name:"Volkan Krateri GP",sky:0x37232b,road:0x413638,rail:0xff713a,accent:0xffc35b,radius:20,straight:153,grade:.105},
 highwaygp:{name:"Gün Batımı Otoyol GP",sky:0xe7a27b,road:0x454449,rail:0xe6d3b9,accent:0xffa53b,radius:29,straight:148,grade:.105},
 lunargp:{name:"Ay Üssü GP",sky:0x10162b,road:0x59616d,rail:0x7cecff,accent:0xf3a662,radius:26,straight:143,grade:.105},
 dockgp:{name:"Endüstriyel Liman GP",sky:0x8196a8,road:0x39434a,rail:0xf7c95b,accent:0xe86838,radius:23,straight:147,grade:.105},
housegp:{name:"Malikâne GP",sky:0xb99d7e,road:0xb99d7e,rail:0xd9e1df,accent:0xe9a64e,radius:24,straight:144,grade:.105},
museumgp:{name:"Sanat Müzesi GP",sky:0xc8c0ab,road:0xc8c0ab,rail:0xd9e1df,accent:0xe9a64e,radius:25,straight:147,grade:.105},
airportgp:{name:"Havalimanı GP",sky:0x899aa4,road:0x899aa4,rail:0xd9e1df,accent:0xe9a64e,radius:26,straight:150,grade:.105},
metrogp:{name:"Metro İstasyonu GP",sky:0x43566d,road:0x43566d,rail:0xd9e1df,accent:0xe9a64e,radius:27,straight:153,grade:.105},
factorygp:{name:"Robot Fabrikası GP",sky:0x7d8188,road:0x7d8188,rail:0xd9e1df,accent:0xe9a64e,radius:28,straight:144,grade:.105},
gardengp:{name:"Botanik Bahçe GP",sky:0x79936a,road:0x79936a,rail:0xd9e1df,accent:0xe9a64e,radius:24,straight:147,grade:.105},
aquariumgp:{name:"Okyanus Akvaryumu GP",sky:0x357d91,road:0x357d91,rail:0xd9e1df,accent:0xe9a64e,radius:25,straight:150,grade:.105},
stadiumgp:{name:"Şampiyonluk Stadyumu GP",sky:0x51775b,road:0x51775b,rail:0xd9e1df,accent:0xe9a64e,radius:26,straight:153,grade:.105},
canyongp:{name:"Kızıl Kanyon GP",sky:0xc18b65,road:0xc18b65,rail:0xd9e1df,accent:0xe9a64e,radius:27,straight:144,grade:.105},
hotelgp:{name:"Lüks Resort GP",sky:0xd3c3a9,road:0xd3c3a9,rail:0xd9e1df,accent:0xe9a64e,radius:28,straight:147,grade:.105}
};
export const GP_KEYS=Object.freeze(Object.keys(THEMES).filter(k=>k.endsWith('gp')));
export const LEGACY_GP={neon:'citygp',nature:'forestgp',ice:'glaciergp',lava:'volcanogp',highway:'highwaygp',desert:'desertgp',candy:'citygp',moon:'lunargp',port:'dockgp'};
export function trackLength(key='neon'){const t=THEMES[key];return t.straight*3+Math.PI*t.radius*2;}
export const LENGTH=trackLength();
// Arc-length parameterized straights and semicircles: continuous tangent through real 180° turns.
const gpPlans={
 citygp:[[42,0],[29,68],[46,-108],[33,66],[29,0],[67,153],[30,0],[38,-76],[39,58],[57,-153],[28,0],[35,69],[36,-67],[54,0]],
 desertgp:[[72,0],[54,47],[65,-84],[40,30],[84,158],[72,0],[41,48],[63,-139],[59,-34],[58,0]],
 mountaingp:[[38,0],[32,50],[42,-94],[64,166],[38,0],[68,-168],[37,43],[36,-72],[64,164],[31,0],[37,-60],[52,0]],
 marinagp:[[42,0],[44,-75],[43,102],[42,-52],[71,-151],[39,0],[38,65],[75,145],[32,0],[51,-105],[40,65],[39,0]],
 forestgp:[[53,0],[45,82],[42,-115],[36,38],[78,157],[44,0],[39,-61],[42,96],[68,-151],[43,44],[60,0]],
 glaciergp:[[56,0],[47,-91],[36,56],[66,-161],[50,0],[34,54],[45,-83],[75,165],[48,0],[39,-64],[54,0]],
 volcanogp:[[43,0],[56,126],[39,-70],[43,49],[64,150],[40,0],[42,-105],[38,78],[68,-166],[46,0],[46,57],[48,0]],
 highwaygp:[[98,0],[46,-48],[58,80],[77,-150],[92,0],[37,44],[49,-69],[75,153],[88,0]],
 lunargp:[[50,0],[43,66],[64,155],[45,0],[44,-98],[42,67],[64,-160],[42,0],[49,105],[42,-76],[51,0]],
 dockgp:[[55,0],[37,-76],[44,107],[37,-48],[68,-161],[38,0],[40,-58],[43,89],[70,155],[40,0],[45,-85],[52,0]],
housegp:[[54,0],[39,85],[41,-90],[46,86],[65,153],[42,0],[41,-92],[42,80],[62,-154],[45,0],[43,75],[50,0]],
museumgp:[[44,0],[47,-68],[39,110],[44,-75],[64,-155],[50,0],[52,110],[38,-62],[70,160],[43,-48],[54,0]],
airportgp:[[100,0],[49,59],[46,-87],[69,152],[81,0],[47,73],[64,-150],[47,-64],[70,0]],
metrogp:[[61,0],[45,-70],[66,-155],[45,0],[42,90],[45,-86],[64,153],[47,0],[46,-99],[43,78],[58,0]],
factorygp:[[47,0],[41,92],[38,-96],[47,-70],[67,153],[52,0],[45,92],[38,-90],[69,-151],[42,62],[49,0]],
gardengp:[[42,0],[46,68],[42,-100],[49,63],[71,-154],[47,0],[41,-68],[48,99],[66,155],[44,-73],[53,0]],
aquariumgp:[[58,0],[48,-94],[43,69],[72,153],[45,0],[38,-56],[45,106],[63,-152],[44,56],[42,-66],[56,0]],
stadiumgp:[[86,0],[69,155],[59,0],[42,-74],[43,104],[69,-155],[62,0],[45,82],[40,-79],[68,0]],
canyongp:[[44,0],[55,-112],[43,76],[67,-155],[43,0],[45,82],[42,-106],[66,155],[46,0],[44,-57],[43,70],[45,0]],
hotelgp:[[54,0],[46,79],[44,-103],[69,155],[47,0],[43,-74],[45,94],[70,-153],[43,0],[47,81],[54,0]]
};
function advance(part,d){
 const {x,z,angle,k}=part,a=angle+k*d,tx=Math.sin(a),tz=-Math.cos(a);
 return {x:x+(k?(Math.cos(angle)-Math.cos(a))/k:d*tx),z:z+(k?(Math.sin(angle)-Math.sin(a))/k:d*tz),tx,tz,nx:-tz,nz:tx,k};
}
const gpRoutes=new Map();
for(const [key,plan] of Object.entries(gpPlans)){
 const scale=trackLength(key)/plan.reduce((sum,[length])=>sum+length,0);
 let x=0,z=0,angle=0,start=0;
 gpRoutes.set(key,plan.map(([distance,degrees])=>{
  const length=distance*scale,turn=degrees*Math.PI/180,part={x,z,angle,start,length,k:turn/length};
  const end=advance(part,length);x=end.x;z=end.z;start+=length;angle+=turn;
  return part;
 }));
}
export function frame(s,key='neon'){
 const parts=gpRoutes.get(key);
 if(parts){const p=parts.find(p=>s<p.start+p.length)||parts.at(-1);return advance(p,s-p.start);}
 const {straight:a,radius:r}=THEMES[key],arc=Math.PI*r;
 let x=0,z=0,tx=0,tz=-1,k=0;
 if(s<=a){z=-s;}
 else if(s<=a+arc){const u=(s-a)/r;x=r-r*Math.cos(u);z=-a-r*Math.sin(u);tx=Math.sin(u);tz=-Math.cos(u);k=1/r;}
 else if(s<=2*a+arc){x=2*r;z=-a+s-a-arc;tx=0;tz=1;}
 else if(s<=2*a+2*arc){const u=(s-2*a-arc)/r;x=3*r-r*Math.cos(u);z=r*Math.sin(u);tx=Math.sin(u);tz=Math.cos(u);k=-1/r;}
 else{x=4*r;z=-(s-2*a-2*arc);tx=0;tz=-1;}
 return {x,z,tx,tz,nx:-tz,nz:tx,k};
}
const courseGrades={neon:.222,nature:.204,ice:.210,lava:.218,highway:.202,desert:.205,candy:.212,moon:.315,port:.205,citygp:.214,desertgp:.198,mountaingp:.226,marinagp:.206,forestgp:0.205,glaciergp:0.212,volcanogp:0.222,highwaygp:0.2,lunargp:0.226,dockgp:0.208,housegp:0.203,museumgp:0.207,airportgp:0.211,metrogp:0.215,factorygp:0.219,gardengp:0.203,aquariumgp:0.207,stadiumgp:0.211,canyongp:0.215,hotelgp:0.219};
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
 highway:{forms:['cone','barrier','drum'],arms:0,stations:54},
 // Yeni parkurlar: çukur (pit), hız bandı (pad) ve slalom kapısı (gate) sıklığı parkura göre ayarlanır.
 desert:{forms:['cactus','sandstone','pillar'],arms:8,stations:48,padEvery:5,padImpulse:[5.0,6.2],pit:{every:3,length:[3,4.2],r:[1.7,2.4],depth:[.24,.46]}},
 candy:{forms:['gumdrop','lolli','gumdrop'],arms:10,stations:50,padEvery:6,gate:{every:6,kind:'wafer',cover:.5}},
 moon:{forms:['moonrock','moonrock','spire'],arms:6,stations:46,padEvery:5,padImpulse:[4.4,5.4],pit:{every:2,length:[3.2,4.4],r:[2,3],depth:[.4,.8]}},
 port:{forms:['container','drum','cone'],arms:9,stations:50,padEvery:6,gate:{every:5,kind:'container',cover:.5}},
 citygp:{forms:['barrier','drum','cone'],arms:8,stations:56},
 desertgp:{forms:['stone','cone','basalt'],arms:6,stations:50},
 mountaingp:{forms:['stone','log','barrier'],arms:7,stations:52},
 marinagp:{forms:['barrier','drum','fin'],arms:8,stations:54},
 forestgp:{forms:["log", "stone", "barrier"],arms:8,stations:53},
 glaciergp:{forms:["iceSlab", "crystal", "iceBoulder"],arms:8,stations:51},
 volcanogp:{forms:["basalt", "slag", "barrier"],arms:10,stations:55},
 highwaygp:{forms:["cone", "barrier", "drum"],arms:5,stations:52},
 lunargp:{forms:["moonrock", "spire", "fin"],arms:7,stations:49},
 dockgp:{forms:["container", "drum", "cone"],arms:8,stations:54},
housegp:{forms:["log","barrier","drum"],arms:6,stations:49},
museumgp:{forms:["stone","pillar","barrier"],arms:7,stations:50},
airportgp:{forms:["cone","barrier","container"],arms:8,stations:51},
metrogp:{forms:["drum","fin","barrier"],arms:9,stations:52},
factorygp:{forms:["drum","container","barrier"],arms:6,stations:53},
gardengp:{forms:["stone","log","stump"],arms:7,stations:49},
aquariumgp:{forms:["stone","iceSlab","fin"],arms:8,stations:50},
stadiumgp:{forms:["cone","barrier","drum"],arms:9,stations:51},
canyongp:{forms:["sandstone","basalt","stone"],arms:6,stations:52},
hotelgp:{forms:["stone","barrier","cone"],arms:7,stations:53}
};
const courseCache=new Map();
export function obstacles(key='neon',seed=null){
 if(seed===null)return {...legacyObstacles(key),pads:[],pits:[],pitZones:new Map()};
 const cacheKey=key+':'+seed;
 if(courseCache.has(cacheKey))return courseCache.get(cacheKey);
 const rng=randomStream(seed,key+':course'),between=(a,b)=>a+(b-a)*rng();
 const profile=profiles[key],{forms}=profile,len=trackLength(key),premium=key.endsWith("gp"),stations=premium?2*Math.round(profile.stations*.29):profile.stations,arms=premium?0:profile.arms;
 const bumpers=[],spinners=[],pads=[],pits=[],pitZones=new Map();
 for(let i=0;i<stations;i++){
   const s=24+i*(len-34)/stations+between(-1.5,1.5);
   const lanes=[-3.85,-1.28,1.28,3.85];
   for(let j=3;j>0;j--){const k=Math.floor(rng()*(j+1));[lanes[j],lanes[k]]=[lanes[k],lanes[j]];}
   const count=premium?1:(i%3===0?3:2);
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
     if(kind==='cactus')Object.assign(o,{top:r*.62,h:r*3.1,sides:10});
     if(kind==='sandstone')Object.assign(o,{sides:0,h:r*1.5});
     if(kind==='pillar')Object.assign(o,{top:r*.8,h:r*2.6,sides:8});
     if(kind==='gumdrop')Object.assign(o,{sides:0,h:r*1.35,tint:Math.floor(rng()*3)});
     if(kind==='lolli')Object.assign(o,{top:r*.34,h:r*2.5,sides:14});
     if(kind==='moonrock')Object.assign(o,{sides:0,h:r*1.4});
     if(kind==='spire')Object.assign(o,{top:.05,h:1.6,sides:6});
     if(kind==='container'){
       // Kenar duvarla arasında bilyeyi kıskaca alacak dar aralık kalmasın: konteyner içe çekilir.
       const half=[between(.7,1.0),.58,.42],lim=width(o.s,key,seed)-1.45-half[0];
       Object.assign(o,{shape:'box',half,tint:Math.floor(rng()*3),l:Math.sign(o.l)*Math.min(Math.abs(o.l),lim)});
     }
     bumpers.push(o);
   }
   if(i%(profile.padEvery||6)===2)pads.push({id:i,s:s+5,l:lanes[3],halfWidth:1.05,halfLength:1.35,impulse:between(...(profile.padImpulse||[4.6,5.8]))});
   if(!premium&&profile.gate&&i%profile.gate.every===profile.gate.every-1){
     // Slalom kapısı: kenardan içe uzanan açılı duvar, boşluğa doğru yönlendirir; sırayla sağ/sol.
     const g=profile.gate,gs=s+8,w=width(gs,key,seed),side=Math.floor(i/g.every)%2?1:-1,cover=2*w*g.cover,tilt=.8,f=frame(gs,key);
     const dx=-side*f.nx+tilt*f.tx,dz=-side*f.nz+tilt*f.tz,half=(g.kind==='container'?[1,.62,.5]:[1,.5,.26]);
     half[0]=cover/2*Math.sqrt(1+tilt*tilt)+.1;
     bumpers.push({s:gs,l:side*(w-cover/2),r:.5,kind:g.kind,yaw:Math.atan2(-dz,dx),h:half[1]*2,top:.5,sides:0,shape:'box',half,gate:true,tint:i%3});
   }
   const pc=profile.pit;
   if(((['ice','nature','highway'].includes(key)||key.endsWith('gp'))&&i%4===1)||(pc&&i%pc.every===1)){
     const pit=pc?{s:s+4,l:lanes[3],length:between(...pc.length),r:between(...pc.r),depth:between(...pc.depth)}:{s:s+4,l:lanes[3],length:2.65,r:1.55,depth:between(.22,.40)};
     pits.push(pit);
     for(let b=Math.floor((pit.s-pit.length)/8);b<=Math.floor((pit.s+pit.length)/8);b++){
       if(!pitZones.has(b))pitZones.set(b,[]);pitZones.get(b).push(pit);
     }
   }
 }
 for(let i=0;i<arms;i++)spinners.push({s:38+(i+.5)*(len-68)/arms,l:between(-3.1,3.1),length:between(1.05,1.72),speed:between(.4,.9)*(rng()<.5?-1:1),phase:between(0,6.28)});
 const mechanisms=premium?premiumMechanisms(key):[];
 const layout={bumpers,spinners,pads,pits,pitZones,mechanisms};
 if(courseCache.size>=16)courseCache.delete(courseCache.keys().next().value);
 courseCache.set(cacheKey,layout);return layout;
}

export const BUMPERS=obstacles().bumpers,SPINNERS=obstacles().spinners;
export function section(s,key='neon'){const t=THEMES[key],a=t.straight,arc=t.radius*Math.PI;if(gpRoutes.has(key)){const parts=gpRoutes.get(key),p=parts.find(p=>s<p.start+p.length)||parts.at(-1);return s<40?'Start rampası':s>trackLength(key)-45?'Final düzlüğü':Math.abs(p.k)<.001?'Hız düzlüğü':Math.abs(p.k*p.length)>2.2?'Keskin U dönüşü':'Teknik viraj';}if(s<45)return 'Start rampası';if(s<a)return ({nature:'Orman patikası',highway:'Yol çalışması',ice:'Buz geçidi',lava:'Bazalt tarlası',neon:'Neon slalom',desert:'Kum tepeleri',candy:'Şeker patikası',moon:'Krater tarlası',port:'Konteyner koridoru',citygp:'Şehir içi düzlüğü',desertgp:'Çöl düzlükleri',mountaingp:'Tırmanış sektörü',marinagp:'Marina sahili'})[key];if(s<a+arc)return '180° U dönüşü';if(s<2*a+arc)return ({nature:'Dönen kütükler',highway:'Hız şeridi',ice:'Kırık buz',lava:'Döner çekiçler',neon:'Dönen kanatlar',desert:'Kaya geçidi',candy:'Çikolata slalomu',moon:'Düşük yerçekimi',port:'Vinç hattı',citygp:'Pit yolu şikanı',desertgp:'Projektör virajı',mountaingp:'Tünel ve köprü',marinagp:'Liman şikanı'})[key];if(s<2*a+2*arc)return 'İkinci U dönüşü';return 'Final düzlüğü';}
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

export function premiumMechanisms(key){const len=trackLength(key),out=[];for(const [i,t] of [.085,.19,.29,.40,.51,.62,.73,.85].entries()){const s=len*t,kind=['spinner','block','gate','hammer','spinner','block','gate','hammer'][i];if(kind==='spinner')out.push({kind,s,l:0,half:[2.05,.23,.23],phase:.7});if(kind==='block')for(let j=0;j<3;j++)out.push({kind,s,l:(j-1)*1.95,half:[.69,.99,.43],phase:j*1.6});if(kind==='gate')for(const side of [-1,1])out.push({kind,s,l:side*3.5,side,half:[1.45,.63,.24],phase:.4});if(kind==='hammer')out.push({kind,s,l:0,half:[.64,.52,.52],phase:1.2});}return out;}
export function mechanismPose(o,key,seed,time){const f=frame(o.s,key);let l=o.l,h=o.half[1],yaw=Math.atan2(-f.tx,-f.tz);if(o.kind==='spinner'){yaw=time*.62+o.phase;h=.5;}else if(o.kind==='block'){h=-.89+1.92*(.5+.5*Math.sin(time*1.28+o.phase));}else if(o.kind==='gate'){l=o.side*(3.92-.83*(.5+.5*Math.sin(time*1.3+o.phase)));}else if(o.kind==='hammer'){const angle=.73*Math.sin(time*1.15+o.phase);l=3.0*Math.sin(angle);h=3.64-3*Math.cos(angle);return {...world(o.s,l,h,key,seed),yaw,roll:angle};}return {...world(o.s,l,h,key,seed),yaw,roll:0};}
