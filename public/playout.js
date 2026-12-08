// A simulation-time jitter buffer. Rendering never depends on packet arrival cadence.
export class Playout {
 constructor(delay=0.24){this.delay=delay;this.reset();}
 reset(){this.frames=[];this.play=null;this.last=null;this.started=false;this.underruns=0;this.jitter=0;this.arrival=null;}
 push(s,arrival){
  const prev=this.frames.at(-1),key=s.round+':'+s.seed+':'+s.phase+':'+s.paused+':'+s.mode;
  if(this.key!==key){this.reset();this.key=key;}
  const time=s.phase==='race'?s.time:s.serverMs/1000;
  if(this.frames.length&&time<this.frames.at(-1).time)return;
  if(this.arrival!==null&&this.frames.length){const error=Math.abs((arrival-this.arrival)/1000-(time-this.frames.at(-1).time));this.jitter=.92*this.jitter+.08*Math.min(error,.35);}
  this.arrival=arrival;
  const item={time,s};if(this.frames.at(-1)?.time===time)this.frames[this.frames.length-1]=item;else this.frames.push(item);
  while(this.frames.length>120)this.frames.shift();
 }
 sample(now){
  const f=this.frames;if(!f.length)return null;
  const latest=f.at(-1),dt=this.last===null?0:Math.min(.1,Math.max(0,(now-this.last)/1000));this.last=now;
  if(latest.s.phase!=='race'||latest.s.paused)return {a:latest.s,b:latest.s,t:1};
  const delay=Math.min(.55,this.delay+3*this.jitter);
  if(!this.started){if(latest.time-f[0].time<delay)return {a:f[0].s,b:f[0].s,t:0};this.play=latest.time-delay;this.started=true;}
  const ahead=latest.time-this.play;
  const rate=Math.max(.65,Math.min(1.12,1+(ahead-delay)*1.4));
  this.play=Math.min(latest.time+.075,Math.max(f[0].time,this.play+dt*rate));
  while(f.length>2&&f[1].time<=this.play)f.shift();
  const a=f[0],b=f[1]||a;
  if(this.play>=latest.time){this.underruns++;return {a:latest.s,b:latest.s,t:1,extrap:Math.min(.075,Math.max(0,this.play-latest.time))};}
  return {a:a.s,b:b.s,t:Math.max(0,Math.min(1,(this.play-a.time)/Math.max(.000001,b.time-a.time)))};
 }
}
// Monotonic cubic, prevents overshoot when a ball contacts an obstacle or reverses.
export function positionAxis(a,b,va,vb,dt,t){
 const d=b-a;if(Math.abs(d)<1e-8||dt<=0)return a;
 const m=d/dt;let u=va/m,v=vb/m;u=Math.max(0,Number.isFinite(u)?u:1);v=Math.max(0,Number.isFinite(v)?v:1);const mag=Math.hypot(u,v);if(mag>3){u*=3/mag;v*=3/mag;}
 return a+d*((-2*t*t*t+3*t*t)+(t*t*t-2*t*t+t)*u+(t*t*t-t*t)*v);
}
