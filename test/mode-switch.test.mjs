import test from 'node:test';
import assert from 'node:assert/strict';
import {fork} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,writeFile,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import WebSocket from 'ws';
import {Race} from '../shared/race.mjs';

test('fresh live lobby preserves viewers, keeps receiving events and fills from archived members',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'arena-switch-'));
  const savedRace=new Race();
  const racer={id:'uid:1',name:'İpek'};
  savedRace.like(racer,1,'first');savedRace.start();savedRace.begin();
  savedRace.step(1/120);savedRace.like({id:'uid:2',name:'Can'},1,'second');
  savedRace.wins.set(racer.id,{id:racer.id,name:racer.name,wins:4});
  await writeFile(join(dir,'session.json'),JSON.stringify({mode:'live',username:'arena',race:savedRace.save()}));

  const setup=`
    import {TikTokLiveConnection} from ${JSON.stringify(import.meta.resolve('tiktok-live-connector'))};
    let connection;
    TikTokLiveConnection.prototype.connect=async function(){connection=this;return {roomId:'99'};};
    TikTokLiveConnection.prototype.disconnect=function(){connection=null;};
    process.on('message',event=>{
      connection?.emit(event.type,event.data);
      process.send('dispatched');
    });
  `;
  const port=23000+Math.floor(Math.random()*2000),base='http://127.0.0.1:'+port;
  let child,token;
  async function boot(){
    child=fork('server.mjs',[],{silent:true,execArgv:['--import','data:text/javascript,'+encodeURIComponent(setup)],
      env:{...process.env,BILYE_PORT:String(port),BILYE_DATA_DIR:dir}});
    for(let attempt=0;attempt<100;attempt++){
      try{token=(await(await fetch(base+'/config')).json()).token;return;}catch{}
      await new Promise(done=>setTimeout(done,50));
    }
    throw new Error('Server startup timed out');
  }
  async function stop(){
    if(!child)return;
    const exited=once(child,'exit');child.kill();await exited;child=null;
  }
  async function command(action,fields={}){
    const response=await fetch(base+'/control',{method:'POST',headers:{origin:base,'x-arena-token':token},body:JSON.stringify({action,...fields})});
    assert.equal(response.status,200,await response.text());
  }
  async function snapshot(){
    const ws=new WebSocket(base.replace('http','ws')+'/stream?token='+token,{origin:base});
    const [data]=await once(ws,'message');ws.close();return JSON.parse(data);
  }
  async function like(name,id){
    const done=once(child,'message');
    child.send({type:'like',data:{user:{displayId:name,id},count:3,common:{msgId:id,roomId:'99'}}});
    await done;
  }
  try{
    await boot();await command('connect',{username:'arena'});
    const fresh=await snapshot();assert.equal(fresh.phase,'lobby');assert.equal(fresh.time,0);
    assert.equal(fresh.paused,false);
    await command('start');await command('demo');
    await command('demoLike',{name:'Demo'});await command('start');
    await like('Ada','3');await like('Ada','3');
    const demo=await snapshot();assert.equal(demo.mode,'demo');assert.equal(demo.connection.state,'connected');
    assert.deepEqual(demo.active.map(p=>p.name),['Demo']);assert.equal(demo.queue.length,0);
    assert.equal(demo.phase,'countdown');
    await command('demo'); // repeat click keeps the practice race
    await command('resumeLive');
    const live=await snapshot();
    assert.equal(live.phase,'lobby');assert.equal(live.time,0);assert.equal(live.connection.state,'connected');
    assert.deepEqual(live.active.map(p=>p.name),['Ada','Can','İpek']);assert.equal(live.queue.length,0);
    for(let i=10;i<118;i++){
      const done=once(child,'message');
      child.send({type:'member',data:{user:{displayId:'viewer'+i,id:String(i)}}});await done;
    }
    await command('liveFill');await command('liveFill');
    const full=await snapshot();assert.equal(full.active.length,100);
    assert.equal(new Set(full.active.map(p=>p.name)).size,100);
    assert.equal(full.active.some(p=>p.name==='Demo'),false);assert.equal(full.viewerCount,111);
    await command('start');
    await like('LateJoin','999');
    await command('newLiveLobby');
    const next=await snapshot();assert.equal(next.active[0].name,'LateJoin');assert.equal(next.queue.length,1);
    assert.equal(next.phase,'lobby');assert.equal(next.time,0);
    await like('StillConnected','1000');

    await command('demo');
    const saved=JSON.parse(await readFile(join(dir,'session.json'),'utf8'));
    await new Promise(done=>setTimeout(done,160));await command('demo');
    const parked=JSON.parse(await readFile(join(dir,'session.json'),'utf8'));
    assert.equal(parked.otherRace.time,saved.otherRace.time);
    assert.deepEqual(parked.otherRace.active,saved.otherRace.active);
    await stop();await boot();
    const restored=await snapshot();assert.equal(restored.mode,'demo');assert.equal(restored.active[0].name,'Demo');
    await command('resetDemo');await command('resumeLive');
    const resumed=await snapshot();
    assert.equal(resumed.standings[0].wins,4);assert.equal(resumed.active[0].name,'LateJoin');
    assert.equal(resumed.active.length,100);assert.equal(resumed.queue.at(-1).name,'StillConnected');assert.equal(resumed.phase,'lobby');assert.equal(resumed.viewerCount,113);
  }finally{await stop();await rm(dir,{recursive:true,force:true});}
});
