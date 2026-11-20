import * as C from 'cannon-es';
import {RADIUS,world,frame,project,surface,obstacles,trackLength,height,grade} from './track.mjs';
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
export class Physics {
 constructor(players,key='neon',time=0,seed=null){
  this.key=key;this.seed=seed;this.bodies=new Map();this.spinners=[];
  this.world=new C.World({gravity:new C.Vec3(0,-9.81,0)});this.world.broadphase=new CourseBroadphase(this.world);this.world.broadphase.axisIndex=2;this.world.solver.iterations=12;
  const marble=new C.Material('marble'),ground=new C.Material('ground');
  this.world.addContactMaterial(new C.ContactMaterial(marble,ground,{friction:.19,restitution:.35}));
  this.world.addContactMaterial(new C.ContactMaterial(marble,marble,{friction:.08,restitution:.65}));
  const mesh=surface(key,seed);
  for(let start=0;start<mesh.indices.length;start+=192){
   const ids=mesh.indices.slice(start,start+192),origin=new C.Vec3(...mesh.vertices.slice(ids[0]*3,ids[0]*3+3)),verts=[],indices=[];
   for(const index of ids){verts.push(mesh.vertices[index*3]-origin.x,mesh.vertices[index*3+1]-origin.y,mesh.vertices[index*3+2]-origin.z);indices.push(indices.length);}
   const road=new C.Body({mass:0,material:ground,position:origin});road.isTrack=true;road.addShape(new RoadMesh(verts,indices));this.world.addBody(road);
  }
  const {bumpers,spinners,pads}=obstacles(key,seed);
  this.pads=pads;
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
  for(const p of players){if(p.cleared||p.dnf||(p.finish!==null&&!p.runOut))continue;const pos=p.pos||world(p.s,p.l,RADIUS+.015,key,seed),b=new C.Body({mass:1,material:marble,shape:new C.Sphere(RADIUS),position:new C.Vec3(pos.x,pos.y,pos.z),linearDamping:seed===null?.06:.030,angularDamping:seed===null?.035:.017});
   if(p.velocity)b.velocity.set(...p.velocity);if(p.spin)b.angularVelocity.set(...p.spin);if(p.rotation)b.quaternion.set(...p.rotation);
   this.world.addBody(b);this.bodies.set(p.id,b);
  }
 }
 step(dt,players,time,emit,scoring=true){
  this.world.step(dt);
  const grounded=new Set();
  for(const contact of this.world.contacts){
   if(Math.abs(contact.ni.y)<.65)continue;
   if(contact.bi.isTrack)grounded.add(contact.bj);
   if(contact.bj.isTrack)grounded.add(contact.bi);
  }
  for(const p of players){const b=this.bodies.get(p.id);if(!b)continue;
   const prevL=p.l,prev=p.s,pr=project(b.position,p.s,this.key);p.s=pr.s;p.l=pr.l;const f=frame(p.s,this.key);p.vs=b.velocity.x*f.tx+b.velocity.z*f.tz;p.vl=b.velocity.x*f.nx+b.velocity.z*f.nz;
   if(p.s>p.best+.15){p.best=p.s;p.stuck=0;}else p.stuck+=dt;
   // Powered rolling strip supplies forward momentum and matching rolling spin once per contact.
   if(scoring&&p.finish===null&&grounded.has(b)){
    const pad=this.pads.find(z=>Math.abs(z.s-p.s)<=z.halfLength && Math.abs(z.l-p.l)<=z.halfWidth);
    if(pad && !p.usedPads?.includes(pad.id)){
     (p.usedPads??=[]).push(pad.id);
     const tangent=new C.Vec3(f.tx,-grade(this.key,this.seed),f.tz);
     tangent.normalize();
     const gain=tangent.scale(pad.impulse);
     b.applyImpulse(gain);
     const roll=new C.Vec3(0,1,0).cross(gain).scale(1/RADIUS);
     b.angularVelocity.vadd(roll,b.angularVelocity);
     emit('boost',{id:p.id,name:p.name,pad:pad.id});
    }
   }
   if(p.finish===null&&b.position.y<height(p.s,p.l,this.key,this.seed)-4){p.dnf=true;p.pos={x:b.position.x,y:b.position.y,z:b.position.z};this.world.removeBody(b);this.bodies.delete(p.id);emit('retired',{id:p.id,name:p.name});continue;}
   const len=trackLength(this.key);
   if(scoring&&p.finish===null&&prev<len&&p.s>=len){p.finish=time-dt+dt*Math.max(0,Math.min(1,(len-prev)/(p.s-prev)));p.finishL=p.l+(prev===p.s?0:(p.s-len)/(p.s-prev))*(prevL-p.l);p.runOut=true;emit('finish',{id:p.id,name:p.name});}
   if(p.s>len+1.5 && grounded.has(b)){
    // High rolling resistance of the arrest bed dissipates speed over distance.
    b.linearDamping=.90;b.angularDamping=.94;
    if(b.velocity.lengthSquared()<.055 && b.angularVelocity.lengthSquared()<.24){
     b.velocity.setZero();b.angularVelocity.setZero();b.type=C.Body.STATIC;b.updateMassProperties();
    }
   }
   p.pos={x:b.position.x,y:b.position.y,z:b.position.z};p.velocity=b.velocity.toArray();p.spin=b.angularVelocity.toArray();p.rotation=b.quaternion.toArray();
  }
 }
}
