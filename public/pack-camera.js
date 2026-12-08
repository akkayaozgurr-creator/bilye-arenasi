import * as T from '/vendor/three.module.js';
// Compute perspective fit in both axes; reserve margins for broadcast overlays.
export function fitPack(points,direction,aspect,fov){
 const look=new T.Vector3();for(const p of points)look.add(p);look.multiplyScalar(1/points.length);
 const away=new T.Vector3(direction.nx*.16-direction.tx*.38,.91,direction.nz*.16-direction.tz*.38).normalize();
 const right=new T.Vector3().crossVectors(new T.Vector3(0,1,0),away).normalize();
 const up=new T.Vector3().crossVectors(away,right).normalize();
 const ty=Math.tan(fov*Math.PI/360),tx=ty*aspect;
 let distance=21;
 for(const p of points){const d=p.clone().sub(look),depth=d.dot(away);distance=Math.max(distance,depth+(Math.abs(d.dot(right))+1.1)/(tx*.78),depth+(Math.abs(d.dot(up))+1.2)/(ty*.69));}
 return {look,position:look.clone().addScaledVector(away,distance)};
}
