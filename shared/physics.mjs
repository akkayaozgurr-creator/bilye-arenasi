import * as C from 'cannon-es';
import {RADIUS,THEMES,world,frame,project,surface,obstacles,trackLength,height,grade,width,mechanismPose} from './track.mjs';
// Sweep exact AABBs along the long axis. Static road sections terminate the sweep
// as soon as their near edge passes the current body's far edge.
class CourseBroadphase extends C.SAPBroadphase {
 collisionPairs(world,left,right){
  if(this.dirty){this.sortList();this.dirty=false;}
  const list=this.axisList;
  for(let i=0;i<list.length;i++){
   const a=list[i],end=a.aabb.upperBound.z;
   for(let j=i+1;j<list.length;j++){
    const b=list[j];
    if(b.aabb.lowerBound.z>end)break;
    if(this.needBroadphaseCollision(a,b)&&a.aabb.overlaps(b.aabb)){left.push(a);right.push(b);}
   }
  }
 }
}
// The stock octree returns every triangle held by an overlapping node.
// Cache local face bounds so the expensive sphere contact solver sees only
// triangles whose bounds actually overlap the sphere's query box.
class RoadMesh extends C.Trimesh {
 constructor(vertices,indices){
  super(vertices,indices);
  this.faceBounds=new Float64Array(indices.length*2);
  for(let i=0;i<indices.length;i+=3){
   for(let axis=0;axis<3;axis++){
    const a=this.vertices[3*indices[i]+axis],b=this.vertices[3*indices[i+1]+axis],c=this.vertices[3*indices[i+2]+axis];
    this.faceBounds[i*2+axis]=Math.min(a,b,c);
    this.faceBounds[i*2+3+axis]=Math.max(a,b,c);
   }
  }
 }
 getTrianglesInAABB(box,result){
  const first=result.length;
  super.getTrianglesInAABB(box,result);
  const a=box.lowerBound,b=box.upperBound,f=this.faceBounds;
  let keep=first;
  for(let i=first;i<result.length;i++){
   const k=result[i]*6;
   if(f[k]<=b.x&&f[k+3]>=a.x&&f[k+1]<=b.y&&f[k+4]>=a.y&&f[k+2]<=b.z&&f[k+5]>=a.z)result[keep++]=result[i];
  }
  result.length=keep;
  return result;
 }
}
// Equal physical coefficients for every racer. No position/rank based propulsion.
export const MAX_SPEED=8.5;
export const FIXED_STEP=1/60;
const MAX_SPIN=MAX_SPEED/RADIUS*1.35;
const limitVector=(v,max)=>{const n=v.lengthSquared();if(n>max*max)v.scale(max/Math.sqrt(n),v);};
export class Physics {
 constructor(players,key='neon',time=0,seed=null){
  this.key=key;this.seed=seed;this.bodies=new Map();this.spinners=[];
  this.world=new C.World({gravity:new C.Vec3(0,-(THEMES[key]?.gravity??9.81),0)});this.world.broadphase=new CourseBroadphase(this.world);this.world.broadphase.axisIndex=2;this.world.solver.iterations=18;this.world.solver.tolerance=1e-5;this.world.allowSleep=false;
  const marble=new C.Material('marble'),ground=new C.Material('ground');
  this.world.addContactMaterial(new C.ContactMaterial(marble,ground,{friction:.34,restitution:.12,contactEquationStiffness:1e7,contactEquationRelaxation:4}));
  this.world.addContactMaterial(new C.ContactMaterial(marble,marble,{friction:.10,restitution:.28,contactEquationStiffness:1e7,contactEquationRelaxation:4}));
  const mesh=surface(key,seed);
  for(let start=0;start<mesh.indices.length;start+=192){
   const ids=mesh.indices.slice(start,start+192),origin=new C.Vec3(...mesh.vertices.slice(ids[0]*3,ids[0]*3+3)),verts=[],indices=[];
   for(const index of ids){verts.push(mesh.vertices[index*3]-origin.x,mesh.vertices[index*3+1]-origin.y,mesh.vertices[index*3+2]-origin.z);indices.push(indices.length);}
   const road=new C.Body({mass:0,material:ground,position:origin});road.isTrack=true;road.addShape(new RoadMesh(verts,indices));this.world.addBody(road);
  }
  const {bumpers,spinners,pads,mechanisms=[]}=obstacles(key,seed);
  this.mechanisms=[];
  for(const o of mechanisms){const p=mechanismPose(o,key,seed,time),b=new C.Body({type:C.Body.KINEMATIC,material:ground,position:new C.Vec3(p.x,p.y,p.z)});b.addShape(new C.Box(new C.Vec3(...o.half)));if(o.kind==='spinner')b.addShape(new C.Box(new C.Vec3(o.half[2],o.half[1],o.half[0])));b.quaternion.setFromEuler(0,p.yaw,p.roll||0,'YXZ');if(o.kind==='spinner')b.addShape(new C.Cylinder(.52,.61,.90,24),new C.Vec3(0,-.05,0));this.world.addBody(b);this.mechanisms.push({o,b});}
  this.pads=pads;
  this.length=trackLength(key);
  this.hazards=[...bumpers.map(o=>({s:o.s,l:o.l,r:o.half?Math.hypot(o.half[0],o.half[2]):o.halfLength??o.r})),
    ...spinners.map(o=>({s:o.s,l:o.l,r:o.length+.3})),...(obstacles(key,seed).pits||[]).map(o=>({s:o.s,l:o.l,r:Math.max(o.length,o.r)})),...mechanisms.map(o=>({s:o.s,l:o.l,r:o.kind==='hammer'?3.2:o.kind==='spinner'?2.4:Math.hypot(o.half[0],o.half[2])+.5}))];
  for(const obstacle of bumpers){
   const column=obstacle.sides>0;
   const lift=obstacle.shape==='box'?obstacle.half[1]:column?obstacle.h/2:obstacle.h?obstacle.r*.34:.45;
   const pos=world(obstacle.s,obstacle.l,lift,key,seed);
   let shape;
   if(obstacle.shape==='box')shape=new C.Box(new C.Vec3(...obstacle.half));
   else if(obstacle.shape==='log')shape=new C.Cylinder(obstacle.r,obstacle.r,2*obstacle.halfLength,16);
   else shape=column?new C.Cylinder(obstacle.top,obstacle.r,obstacle.h,obstacle.sides):new C.Sphere(obstacle.r);
   const body=new C.Body({mass:0,material:ground,shape,position:new C.Vec3(pos.x,pos.y,pos.z)});
   body.quaternion.setFromEuler(0,obstacle.yaw||0,obstacle.shape==='log'?Math.PI/2:0,'YXZ');
   this.world.addBody(body);
  }
  for(const arm of spinners){
   const pos=world(arm.s,arm.l,.5,key,seed);
   const body=new C.Body({type:C.Body.KINEMATIC,material:ground,position:new C.Vec3(pos.x,pos.y,pos.z)});
   if(seed!==null && key==='nature'){
    const rotation=new C.Quaternion();
    rotation.setFromAxisAngle(new C.Vec3(0,0,1),Math.PI/2);
    body.addShape(new C.Cylinder(.3,.3,2*arm.length,12),new C.Vec3(),rotation);
   }else{
    body.addShape(new C.Box(new C.Vec3(arm.length,.26,.23)));
    if(seed!==null && key==='ice')body.addShape(new C.Box(new C.Vec3(.2,.24,arm.length*.72)));
    if(seed!==null && key==='lava')body.addShape(new C.Sphere(.56),new C.Vec3(arm.length,0,0));
   }
   body.angularVelocity.set(0,arm.speed,0);
   body.quaternion.setFromAxisAngle(new C.Vec3(0,1,0),time*arm.speed+(arm.phase||0));
   this.world.addBody(body);this.spinners.push(body);
  }
  for(const p of players){if(p.cleared||p.dnf||(p.finish!==null&&!p.runOut))continue;const pos=p.pos||world(p.s,p.l,RADIUS+.015,key,seed),b=new C.Body({mass:1,material:marble,shape:new C.Sphere(RADIUS),position:new C.Vec3(pos.x,pos.y,pos.z),linearDamping:.19,angularDamping:.075});
   if(p.velocity)b.velocity.set(...p.velocity);if(p.spin)b.angularVelocity.set(...p.spin);limitVector(b.velocity,MAX_SPEED);limitVector(b.angularVelocity,MAX_SPIN);if(p.rotation)b.quaternion.set(...p.rotation);
   this.world.addBody(b);this.bodies.set(p.id,b);
  }
 }
 // Recovery never advances a racer; falling off the track returns behind the field.
 recover(p,b,players,previous,{placeLast=false}={}) {
  const others=players.filter(q=>q!==p&&q.finish===null&&!q.dnf&&!q.cleared);
  const tail=others.length?Math.min(...others.map(q=>q.s)):previous;
  const ceiling=Math.min(this.length-2,previous,placeLast?tail-2.0:previous-.25);
  let choice=null,best=-Infinity;
  for(let row=0;row<12;row++){
   const s=Math.max(-7,ceiling-row*.85),edge=width(s,this.key,this.seed)-RADIUS-.45;
   for(let j=0;j<11;j++){
    const l=((((j+(p.order||0))%11)-5)/5)*edge;
    let clearance=edge-Math.abs(l)+.65;
    for(const o of this.hazards)if(Math.abs(o.s-s)<o.r+2)clearance=Math.min(clearance,Math.hypot(o.s-s,o.l-l)-o.r-RADIUS);
    for(const q of others)if(Math.abs(q.s-s)<3)clearance=Math.min(clearance,Math.hypot(q.s-s,q.l-l)-2*RADIUS);
    if(clearance>best){best=clearance;choice={s,l};}
   }
   if(best>.45||s===-7)break;
  }
  const {s,l}=choice;const pos=world(s,l,RADIUS+.025,this.key,this.seed);
  b.position.set(pos.x,pos.y,pos.z);b.previousPosition.copy(b.position);b.interpolatedPosition.copy(b.position);
  b.velocity.setZero();b.angularVelocity.setZero();b.force.setZero();b.torque.setZero();b.aabbNeedsUpdate=true;b.wakeUp();
  Object.assign(p,{s,l,vs:0,vl:0,best:s,stuck:0,rescues:(p.rescues||0)+1});
 }
 step(dt,players,time,emit=()=>{},scoring=true){
  if(!Number.isFinite(dt)||dt<=0)return;
  const steps=Math.max(1,Math.ceil(dt/FIXED_STEP-1e-8)),h=dt/steps;
  for(let i=0;i<steps;i++)this.substep(h,players,time-dt+(i+1)*h,emit,scoring);
 }
 substep(dt,players,time,emit,scoring){
  // Move kinematic collision shapes using exactly the same poses as the renderer.
  for(const {o,b} of this.mechanisms){
   const a=mechanismPose(o,this.key,this.seed,time-dt),p=mechanismPose(o,this.key,this.seed,time);
   b.position.set(a.x,a.y,a.z);b.quaternion.setFromEuler(0,a.yaw,a.roll||0,'YXZ');
   b.velocity.set((p.x-a.x)/dt,(p.y-a.y)/dt,(p.z-a.z)/dt);
   const rollSpeed=((p.roll||0)-(a.roll||0))/dt;
   b.angularVelocity.set(Math.sin(a.yaw)*rollSpeed,(p.yaw-a.yaw)/dt,Math.cos(a.yaw)*rollSpeed);b.aabbNeedsUpdate=true;
  }
  const before=new Map();
  for(const p of players){const b=this.bodies.get(p.id);if(!b)continue;limitVector(b.velocity,MAX_SPEED);limitVector(b.angularVelocity,MAX_SPIN);before.set(p.id,{x:b.position.x,z:b.position.z,s:p.s,l:p.l});}
  this.world.step(dt);
  const grounded=new Set();
  for(const c of this.world.contacts){if(Math.abs(c.ni.y)<.65)continue;if(c.bi.isTrack)grounded.add(c.bj);if(c.bj.isTrack)grounded.add(c.bi);}
  // Measure every racer before handling recoveries, so processing order cannot award a position.
  const fallen=[];
  for(const p of players){
   const b=this.bodies.get(p.id);if(!b)continue;
   limitVector(b.velocity,MAX_SPEED);limitVector(b.angularVelocity,MAX_SPIN);
   const prev=before.get(p.id),pr=project(b.position,prev.s,this.key);
   const travel=Math.hypot(b.position.x-prev.x,b.position.z-prev.z);
   const jump=Math.abs(pr.s-prev.s)>Math.max(.35,travel*2.15+.09);
   const outside=jump||!Number.isFinite(pr.s+pr.l+b.position.y)||Math.abs(pr.l)>width(pr.s,this.key,this.seed)+RADIUS+.2||b.position.y<height(pr.s,pr.l,this.key,this.seed)-1.5||pr.s< -7.5;
   if(scoring&&p.finish===null&&outside){fallen.push({p,b,previous:prev.s,last:true});continue;}
   p.s=pr.s;p.l=pr.l;const f=frame(p.s,this.key);
   if(scoring&&p.finish===null){
    if(p.s>(p.best??p.s)+.24){p.best=p.s;p.stuck=0;}else p.stuck=(p.stuck||0)+dt;
    if(grounded.has(b)){
     // Rolling resistance: dissipates energy equally, never propels a marble.
     const speed=Math.hypot(b.velocity.x,b.velocity.z);
     if(speed>.12){const factor=Math.max(0,1-.065*dt/speed);b.velocity.x*=factor;b.velocity.z*=factor;}
     const pad=this.pads.find(z=>Math.abs(z.s-p.s)<=z.halfLength&&Math.abs(z.l-p.l)<=z.halfWidth);
     if(pad&&!p.usedPads?.includes(pad.id)){
      (p.usedPads??=[]).push(pad.id);
      // Only visible boost pads supply intentional external energy; each can fire once.
      const tangent=new C.Vec3(f.tx,-grade(this.key,this.seed),f.tz);tangent.normalize();
      const gain=Math.max(0,Math.min(1.7,MAX_SPEED-b.velocity.dot(tangent)));
      b.applyImpulse(tangent.scale(gain));limitVector(b.velocity,MAX_SPEED);
      emit('boost',{id:p.id,name:p.name,pad:pad.id});
     }
    }
    if(p.stuck>=7){fallen.push({p,b,previous:prev.s,last:false});continue;}
    if(prev.s<this.length&&p.s>=this.length){p.finish=time-dt+dt*Math.max(0,Math.min(1,(this.length-prev.s)/(p.s-prev.s)));p.finishL=p.l;p.runOut=true;emit('finish',{id:p.id,name:p.name});}
   }
   if(p.s>this.length+1.5&&grounded.has(b)){
    b.linearDamping=.90;b.angularDamping=.94;
    if(b.velocity.lengthSquared()<.055&&b.angularVelocity.lengthSquared()<.24){b.velocity.setZero();b.angularVelocity.setZero();b.type=C.Body.STATIC;b.updateMassProperties();}
   }
  }
  for(const {p,b,previous,last} of fallen){this.recover(p,b,players,previous,{placeLast:last});emit('recover',{id:p.id,name:p.name,outside:last});}
  for(const p of players){const b=this.bodies.get(p.id);if(!b)continue;const f=frame(p.s,this.key);p.vs=b.velocity.x*f.tx+b.velocity.z*f.tz;p.vl=b.velocity.x*f.nx+b.velocity.z*f.nz;p.pos={x:b.position.x,y:b.position.y,z:b.position.z};p.velocity=b.velocity.toArray();p.spin=b.angularVelocity.toArray();p.rotation=b.quaternion.toArray();}
 }
}
