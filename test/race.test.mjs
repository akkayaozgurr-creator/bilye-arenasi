import test from 'node:test';
import assert from 'node:assert/strict';
import { Race } from '../shared/race.mjs';
import {Physics} from '../shared/physics.mjs';
import {world,trackLength,frame} from '../shared/track.mjs';
import { normalizeGift } from '../lib/tiktok.mjs';
const user=(id='u1')=>({id,name:'İpek '+id});
test('one marble per user, repeated gifts and packet retransmissions',()=>{
  const r=new Race();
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
  const r=new Race();
  for(let i=0;i<33;i++)r.gift(user('u'+i),'event'+i);
  assert.equal(r.active.length,32);assert.equal(r.queue.length,1);
  r.start();
  assert.equal(r.gift(user('late'),'late').status,'queued');
  assert.equal(r.gift(user('u1'),'extra').status,'existing');
  assert.equal(r.queue.length,2);
});
test('comments and votes never create marbles; one vote per user',()=>{
  const r=new Race();r.chat(user(),'hello');r.chat(user(),'!lav');r.chat(user(),'!buz');
  assert.equal(r.active.length,0);assert.equal(r.votes.lava,0);assert.equal(r.votes.ice,1);
});
test('saved admission dedup and exact race state survive restart',()=>{
  const r=new Race();r.gift(user(),'same');r.start();r.begin();for(let i=0;i<600;i++)r.step(1/120);
  const copy=new Race(JSON.parse(JSON.stringify(r.save())));
  assert.equal(copy.gift(user(),'same').status,'duplicate');
  assert.deepEqual(copy.active,r.active);assert.equal(copy.time,r.time);
  for(let i=0;i<120;i++){r.step(1/120);copy.step(1/120);}
  for(let i=0;i<r.active.length;i++){assert.ok(Math.abs(copy.active[i].s-r.active[i].s)<.05);assert.ok(Math.abs(copy.active[i].l-r.active[i].l)<.05);}
});
test('extra gifts do not change physical state or grid',()=>{
  const a=new Race(),b=new Race();
  for(let i=0;i<9;i++){a.gift(user('u'+i),'a'+i);b.gift(user('u'+i),'a'+i);}
  for(let i=0;i<100;i++)a.gift(user('u3'),'bonus'+i);
  a.start();a.begin();b.start();b.begin();
  for(let i=0;i<1200;i++){a.step(1/120);b.step(1/120);}
  assert.deepEqual(a.active,b.active);
});
test('3D sphere collisions exchange momentum; a separated lane passes untouched',()=>{
 const r=new Race();for(const id of ['a','b','c'])r.gift(user(id),id);r.begin();
 const [a,b,c]=r.active;for(const [p,l,v]of [[a,-.4,2],[b,.4,-2],[c,4,0]]){const body=r.physics.bodies.get(p.id),pos=world(25,l,.4);body.position.set(pos.x,pos.y,pos.z);body.velocity.set(v,0,0);p.s=25;p.l=l;}
 for(let i=0;i<10;i++)r.step(1/120);
 assert.ok(a.velocity[0]<0);assert.ok(b.velocity[0]>0);assert.ok(Math.abs(c.velocity[0])<.15);
});
test('obstacles only deflect contacting marbles',()=>{
 const players=[{id:'hit',s:44,l:-3.7,finish:null,best:44,stuck:0,rescues:0},{id:'miss',s:44,l:3,finish:null,best:44,stuck:0,rescues:0}];
 const physics=new Physics(players);for(const p of players)physics.bodies.get(p.id).velocity.set(0,0,-5);
 for(let i=0;i<240;i++)physics.step(1/120,players,i/120,()=>{});
 assert.ok(players[1].s>players[0].s+1,'clear lane keeps its momentum');
});
test('all 32 players have distinct colors, including after queue promotion',()=>{
 const r=new Race();for(let i=0;i<64;i++)r.gift(user('u'+i),'e'+i);
 assert.equal(new Set(r.active.map(p=>p.color)).size,32);r.begin();r.end();r.next();assert.equal(new Set(r.active.map(p=>p.color)).size,32);
});
test('real U turns reverse heading; tracks have different geometry',()=>{
 assert.ok(frame(0).tz<0);assert.ok(frame(260).tz>0);assert.notEqual(trackLength('neon'),trackLength('nature'));
});
test('tenth finisher ends race; fewer than ten waits for all',()=>{
 for(const n of [3,32]){const r=new Race();for(let i=0;i<n;i++)r.gift(user('u'+i),'e'+i);r.begin();
 for(const p of r.active.slice(0,Math.min(10,n)-1))p.finish=1;r.step(1/120);assert.equal(r.phase,'race');
 r.active[Math.min(10,n)-1].finish=2;r.step(1/120);assert.equal(r.phase,'results');assert.equal(r.results.filter(p=>p.place!==null).length,Math.min(10,n));}
});
test('pause freezes physics, elapsed time and countdown',()=>{
  const r=new Race();r.gift(user(),'1');r.start();r.paused=true;const before=JSON.stringify(r.save());r.step(1);assert.equal(JSON.stringify(r.save()),before);
});
test('new round promotes pending participants exactly once and applies vote',()=>{
  const r=new Race();r.gift(user(),'1');r.start();r.begin();r.gift(user('next'),'2');r.chat(user(),'!lav');r.end();r.next();
  assert.equal(r.round,2);assert.equal(r.active[0].id,'next');assert.equal(r.queue.length,0);assert.equal(r.theme,'lava');
  assert.equal(r.gift(user(),'3').status,'joined');assert.equal(r.active.length,2);
});
for(const n of [1,3,9,32])test(n+' marbles finish or time out with finite physics and valid results',()=>{
  const r=new Race();for(let i=0;i<n;i++)r.gift(user('test'+i),'g'+i);r.start();
  let steps=0;while(r.phase!=='results'&&steps++<30000)r.step(1/120);
  assert.equal(r.phase,'results');assert.equal(r.results.length,n);
  assert.ok(r.results.some(p=>p.finish!==null));
  assert.equal(new Set(r.results.map(p=>p.id)).size,n);
  for(const p of r.active)for(const k of ['s','l','vs','vl'])assert.ok(Number.isFinite(p[k]));
  const finishers=r.results.filter(p=>p.finish!==null);for(let i=1;i<finishers.length;i++)assert.ok(finishers[i].finish>=finishers[i-1].finish);
});

test('legacy race upgrade retains all participants and resets old finishes',()=>{const r=new Race();r.gift(user(),'1');const save=r.save();save.phase='race';save.active[0].finish=10;const restored=new Race(save);assert.equal(restored.phase,'lobby');assert.equal(restored.active.length,1);assert.equal(restored.active[0].finish,null);});

test('fallen marbles retire without teleporting or receiving a speed boost',()=>{
 const r=new Race();r.gift(user(),'1');r.begin();const p=r.active[0],b=r.physics.bodies.get(p.id);b.position.y=-100;r.step(1/120);assert.equal(p.dnf,true);assert.ok(p.pos.y< -99);assert.equal(p.finish,null);assert.equal(r.physics.bodies.has(p.id),false);
});
