import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import WebSocket from 'ws';

test('HTTP controls reject foreign origins and bad tokens; state survives restart',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'arena-test-'));
  const port=19000+Math.floor(Math.random()*2000),base='http://127.0.0.1:'+port;
  let child;
  async function boot(){
    child=spawn(process.execPath,['server.mjs'],{env:{...process.env,BILYE_PORT:String(port),BILYE_DATA_DIR:dir},stdio:'pipe'});
    let ready=false;for(let i=0;i<80;i++){try{const r=await fetch(base+'/config');if(r.ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,100));}
    assert.ok(ready,'server starts');return(await(await fetch(base+'/config')).json()).token;
  }
  async function stop(){const p=child;child=null;if(p){p.kill();await once(p,'exit');}}
  try{
    let token=await boot();
    const post=(origin,t,data)=>fetch(base+'/control',{method:'POST',headers:{Origin:origin,'X-Arena-Token':t,'Content-Type':'application/json'},body:JSON.stringify(data)});
    assert.equal((await post('http://evil.test',token,{action:'demoFill'})).status,403);
    assert.equal((await post(base,'wrong',{action:'demoFill'})).status,403);
    assert.equal((await post(base,token,{action:'demoGift',name:'İpek'})).status,200);
    assert.equal((await post(base,token,{action:'demoGift',name:'İpek'})).status,200);
    const ws=new WebSocket(base.replace('http','ws')+'/stream?token='+token,{origin:base});
    const[data]=await once(ws,'message');assert.equal(JSON.parse(String(data)).active.length,1);ws.close();
    await stop();token=await boot();
    const ws2=new WebSocket(base.replace('http','ws')+'/stream?token='+token,{origin:base});
    const[data2]=await once(ws2,'message');assert.equal(JSON.parse(String(data2)).active[0].name,'İpek');ws2.close();
    assert.equal((await fetch(base+'/../package.json')).status,404);
  }finally{await stop();rmSync(dir,{recursive:true,force:true});}
});

test('installed TikTok connector exports a compatible connection class without connecting',async()=>{
  const mod=await import('tiktok-live-connector');
  assert.equal(typeof mod.TikTokLiveConnection,'function');
});
