import test from 'node:test';
import assert from 'node:assert/strict';
import { Race } from '../shared/race.mjs';
import {Physics} from '../shared/physics.mjs';
import {world,trackLength,frame} from '../shared/track.mjs';
import { normalizeGift } from '../lib/tiktok.mjs';
const user=(id='u1')=>({id,name:'İpek '+id});
function giftRace(){
  const race=new Race();
  race.entryMode='gift';
  return race;
}
test('one marble per user, repeated gifts and packet retransmissions',()=>{
  const r=giftRace();
  assert.equal(r.gift(user(),'a').status,'joined');
  assert.equal(r.gift(user(),'a').status,'duplicate');
  assert.equal(r.gift(user(),'b').status,'existing');
  assert.equal(r.active.length,1);assert.equal(r.queue.length,0);
});
test('gift series only admits on confirmed completion; legacy and nested payloads',()=>{
  const d={uniqueId:'ada',giftType:1,repeatCount:99,repeatEnd:false,msgId:'123'};
  assert.equal(normalizeGift(d),null);
  const g=normalizeGift({...d,repeatEnd:true},'room');
  assert.equal(g.user.name,'ada');assert.equal(g.count,99);
  const nested=normalizeGift({user:{userId:'900',uniqueId:'ada'},gift:{type:1,id:'5655'},repeatEnd:1,groupId:'g'},'room');
  assert.equal(nested.user.id,'uid:900');
  assert.equal(normalizeGift({}),null);
  assert.equal(normalizeGift({uniqueId:'ada',gift:{type:1}}),null);
});
test('countdown locks roster; active users cannot also queue; overflow is retained',()=>{
  const r=giftRace();
  for(let i=0;i<101;i++)r.gift(user('u'+i),'event'+i);
  assert.equal(r.active.length,100);assert.equal(r.queue.length,1);
  r.start();
  assert.equal(r.gift(user('late'),'late').status,'queued');
  assert.equal(r.gift(user('u1'),'extra').status,'existing');
  assert.equal(r.queue.length,2);
});
test('comments and votes never create marbles; one vote per user',()=>{
  const r=giftRace();r.chat(user(),'hello');r.chat(user(),'!lav');r.chat(user(),'!buz');
  assert.equal(r.active.length,0);assert.equal(r.votes.volcanogp,0);assert.equal(r.votes.glaciergp,1);
});
test('saved admission dedup and exact race state survive restart',()=>{
  const r=giftRace();r.gift(user(),'same');r.start();r.begin();for(let i=0;i<600;i++)r.step(1/120);
  const copy=new Race(JSON.parse(JSON.stringify(r.save())));
  assert.equal(copy.gift(user(),'same').status,'duplicate');
  assert.deepEqual(copy.active,r.active);assert.equal(copy.time,r.time);
  for(let i=0;i<120;i++){r.step(1/120);copy.step(1/120);}
  for(let i=0;i<r.active.length;i++){assert.ok(Math.abs(copy.active[i].s-r.active[i].s)<.05);assert.ok(Math.abs(copy.active[i].l-r.active[i].l)<.05);}
});
test('extra gifts do not change physical state or grid',()=>{
  const a=giftRace(),b=giftRace();b.seed=a.seed;
  for(let i=0;i<9;i++){a.gift(user('u'+i),'a'+i);b.gift(user('u'+i),'a'+i);}
  for(let i=0;i<100;i++)a.gift(user('u3'),'bonus'+i);
  a.start();a.begin();b.start();b.begin();
  for(let i=0;i<1200;i++){a.step(1/120);b.step(1/120);}
  assert.deepEqual(a.active,b.active);
});
test('3D sphere collisions exchange momentum; a separated lane passes untouched',()=>{
 const r=giftRace();for(const id of ['a','b','c'])r.gift(user(id),id);r.begin();
 // Isolate sphere-to-sphere impulses on the unobstructed start straight.
 const [a,b,c]=r.active;for(const [p,l,v]of [[a,-.4,2],[b,.4,-2],[c,4,0]]){const body=r.physics.bodies.get(p.id),pos=world(17,l,.4,r.theme,r.seed);body.position.set(pos.x,pos.y,pos.z);body.velocity.set(v,0,0);p.s=17;p.l=l;}
 for(let i=0;i<10;i++)r.step(1/120);
 assert.ok(a.velocity[0]<0);assert.ok(b.velocity[0]>0);assert.ok(Math.abs(c.velocity[0])<.15);
});
test('obstacles only deflect contacting marbles',()=>{
 const players=[{id:'hit',s:44,l:-3.7,finish:null,best:44,stuck:0,rescues:0},{id:'miss',s:44,l:3,finish:null,best:44,stuck:0,rescues:0}];
 const physics=new Physics(players);for(const p of players)physics.bodies.get(p.id).velocity.set(0,0,-5);
 for(let i=0;i<240;i++)physics.step(1/120,players,i/120,()=>{});
 assert.ok(players[1].s>players[0].s+1,'clear lane keeps its momentum');
});
test('all 100 players have distinct colors, including after queue promotion',()=>{
 const r=giftRace();for(let i=0;i<200;i++)r.gift(user('u'+i),'e'+i);
 assert.equal(new Set(r.active.map(p=>p.color)).size,100);r.begin();r.end();r.next();assert.equal(new Set(r.active.map(p=>p.color)).size,100);
});
test('real U turns reverse heading; tracks have different geometry',()=>{
 assert.ok(frame(0).tz<0);assert.ok(frame(260).tz>0);assert.notEqual(trackLength('neon'),trackLength('nature'));
});
test('tenth finisher ends race; fewer than ten waits for all',()=>{
 for(const n of [3,32]){const r=giftRace();for(let i=0;i<n;i++)r.gift(user('u'+i),'e'+i);r.begin();
 for(const p of r.active.slice(0,Math.min(10,n)-1))p.finish=1;r.step(1/120);assert.equal(r.phase,'race');
 r.active[Math.min(10,n)-1].finish=2;r.step(1/120);assert.equal(r.phase,'results');assert.equal(r.results.filter(p=>p.place!==null).length,Math.min(10,n));}
});
test('pause freezes physics, elapsed time and countdown',()=>{
  const r=giftRace();r.gift(user(),'1');r.start();r.paused=true;const before=JSON.stringify(r.save());r.step(1);assert.equal(JSON.stringify(r.save()),before);
});
test('new round promotes pending participants exactly once and applies vote',()=>{
  const r=giftRace();r.gift(user(),'1');r.start();r.begin();r.gift(user('next'),'2');r.chat(user(),'!lav');r.end();r.next();
  assert.equal(r.round,2);assert.equal(r.active[0].id,'next');assert.equal(r.queue.length,0);assert.equal(r.theme,'volcanogp');
  assert.equal(r.gift(user(),'3').status,'joined');assert.equal(r.active.length,2);
});
for(const n of [1,3,9,32])test(n+' marbles reach the finish with finite physics and valid results',()=>{
  const r=giftRace();r.seed=425;for(let i=0;i<n;i++)r.gift(user('test'+i),'g'+i);r.start();
  let steps=0;while(r.phase!=='results'&&steps++<30000)r.step(1/120);
  assert.equal(r.phase,'results');assert.equal(r.results.length,n);
  assert.equal(r.results.filter(p=>p.finish!==null).length,Math.min(10,n));assert.ok(r.active.every(p=>!p.dnf));
  if(n===32)assert.equal(r.results.filter(p=>p.finish!==null).length,10);
  assert.equal(new Set(r.results.map(p=>p.id)).size,n);
  for(const p of r.active)for(const k of ['s','l','vs','vl'])assert.ok(Number.isFinite(p[k]));
  const finishers=r.results.filter(p=>p.finish!==null);for(let i=1;i<finishers.length;i++)assert.ok(finishers[i].finish>=finishers[i-1].finish);
});

test('legacy race upgrade retains all participants and resets old finishes',()=>{const r=giftRace();r.gift(user(),'1');const save=r.save();save.phase='race';save.active[0].finish=10;const restored=new Race(save);assert.equal(restored.phase,'lobby');assert.equal(restored.active.length,1);assert.equal(restored.active[0].finish,null);});

test('fallen and jammed marbles rejoin with the same identity without scoring a finish',()=>{
 const r=giftRace();r.gift(user(),'1');r.begin();
 const p=r.active[0],b=r.physics.bodies.get(p.id);
 b.position.y=-100;r.step(1/120);
 assert.ok(!p.dnf);assert.equal(p.rescues,1);assert.ok(p.pos.y>0);
 assert.equal(r.physics.bodies.get(p.id),b);
 p.best=p.s;p.stuck=7.1;r.step(1/120);assert.equal(p.rescues,2);
 assert.equal(p.finish,null);assert.equal(r.phase,'race');
 r.time=90;r.step(1/120);assert.equal(r.phase,'results');assert.equal(r.results[0].status,'timeLimit');
});

test('restoring a round keeps the course and grid, starting a new one changes them',()=>{
 const r=giftRace();
 for(let i=0;i<32;i++)r.gift(user('p'+i),'g'+i);
 r.seed=721;const copy=new Race(JSON.parse(JSON.stringify(r.save())));
 r.begin();copy.begin();assert.deepEqual(copy.active,r.active);
 const other=giftRace();other.seed=952;
 for(let i=0;i<32;i++)other.gift(user('p'+i),'g'+i);other.begin();
 assert.notDeepEqual(other.active.map(p=>[p.s,p.l]),r.active.map(p=>[p.s,p.l]));
 const roundSeed=r.seed;r.end();r.next();assert.notEqual(r.seed,roundSeed);
});
test('a grounded marble receives a pad impulse once; adjacent and airborne marbles miss',async()=>{
 const {obstacles}=await import('../shared/track.mjs');
 const seed=721,pad=obstacles('neon',seed).pads[0];
 const players=[0,1,2].map(i=>({id:'p'+i,s:pad.s,l:i===1?pad.l+(pad.l>0?-2.5:2.5):pad.l,finish:null,best:pad.s,stuck:0}));
 const physics=new Physics(players,'neon',0,seed);
 physics.bodies.get('p2').position.y+=2;
 for(let i=0;i<30;i++)physics.step(1/120,players,i/120,()=>{});
 assert.ok(players[0].vs>players[1].vs+0.65,"pad must measurably increase forward speed");assert.deepEqual(players[0].usedPads,[pad.id]);assert.equal(players[1].usedPads,undefined);assert.equal(players[2].usedPads,undefined);
});
test('a finisher rolls beyond the timing line while the recorded finish time stays fixed',()=>{
 const p={id:'p',s:trackLength()-.08,l:2,finish:null,best:0,stuck:0};
 const physics=new Physics([p],'neon',0,111);physics.bodies.get('p').velocity.z=-5;
 for(let i=1;i<=20;i++)physics.step(1/120,[p],i/120,()=>{});
 const finish=p.finish;assert.ok(finish>0);
 for(let i=21;i<=80;i++)physics.step(1/120,[p],i/120,()=>{});
 assert.ok(p.s>trackLength()+1);assert.equal(p.finish,finish);
});

test('overall standings count actual wins once and survive restarts beyond the history window',()=>{
 const r=giftRace();
 for(let i=0;i<105;i++){
  const id=i%4===0?'bir':'iki'; r.active=[{id,name:id,order:0,startRank:1,finish:i===0?null:12}];
  r.phase='race';r.end();r.end();
 }
 assert.equal(r.history.length,100);
 assert.deepEqual(r.snapshot().standings.map(p=>p.wins),[78,26]);
 const restored=new Race(JSON.parse(JSON.stringify(r.save())));assert.deepEqual(restored.snapshot().standings,r.snapshot().standings);
 const old=r.save();delete old.wins;const migrated=new Race(old);assert.equal(migrated.standings.reduce((n,p)=>n+p.wins,0),100);
});
test('new courses have dense physical obstacles and a broad timing line',async()=>{
 const {THEMES,obstacles,width}=await import('../shared/track.mjs');
 for(const theme of Object.keys(THEMES)){
  const t=obstacles(theme,972),len=trackLength(theme);
  assert.ok(t.bumpers.length+t.spinners.length+t.pits.length>=120);
  assert.ok(width(len,theme,972)>9);assert.ok(t.pads.length>=8);
 }
});

test('entry mode survives restarts, shares the 100-seat queue and rejects the other trigger',()=>{
 const race=giftRace();
 assert.equal(race.entryMode,'gift');race.chat(user(),'Hadi Yarışalım');assert.equal(race.active.length,0);
 race.entryMode='comment';
 assert.equal(race.gift(user(),'g').status,'ignored');
 race.chat(user(),'Bence hadi yarışalım!');assert.equal(race.active.length,0);
 assert.equal(race.chat(user(),'  Hadi   Yarışalım  ','m1').status,'joined');
 assert.equal(race.chat(user(),'Hadi Yarışalım','m2').status,'existing');
 const copy=new Race(JSON.parse(JSON.stringify(race.save())));
 assert.equal(copy.entryMode,'comment');assert.equal(copy.chat(user(),'Hadi Yarışalım','m1').status,'duplicate');
 for(let i=0;i<100;i++)copy.chat(user('entrant'+i),'Hadi Yarışalım');
 assert.equal(copy.active.length,100);assert.equal(copy.queue.length,1);
 copy.entryMode='gift';assert.equal(copy.gift(user(),'g').status,'existing');
 copy.begin();for(const p of copy.active)assert.ok(p.s>=-7&&Math.abs(p.l)<5.4);
});
test('time gaps interpolate first passage and use exact finish times',()=>{
 const race=giftRace();race.phase='race';race.time=12;race.front=20;race.frontTime=12;
 race.splits[32]=8;race.splits[33]=8.5;
 const leader={id:'a',s:20,finish:null},chaser={id:'b',s:16.25,finish:null};
 assert.equal(race.gap(leader,leader),0);assert.equal(race.gap(chaser,leader),3.75);
 assert.equal(race.gap({...chaser,s:1},leader),null);
 leader.finish=10;chaser.finish=11.2;assert.ok(Math.abs(race.gap(chaser,leader)-1.2)<1e-10);
});

test('empty or tied votes rotate to a different track; new track commands vote',()=>{
  const r=new Race();r.gift(user(),'1');r.start();r.begin();r.end();
  const first=r.theme;r.next();assert.notEqual(r.theme,first);
  const v=new Race();v.chat(user('a'),'!liman');v.chat(user('b'),'!ay');v.chat(user('c'),'!seker');v.chat(user('d'),'!col');
  assert.equal(v.votes.dockgp,1);assert.equal(v.votes.lunargp,1);assert.equal(v.votes.citygp,1);assert.equal(v.votes.desertgp,1);
});
test('new tracks have finite surfaces, valid gravity and gates that leave a gap',async()=>{
  const {THEMES,obstacles,width}=await import('../shared/track.mjs');
  for(const theme of ['desert','candy','moon','port']){
    const o=obstacles(theme,972);assert.ok(THEMES[theme].name);
    for(const b of o.bumpers){assert.ok(Number.isFinite(b.s)&&Number.isFinite(b.l)&&Number.isFinite(b.yaw));if(b.gate)assert.ok(2*width(b.s,theme,972)-b.half[0]*2*.92>2.4);}
  }
  assert.equal(THEMES.moon.gravity,4.9);
});
