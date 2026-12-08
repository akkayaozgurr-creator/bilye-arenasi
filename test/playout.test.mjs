import test from 'node:test';import assert from 'node:assert/strict';import {Playout,positionAxis} from '../public/playout.js';
const snap=(time,more={})=>({round:1,seed:1,phase:'race',paused:false,mode:'demo',time,serverMs:1000*time,active:[],...more});
test('30 Hz uneven burst packets play smoothly at 60/120/144 Hz',()=>{
 for(const hz of [60,120,144]){
  const p=new Playout(),packets=Array.from({length:601},(_,i)=>({t:i/30,arr:i/30+.035+.022*Math.sin(i*1.6)+(i%53<5?.09:0)})).sort((a,b)=>a.arr-b.arr);let k=0,prev=null,min=Infinity,max=0,hold=0,n=0;
  for(let i=0;i<20*hz;i++){const wall=i/hz;while(k<packets.length&&packets[k].arr<=wall){p.push(snap(packets[k].t),packets[k].arr*1000);k++;}const q=p.sample(wall*1000);if(!q)continue;const t=q.a.time+(q.b.time-q.a.time)*q.t+(q.extrap||0);if(wall>1&&prev!==null){const delta=(t-prev)*hz;min=Math.min(min,delta);max=Math.max(max,delta);hold+=delta<.01;n++;}prev=t;}
  console.log({hz,hold,n,min,max,underruns:p.underruns});assert.equal(hold,0);assert.ok(min>.5&&max<1.3);assert.equal(p.underruns,0);
 }
});
test('duplicate times never erase moving segment; pause and new race reset',()=>{const p=new Playout(.05);for(let i=0;i<10;i++){p.push(snap(i/30),i*34);p.push(snap(i/30),i*34+1);}assert.equal(p.frames.length,10);p.sample(333);p.push(snap(.3,{paused:true}),350);assert.equal(p.sample(360).b.time,.3);p.push(snap(0,{round:2}),400);assert.equal(p.sample(400).b.time,0);});
test('monotonic interpolation never exceeds either physical snapshot',()=>{for(const end of [-1,1])for(let i=0;i<=100;i++){const x=positionAxis(0,end,99,-99,.033,i/100);assert.ok(x<=Math.max(0,end)+1e-10&&x>=Math.min(0,end)-1e-10);}});
