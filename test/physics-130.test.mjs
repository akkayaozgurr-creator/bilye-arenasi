import test from 'node:test';
import assert from 'node:assert/strict';
import {Physics,MAX_SPEED} from '../shared/physics.mjs';
import {GP_KEYS} from '../shared/track.mjs';
const player=(id,s,l=0)=>({id,name:id,s,l,best:s,finish:null,stuck:0,order:0});
test('all 20 tracks: finite speeds bounded and recovery returns behind field',()=>{
 for(const key of GP_KEYS){
  const a=player('a',12,-2),b=player('b',10,2),c=player('c',8,0),ps=[a,b,c];
  const ph=new Physics(ps,key,0,123);
  for(let i=1;i<=240;i++)ph.step(1/120,ps,i/120,()=>{});
  for(const p of ps){assert.ok(Number.isFinite(p.s+p.l));assert.ok(Math.hypot(...p.velocity)<=MAX_SPEED+1e-8);}
  ph.bodies.get('a').position.y-=15;
  ph.step(1/120,ps,241/120,()=>{});
  assert.ok(a.s<Math.min(b.s,c.s),key+' recovery');assert.equal(a.finish,null);assert.equal(Math.hypot(...a.velocity),0);
 }
});
test('same racer gets same motion whether a distant leader exists or not',()=>{
 const p=player('p',8,-2),q=player('p',8,-2),leader=player('leader',100,3),a=new Physics([p],'citygp',0,777),b=new Physics([q,leader],'citygp',0,777);
 for(let i=1;i<=600;i++){a.step(1/120,[p],i/120,()=>{});b.step(1/120,[q,leader],i/120,()=>{});}
 assert.ok(Math.abs(p.s-q.s)<.015,`${p.s} ${q.s}`);assert.ok(Math.abs(p.vs-q.vs)<.015);
});
test('stuck rescue cannot teleport forward or register finish',()=>{const p=player('p',50),ph=new Physics([p],'citygp',0,123);const prev=p.s;ph.recover(p,ph.bodies.get('p'),[p],prev);assert.ok(p.s<prev);assert.equal(p.finish,null);assert.equal(ph.bodies.get('p').velocity.length(),0);});
test('extreme input velocity gets capped',()=>{const p=player('p',10),ph=new Physics([p],'citygp',0,123);ph.bodies.get('p').velocity.set(100,0,-300);ph.step(1/120,[p],1/120,()=>{});assert.ok(Math.hypot(...p.velocity)<=MAX_SPEED+1e-8);});
