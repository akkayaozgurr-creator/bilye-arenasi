import test from 'node:test';
import assert from 'node:assert/strict';
import {createTimingTower,timingTowerVisible} from '../public/timing-tower.js';

test('timing tower appears for five seconds at successive thirty-second splits',()=>{
 for(const [t,visible] of [[0,false],[10,false],[20,false],[29.99,false],[30,true],[34.99,true],[35,false],[59.99,false],[60,true],[65,false]]){
   assert.equal(timingTowerVisible('race',t),visible);
   for(const phase of ['lobby','results','countdown'])assert.equal(timingTowerVisible(phase,t),false);
 }
});

test('ten positions follow live overtakes, display gaps and contract for shorter fields',t=>{
 const element=()=>({children:[],style:{setProperty(){}},append(...nodes){this.children.push(...nodes);}});
 const old=globalThis.document;
 t.after(()=>{if(old)globalThis.document=old;else delete globalThis.document;});
 globalThis.document={createElement:element};
 const list=element(),panel={querySelector:()=>list};
 const update=createTimingTower(panel);
 const rows=Array.from({length:12},(_,i)=>({name:'Bilye'+i,color:30*i,gap:i/2}));
 update('race',30,rows);
 assert.equal(list.children.length,10);assert.equal(list.children[9].children[2].textContent,'+4,50');
 update('race',31,[rows[2],rows[0]]);
 assert.equal(list.children[0].children[1].textContent,'@Bilye2');
 assert.equal(list.children[0].children[2].textContent,'LİDER');
 assert.equal(list.children[2].hidden,true);
 update('results',11,rows);assert.equal(panel.hidden,true);
});
