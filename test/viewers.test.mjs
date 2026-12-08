import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Race} from '../shared/race.mjs';
import {ViewerBook} from '../lib/viewers.mjs';

test('fill uses only distinct observed handles, preserves entrants and remembers renamed viewers',()=>{
 const book=new ViewerBook();
 book.identify({id:'handle:ada'},'Ada');book.identify({id:'uid:7'},'ADA');book.identify({id:'uid:7'},'AdaYeni');
 book.identify({id:'uid:5'},'Efe');book.identify({id:'uid:98',name:'nickname'},'');
 book.identify({id:'demo:Test'},'Test');
 const restored=new ViewerBook([...book.records.values()]);
 const race=new Race();race.admit({id:'uid:5',name:'Efe'});
 restored.fill(race);restored.fill(race);
 assert.deepEqual(race.active.map(p=>p.name),['Efe','AdaYeni']);
 const who=restored.identify({id:'uid:7'},'AdaYeni');
 assert.equal(race.like(who,1,'like').status,'existing');
 assert.equal(race.queue.length,0);
});
