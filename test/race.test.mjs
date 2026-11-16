import test from 'node:test';
import assert from 'node:assert/strict';
import { Race } from '../shared/race.mjs';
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
  assert.deepEqual(copy.active,r.active);
});
test('extra gifts do not change physical state or grid',()=>{
  const a=new Race(),b=new Race();
  for(let i=0;i<9;i++){a.gift(user('u'+i),'a'+i);b.gift(user('u'+i),'a'+i);}
  for(let i=0;i<100;i++)a.gift(user('u3'),'bonus'+i);
  a.start();a.begin();b.start();b.begin();
  for(let i=0;i<1200;i++){a.step(1/120);b.step(1/120);}
  assert.deepEqual(a.active,b.active);
});
test('head-on marble collisions exchange momentum and separate overlap',()=>{
  const r=new Race();r.gift(user('a'),'a');r.gift(user('b'),'b');r.start();r.begin();
  const[a,b]=r.active;
  Object.assign(a,{s:50,l:0,vs:0,vl:2});Object.assign(b,{s:50,l:.6,vs:0,vl:-2});
  r.step(1/120);assert.ok(a.vl<0);assert.ok(b.vl>0);assert.ok(Math.hypot(a.s-b.s,a.l-b.l)>=.759);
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
  let steps=0;while(r.phase!=='results'&&steps++<23000)r.step(1/120);
  assert.equal(r.phase,'results');assert.equal(r.results.length,n);
  assert.ok(r.results.some(p=>p.finish!==null));
  assert.equal(new Set(r.results.map(p=>p.id)).size,n);
  for(const p of r.active)for(const k of ['s','l','vs','vl'])assert.ok(Number.isFinite(p[k]));
  const finishers=r.results.filter(p=>p.finish!==null);for(let i=1;i<finishers.length;i++)assert.ok(finishers[i].finish>=finishers[i-1].finish);
});
