import * as C from 'cannon-es';
import {RADIUS,world,frame,project,surface,obstacles,trackLength,height} from './track.mjs';
export class Physics {
 constructor(players,key='neon',time=0){
  this.key=key;this.bodies=new Map();this.spinners=[];
  this.world=new C.World({gravity:new C.Vec3(0,-9.81,0)});this.world.broadphase=new C.SAPBroadphase(this.world);this.world.solver.iterations=12;
  const marble=new C.Material('marble'),ground=new C.Material('ground');
  this.world.addContactMaterial(new C.ContactMaterial(marble,ground,{friction:.19,restitution:.35}));
  this.world.addContactMaterial(new C.ContactMaterial(marble,marble,{friction:.08,restitution:.65}));
  const mesh=surface(key);
  for(let start=0;start<mesh.indices.length;start+=192){
   const ids=mesh.indices.slice(start,start+192),origin=new C.Vec3(...mesh.vertices.slice(ids[0]*3,ids[0]*3+3)),verts=[],indices=[];
   for(const index of ids){verts.push(mesh.vertices[index*3]-origin.x,mesh.vertices[index*3+1]-origin.y,mesh.vertices[index*3+2]-origin.z);indices.push(indices.length);}
   const road=new C.Body({mass:0,material:ground,position:origin});road.addShape(new C.Trimesh(verts,indices));this.world.addBody(road);
  }
  const {bumpers,spinners}=obstacles(key);
  for(const o of bumpers){const p=world(o.s,o.l,.45,key);const b=new C.Body({mass:0,material:ground,shape:new C.Sphere(o.r),position:new C.Vec3(p.x,p.y,p.z)});this.world.addBody(b);}
  for(const o of spinners){const p=world(o.s,o.l,.5,key),b=new C.Body({type:C.Body.KINEMATIC,material:ground,shape:new C.Box(new C.Vec3(o.length,.26,.23)),position:new C.Vec3(p.x,p.y,p.z)});b.angularVelocity.set(0,o.speed,0);b.quaternion.setFromAxisAngle(new C.Vec3(0,1,0),time*o.speed);this.world.addBody(b);this.spinners.push(b);}
  for(const p of players){if(p.finish!==null)continue;const pos=p.pos||world(p.s,p.l,RADIUS+.015,key),b=new C.Body({mass:1,material:marble,shape:new C.Sphere(RADIUS),position:new C.Vec3(pos.x,pos.y,pos.z),linearDamping:.06,angularDamping:.035});
   if(p.velocity)b.velocity.set(...p.velocity);if(p.spin)b.angularVelocity.set(...p.spin);if(p.rotation)b.quaternion.set(...p.rotation);
   this.world.addBody(b);this.bodies.set(p.id,b);
  }
 }
 step(dt,players,time,emit){
  this.world.step(dt);
  for(const p of players){const b=this.bodies.get(p.id);if(!b||p.finish!==null)continue;
   const prev=p.s,pr=project(b.position,p.s,this.key);p.s=pr.s;p.l=pr.l;const f=frame(p.s,this.key);p.vs=b.velocity.x*f.tx+b.velocity.z*f.tz;p.vl=b.velocity.x*f.nx+b.velocity.z*f.nz;
   if(p.s>p.best+.15){p.best=p.s;p.stuck=0;}else p.stuck+=dt;
   // Recovery only for an actual fall or a long stationary jam; never steers runners.
   if(b.position.y<height(p.s,p.l,this.key)-4 || p.stuck>20){const pos=world(Math.max(0,p.s-3),Math.sign(p.l||1)*4.5,RADIUS+.1,this.key);b.position.set(pos.x,pos.y,pos.z);b.velocity.set(0,0,0);b.angularVelocity.set(0,0,0);p.stuck=0;p.rescues++;emit('rescue',{id:p.id,name:p.name});}
   const len=trackLength(this.key);
   if(prev<len&&p.s>=len){p.finish=time-dt+dt*Math.max(0,Math.min(1,(len-prev)/(p.s-prev)));emit('finish',{id:p.id,name:p.name});this.world.removeBody(b);this.bodies.delete(p.id);}
   p.pos={x:b.position.x,y:b.position.y,z:b.position.z};p.velocity=b.velocity.toArray();p.spin=b.angularVelocity.toArray();p.rotation=b.quaternion.toArray();
  }
 }
}
