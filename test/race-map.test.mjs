import assert from 'node:assert/strict';
import test from 'node:test';
import { THEMES, frame, trackLength } from '../shared/track.mjs';
import { mapVisible, mapLayout } from '../public/race-map.js';

test('map visibility follows the race clock across cycles and phases',()=>{
 for (const [time,visible] of [[0,false],[19.999,false],[20,true],[29.999,true],[30,false],[49.999,false],[50,true],[60,false],[80,true]]) {
   assert.equal(mapVisible('race',time),visible);
   for (const phase of ['lobby','countdown','results']) assert.equal(mapVisible(phase,time),false);
 }
});

test('every course and its actual U-turns fit the live map projection',()=>{
 for (const key of Object.keys(THEMES)) {
   const layout=mapLayout(key), end=frame(trackLength(key),key);
   assert.deepEqual(layout.finish,layout.point(end.x,end.z));
   assert.equal((layout.outline.match(/L/g)||[]).length,192);
   for(let i=0;i<=100;i++){
     const p=frame(i*layout.length/100,key);
     for(const lane of [-6,0,6]){
       const [x,y]=layout.point(p.x+p.nx*lane,p.z+p.nz*lane);
       assert.ok(x>0 && x<152 && y>0 && y<188);
     }
   }
 }
});
