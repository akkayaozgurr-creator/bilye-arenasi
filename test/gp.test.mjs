import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Race} from '../shared/race.mjs';
import {THEMES, GP_KEYS, grade, obstacles, section} from '../shared/track.mjs';

test('GP circuits are selectable, independently votable and retain the legacy desert and harbour commands',()=>{
  const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
  const menu=html.match(/<select id="trackSelect">([\s\S]*?)<\/select>/)[1];
  const options=[...menu.matchAll(/value="([^"]+)"/g)].map(match=>match[1]);
  assert.deepEqual(options.sort(),[...GP_KEYS].sort());
  const race=new Race();
  const voter={id:'viewer',name:'Viewer'};
  for(const [command,key] of Object.entries({
    '!sehir':'citygp','!çölgp':'desertgp','!zirve':'mountaingp','!marina':'marinagp','!çöl':'desertgp','!liman':'dockgp','!orman':'forestgp','!buzul':'glaciergp','!volkan':'volcanogp','!otoyol':'highwaygp','!ayussu':'lunargp','!limangp':'dockgp'
  })){
    race.chat(voter,command);
    assert.equal(race.votes[key],1);
    assert.equal(Object.values(race.votes).reduce((a,b)=>a+b,0),1);
    race.selectTrack(key);
    assert.equal(race.theme,key);
    const t=THEMES[key];
    assert.ok(section(60,key)&&section(t.straight+Math.PI*t.radius+2,key));
    assert.ok(grade(key,425)>0);
    const course=obstacles(key,425);
    assert.ok(course.bumpers.length>=28&&course.bumpers.length<=32&&course.pads.length>0);
    if(key.endsWith('gp'))assert.ok(course.pits.length&&new Set(course.mechanisms.map(o=>o.kind)).size===4);
  }
});
